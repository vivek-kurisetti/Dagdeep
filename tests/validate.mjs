// Content + code checks that run in CI before every deploy. Exit code 1 on any failure.
import fs from "node:fs";
import {createRequire} from "node:module";
const require = createRequire(import.meta.url);
const root = new URL("../", import.meta.url).pathname;
const read = f => fs.readFileSync(root + f, "utf8");
const errors = []; const fail = m => errors.push(m);
const LV = new Set(["E", "M", "H"]);

// 1. Every classic script parses.
for (const f of fs.readdirSync(root).filter(f => f.endsWith(".js") && f !== "auth.js").concat(
  fs.readdirSync(root + "zones").map(f => "zones/" + f), fs.readdirSync(root + "deep").map(f => "deep/" + f)))
  try { new Function(read(f)); } catch(e){ fail(`syntax: ${f}: ${e.message}`); }

// 2. Zones + deep notes: every concept has deep notes, no orphan notes.
const Z = {data:{}, D:{}};
const QS = new Proxy({zone:(id, z) => Z.data[id] = z, more:(id, l) => Z.data[id] && Z.data[id].levels.push(...l), deep:(id, m) => Z.D[id] = Object.assign(Z.D[id] || {}, m)}, {get:(t, k) => k in t ? t[k] : () => ({})});
for (const f of fs.readdirSync(root + "zones")) try { new Function("window", "QUEST", read("zones/" + f))({}, QS); } catch(e){ /* zone files call helpers after levels; data is already registered */ }
for (const f of fs.readdirSync(root + "deep")) new Function("QUEST", read("deep/" + f))(QS);
let concepts = 0;
for (const [id, z] of Object.entries(Z.data)){
  const titles = []; (z.levels || []).forEach(L => (L.rounds || []).forEach(r => { if (r[0] === "learn") titles.push(r[1]); }));
  concepts += titles.length;
  const D = Z.D[id] || {};
  titles.filter(t => !D[t]).forEach(t => fail(`deep notes missing: ${id} → ${t}`));
  Object.keys(D).filter(t => !titles.includes(t)).forEach(t => fail(`deep notes for unknown concept: ${id} → ${t}`));
  Object.entries(D).forEach(([t, v]) => ["d", "life", "work", "ex", "pit", "q"].forEach(k => { if (!v[k]) fail(`deep notes field ${k} missing: ${id} → ${t}`); }));
}

// 3. Daily problems.
globalThis.window = {};
new Function(read("daily-data.js"))();
const {DBS, P, order} = window.DAILY;
if (new Set(order).size !== order.length) fail("daily: duplicate ids in order");
Object.keys(P).filter(k => !order.includes(k)).forEach(k => fail(`daily: ${k} not in rotation`));
order.forEach((k, i) => { if (!P[k]) fail(`daily: unknown id in order: ${k}`); else if (i && P[order[i - 1]].t === P[k].t) fail(`daily: same type two days running at ${i}: ${k}`); });
for (const [id, p] of Object.entries(P)){
  if (!p.title || !p.prompt || !p.lvl) fail(`daily ${id}: needs title, prompt, lvl`);
  if (["design", "mcq", "output"].includes(p.t) && p.opts.filter(o => o[1] === 1).length !== 1) fail(`daily ${id}: exactly one best option needed`);
  if (p.t === "output" && !p.code) fail(`daily ${id}: output needs code`);
  if (p.t === "classify" && !(p.buckets.length >= 2 && p.items.length >= 4 && p.items.every(i => i[1] >= 0 && i[1] < p.buckets.length))) fail(`daily ${id}: classify needs 2+ buckets and 4+ valid items`);
  if (p.t === "debug" && !(p.bug >= 0 && p.bug < p.code.length)) fail(`daily ${id}: bug line out of range`);
  if (p.t === "estimate" && !(p.answer > 0 && p.tol > 0)) fail(`daily ${id}: bad answer/tolerance`);
  if (p.t === "order" && p.items.length < 3) fail(`daily ${id}: too few items`);
  if (p.t === "write" && !(p.keys.length >= 3 && p.keys.every(k => k[1] instanceof RegExp) && p.model)) fail(`daily ${id}: write needs 3+ key regexes and a model answer`);
}
const SQL = await require(root + "vendor/sql-wasm.js")();
const run = (data, q) => { const db = new SQL.Database(); db.run(data); try { const r = db.exec(q); return r.length ? r[r.length - 1].values : []; } finally { db.close(); } };
const key = (v, ordered) => { const a = v.map(r => JSON.stringify(r.map(x => typeof x === "number" ? Math.round(x * 100) / 100 : x))); return ordered ? a.join("|") : a.sort().join("|"); };
let sqlN = 0;
for (const [id, p] of Object.entries(P)) if (p.t === "sql"){
  sqlN++;
  const sets = [DBS[p.db].sql, ...(DBS[p.db].hidden || [])];
  try { if (!run(sets[0], p.expect).length) fail(`daily ${id}: reference query returns no rows on the sample`); sets.forEach(s => run(s, p.expect)); }
  catch(e){ fail(`daily ${id}: reference query fails: ${e.message}`); continue; }
  for (const w of p.wrong || []){
    let caught; try { caught = sets.some(s => key(run(s, w), p.ordered) !== key(run(s, p.expect), p.ordered)); } catch(e){ caught = true; }
    if (!caught) fail(`daily ${id}: a known-wrong query passes every dataset: ${w.slice(0, 80)}`);
  }
}
const pj = JSON.parse(read("functions/problems.json"));
const writes = Object.keys(P).filter(k => P[k].t === "write");
if (writes.some(k => !pj[k]) || Object.keys(pj).length !== writes.length) fail("functions/problems.json is out of date: run `cd functions && npm run sync`");

// 4. Data flows: steps only reference existing nodes.
const fl = read("flows.js"), fsrc = fl.slice(fl.indexOf("const FLOWS"), fl.indexOf("const ORDER"));
const FLOWS = new Function(fsrc.replace("const FLOWS =", "return ").trim().replace(/;$/, ""))();
for (const [id, f] of Object.entries(FLOWS)) f.steps.forEach((s, i) => { if (!f.nodes[s.f] || !f.nodes[s.t]) fail(`flow ${id} step ${i + 1}: unknown node`); });

// 5. SQL Detective: every clue's reference query runs and returns the value the correct option names.
new Function(read("mystery-data.js"))();
const CASES = window.MYSTERY.CASES; let clues = 0;
if (new Set(CASES.map(c => c.id)).size !== CASES.length) fail("detective: duplicate case ids");
for (const c of CASES){
  const data = c.db(); if (data !== c.db()) fail(`detective ${c.id}: database isn't deterministic`);
  if (!c.title || !c.story || !c.lesson || !LV.has(c.lvl) || !c.steps.length || !c.steps[c.steps.length - 1].final) fail(`detective ${c.id}: needs title, story, lesson, lvl and a final step`);
  c.steps.forEach((st, i) => {
    clues++;
    const good = st.opts.filter(o => o[1] === 1);
    if (good.length !== 1 || st.opts.length < 3 || st.opts.some(o => !o[2])) fail(`detective ${c.id} step ${i + 1}: needs 3+ options, exactly one correct, a reason on each`);
    if (!st.sql) { if (!st.final) fail(`detective ${c.id} step ${i + 1}: clue without a reference query`); return; }
    let v; try { v = run(data, st.sql); } catch(e){ fail(`detective ${c.id} step ${i + 1}: query fails: ${e.message}`); return; }
    if (v.length !== 1) fail(`detective ${c.id} step ${i + 1}: reference query should return exactly one row, got ${v.length}`);
    else if (String(v[0][0]) !== String(st.key)) fail(`detective ${c.id} step ${i + 1}: query returns ${v[0][0]}, key says ${st.key}`);
    if (good.length === 1 && !good[0][0].includes(String(st.key))) fail(`detective ${c.id} step ${i + 1}: correct option doesn't contain the key ${st.key}`);
    st.opts.filter(o => o[1] !== 1).forEach(o => { if (o[0].replace(/[₹%]/g, "") === String(st.key)) fail(`detective ${c.id} step ${i + 1}: a wrong option equals the key`); });
  });
}

// 6. Spark Lab: generated from tools/spark_lab/puzzles.py by real PySpark; check shape and that it's in sync.
new Function(read("spark-lab-data.js"))();
const SL = window.SPARKLAB.P, srcIds = [...read("tools/spark_lab/puzzles.py").matchAll(/dict\(id="([a-z0-9-]+)"/g)].map(m => m[1]);
if (srcIds.join() !== SL.map(p => p.id).join()) fail("spark lab: spark-lab-data.js is out of date: run python3 tools/spark_lab/build.py");
for (const p of SL){
  if (!p.title || !p.prompt || !p.explain || !LV.has(p.lvl) || !Object.keys(p.inputs).length) fail(`spark lab ${p.id}: missing fields`);
  if (p.kind === "plan"){ if (!(p.answer >= 0 && p.answer <= 3) || !p.plan.length) fail(`spark lab ${p.id}: bad plan answer`); }
  else if (["out", "code"].includes(p.kind)){ if (p.opts.length < 3 || p.opts.filter(o => o.ok === 1).length !== 1 || p.opts.some(o => !o.ok && !o.why)) fail(`spark lab ${p.id}: needs 3+ options, one correct, a reason on each wrong one`);
    const keys = p.opts.map(o => JSON.stringify(p.kind === "out" ? o.res : o.code)); if (new Set(keys).size !== keys.length) fail(`spark lab ${p.id}: duplicate options`); }
  else fail(`spark lab ${p.id}: unknown kind ${p.kind}`);
}

console.log(`checked: ${CASES.length} detective cases (${clues} clues), ${SL.length} Spark Lab puzzles`);
console.log(`checked: ${Object.keys(Z.data).length} zones, ${concepts} concepts, ${Object.keys(P).length} daily problems (${sqlN} SQL, each also run on hidden datasets), ${Object.keys(FLOWS).length} flows`);
if (errors.length){ console.error(errors.map(e => "✗ " + e).join("\n")); process.exit(1); }
console.log("✓ all content checks passed");

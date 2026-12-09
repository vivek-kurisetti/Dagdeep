// Spark Lab: transformation puzzles. Every output was produced by real PySpark (see tools/spark_lab).
(function(){
const Q = window.QUEST, {esc, fm, md, root, save, P, addXP, toast, confetti, unlock, shuffle, setKeys} = Q._;
const L = window.SPARKLAB, PZ = L.P;
const KIND = {out:["🔮","Predict the output"], code:["🧩","Pick the code"], plan:["🔀","Count the shuffles"]};
const LVL = {E:["Easy","e"], M:["Medium","m"], H:["Hard","h"]};
const done = () => { P.spk = P.spk || {}; return P.spk; };
let filter = "all";

function route(h){
  const m = h.match(/^sparklab\/([a-z0-9-]+)$/), p = m && PZ.find(x => x.id === m[1]);
  if (p) puzzle(p); else hub();
}

const cellv = v => v === null ? `<i>NULL</i>` : esc(String(v));
function tbl(t, cap){
  if (t.err) return `<div class="q-sperr">💥 ${esc(t.err)}</div>`;
  return `<div class="q-dtbl q-stbl">${cap ? `<div class="q-stcap">${cap}</div>` : ""}<table><thead><tr>${t.cols.map(c => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${t.rows.length ? t.rows.map(r => `<tr>${r.map(v => `<td>${cellv(v)}</td>`).join("")}</tr>`).join("") : `<tr><td colspan="${t.cols.length}" class="muted">(no rows)</td></tr>`}</tbody></table></div>`;
}
const nextOf = p => { const i = PZ.indexOf(p); return PZ.slice(i + 1).concat(PZ.slice(0, i)).find(x => !done()[x.id]) || PZ[(i + 1) % PZ.length]; };

function hub(){
  setKeys(null); document.title = "Spark Lab · Dagdeep";
  const D = done(), n = PZ.filter(p => D[p.id]).length, stars = PZ.reduce((a, p) => a + (D[p.id] || 0), 0);
  const list = PZ.filter(p => filter === "all" || p.kind === filter);
  const topics = [...new Set(list.map(p => p.topic))];
  const first = PZ.find(p => !D[p.id]);
  root().innerHTML = `<div class="q-wrap q-lab">
    <a class="q-back" href="#play">← Home</a>
    <section class="q-dethead q-labhead"><div class="q-detbadge" aria-hidden="true">⚡</div><div>
      <p class="q-eyebrow">PySpark transformation puzzles</p><h1>Spark Lab</h1>
      <p class="muted">Look at the input and the code, then pick what Spark really returns. Every answer was produced by running PySpark ${esc(L.version)}, so the NULLs, ties and surprises are real.</p>
      <p><b>${n}/${PZ.length}</b> solved · ${stars}★</p>
      ${first ? `<a class="btn big solid" href="#sparklab/${first.id}">${n ? "Continue" : "Start"}: ${esc(first.title)} →</a>` : `<p>🌩️ All solved. Replay any puzzle below.</p>`}</div></section>
    <div class="q-tabs" role="tablist">${[["all","All"],["out","🔮 Predict the output"],["code","🧩 Pick the code"],["plan","🔀 Shuffles"]].map(([k, t]) => `<button role="tab" data-f="${k}" aria-selected="${filter === k}">${t}</button>`).join("")}</div>
    ${topics.map(t => `<h2 class="q-sec-h">${esc(t)}</h2><div class="q-labgrid">${list.filter(p => p.topic === t).map(p => `<a class="q-labcard ${D[p.id] ? "done" : ""}" href="#sparklab/${p.id}">
      <span aria-hidden="true">${KIND[p.kind][0]}</span><b>${esc(p.title)}</b><small><span class="q-dlvl ${LVL[p.lvl][1]}">${LVL[p.lvl][0]}</span> ${D[p.id] ? `${"★".repeat(D[p.id])}${"☆".repeat(3 - D[p.id])}` : esc(KIND[p.kind][1])}</small></a>`).join("")}</div>`).join("")}
  </div>`;
  root().querySelectorAll(".q-tabs button").forEach(b => b.onclick = () => { filter = b.dataset.f; hub(); });
}

function puzzle(p){
  setKeys(null); document.title = `${p.title} · Spark Lab · Dagdeep`;
  const i = PZ.indexOf(p), [ic, kname] = KIND[p.kind], prev = done()[p.id];
  root().innerHTML = `<div class="q-wrap q-lab">
    <a class="q-back" href="#sparklab">← Spark Lab</a>
    <article class="q-dcard">
      <div class="q-dmeta"><span class="q-dtype">${ic} ${esc(kname)}</span><span class="q-dlvl ${LVL[p.lvl][1]}">${LVL[p.lvl][0]}</span><span>${esc(p.topic)}</span><span>${i + 1} / ${PZ.length}</span>${prev ? `<span class="q-ddone">✓ ${"★".repeat(prev)}${"☆".repeat(3 - prev)}</span>` : ""}</div>
      <h1>${esc(p.title)}</h1>
      <div class="q-dprompt">${md(p.prompt)}</div>
      <div class="q-sinputs">${Object.entries(p.inputs).map(([n, t]) => tbl(t, `<code>${esc(n)}</code> <small>input</small>`)).join("")}</div>
      ${p.kind === "code" ? tbl(p.target, `🎯 <b>Wanted output</b>`) : `<pre class="q-code q-dsnip" tabindex="0" aria-label="PySpark code">${esc(p.code)}</pre>`}
      ${p.kind === "plan" && p.nobcast ? `<p class="muted">Broadcast joins are disabled for this one.</p>` : ""}
      <p class="q-stepq">${p.kind === "out" ? "What does it return?" : p.kind === "code" ? "Which code produces exactly this?" : "How many shuffle Exchanges are in the physical plan?"}</p>
      <div id="sOpts"></div><div id="sRes" aria-live="polite"></div>
      <a class="q-report" href="${Q.reportURL ? Q.reportURL("sparklab", p.id, p.title) : "#"}" target="_blank" rel="noopener">🚩 Report a problem with this puzzle</a>
    </article></div>`;
  const box = root().querySelector("#sOpts"), res = root().querySelector("#sRes");
  let opts, tries = 0, over = false;
  if (p.kind === "plan") opts = [0, 1, 2, 3].map(n => ({ok:n === p.answer ? 1 : 0, n}));
  else opts = shuffle(p.opts.map(o => Object.assign({}, o)));
  const L8 = "ABCD";
  box.className = "q-sopts " + p.kind;
  box.innerHTML = opts.map((o, j) => `<button class="q-sopt" data-j="${j}"><kbd>${L8[j]}</kbd>${p.kind === "plan" ? `<b class="q-snum">${o.n}</b>` : p.kind === "code" ? `<pre class="q-code">${esc(o.code)}</pre>` : tbl(o.res)}</button>`).join("");
  const pick = j => {
    if (over) return; const o = opts[j], b = box.querySelector(`[data-j="${j}"]`); if (b.disabled) return;
    tries++;
    if (!o.ok){
      b.disabled = true; b.classList.add("no");
      if (p.kind === "plan") b.insertAdjacentHTML("beforeend", `<small class="q-dwhy">❌ Not ${o.n}.</small>`);
      else b.insertAdjacentHTML("beforeend", `<small class="q-dwhy">❌ ${fm(o.why)}${p.kind === "code" ? `<span class="q-swould">This gives:</span>${tbl(o.res)}` : ""}</small>`);
      return;
    }
    over = true; setKeys(null);
    const st = tries === 1 ? 3 : tries === 2 ? 2 : 1, first = !done()[p.id];
    b.classList.add("best", "picked");
    box.querySelectorAll(".q-sopt").forEach(x => x.disabled = true);
    done()[p.id] = Math.max(done()[p.id] || 0, st); save();
    if (first){ addXP(st * 2); const n = PZ.filter(x => done()[x.id]).length; if (n >= 10) unlock("spark10"); if (n === PZ.length) unlock("catalyst"); }
    if (st === 3) confetti();
    const nx = nextOf(p);
    res.innerHTML = `<div class="q-dres ${st === 3 ? "great" : st === 2 ? "good" : "learn"}" role="status" tabindex="-1">
      <div class="q-dres-h"><span>${st === 3 ? "🎯" : st === 2 ? "👍" : "📖"}</span><div><b>${st === 3 ? "Spot on!" : st === 2 ? "Got there!" : "Now you know"}</b><small>${"★".repeat(st)}${"☆".repeat(3 - st)}${first ? ` · +${st * 2} XP` : " · already counted"}</small></div></div>
      <div class="q-dexp"><h4>Why</h4>${md(p.explain)}</div>
      ${p.kind === "plan" ? `<details class="q-splan" open><summary>Physical plan (Spark ${esc(L.version)})</summary><pre class="q-code">${p.plan.map(l => /Exchange (hash|range|Round|Single)/.test(l) && !/Broadcast/.test(l) ? `<mark>${esc(l)}</mark>` : esc(l)).join("\n")}</pre></details>` : ""}
      <div class="q-dbtns"><a class="btn big solid" href="#sparklab/${nx.id}">Next: ${esc(nx.title)} →</a><a class="btn big" href="#sparklab">All puzzles</a></div></div>`;
    const r = res.firstElementChild; r.scrollIntoView({behavior:"smooth", block:"nearest"}); try { r.focus({preventScroll:true}); } catch(e){}
  };
  box.querySelectorAll(".q-sopt").forEach(b => b.onclick = () => pick(+b.dataset.j));
  setKeys(e => { const k = e.key.toUpperCase(), j = "ABCD".indexOf(k), n = +e.key; if (j >= 0 && j < opts.length) pick(j); else if (n >= 1 && n <= opts.length) pick(n - 1); });
}
Q.sparklab = {route};
})();

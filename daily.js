// Daily interview prep: one mixed problem per day (new one at 6:00 AM), a streak, and an archive.
(function(){
const Q = window.QUEST, {esc, fm, md, root, save, P, addXP, toast, confetti, unlock, shuffle, setKeys, dayKey, goalBump, dpStreak, todayCard, now} = Q._;
const D = window.DAILY;
const TYPES = {sql:["🧮","Write SQL"], design:["🏗️","Design decision"], debug:["🐞","Find the bug"], estimate:["📐","Estimate"], write:["✍️","Explain it"], order:["🔢","Put in order"], mcq:["❓","Quick check"]};
const DAY = 864e5;
const daysBetween = (a, b) => Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / DAY);
const problemFor = date => D.order[((daysBetween(D.start, date) % D.order.length) + D.order.length) % D.order.length];
const dp = () => { P.dp = P.dp || {}; P.dp.h = P.dp.h || {}; P.dp.rv = P.dp.rv || {}; return P.dp; };
const LVL = {E:["Easy","e"], M:["Medium","m"], H:["Hard","h"]};
const REPO = "https://github.com/vivek-kurisetti/Dagdeep";
const reportURL = (kind, id, title) => `${REPO}/issues/new?` + new URLSearchParams({title:`[${kind}] ${title}`, labels:"content", body:`**Where:** ${kind} \`${id}\`\n**Page:** ${location.href}\n\n**What looks wrong?**\n\n**What should it say?**\n`});
Q.reportURL = reportURL;
const nice = d => new Date(d + "T00:00:00").toLocaleDateString(undefined, {weekday:"short", day:"numeric", month:"short"});
function nextReset(){ const n = new Date(now()), t = new Date(n); t.setHours(6, 0, 0, 0); if (t <= n) t.setDate(t.getDate() + 1); const m = Math.round((t - n) / 6e4); return `${Math.floor(m / 60)}h ${m % 60}m`; }

/* ---------- SQL engine (sql.js, loaded only on SQL days) ---------- */
let SQLp = null;
function sqlEngine(){
  if (SQLp) return SQLp;
  SQLp = new Promise((ok, bad) => {
    const s = document.createElement("script"); s.src = "vendor/sql-wasm.js";
    s.onload = () => window.initSqlJs({locateFile:f => "vendor/" + f}).then(ok, bad);
    s.onerror = bad; document.head.appendChild(s);
  });
  SQLp.catch(() => { SQLp = null; });
  return SQLp;
}
const freshDB = (SQL, key, data) => { const db = new SQL.Database(); db.run(data || D.DBS[key].sql); return db; };
function runSQL(SQL, key, text, data){
  const db = freshDB(SQL, key, data);   // a fresh copy every run, so DROP/DELETE can't break anything
  try { const r = db.exec(text); return r.length ? r[r.length - 1] : {columns:[], values:[]}; }
  finally { db.close(); }
}
const norm = v => typeof v === "number" ? Math.round(v * 100) / 100 : v === null ? null : String(v);
const same = (a, b) => typeof a === "number" && typeof b === "number" ? Math.abs(a - b) <= 0.051 : norm(a) === norm(b);
function compare(got, exp, ordered){
  if (got.columns.length !== exp.columns.length) return `You returned ${got.columns.length} column${got.columns.length === 1 ? "" : "s"}; expected ${exp.columns.length}.`;
  if (got.values.length !== exp.values.length) return `You returned ${got.values.length} row${got.values.length === 1 ? "" : "s"}; expected ${exp.values.length}.`;
  const key = r => JSON.stringify(r.map(norm));
  if (ordered){
    for (let i = 0; i < exp.values.length; i++) if (!exp.values[i].every((v, j) => same(got.values[i][j], v))){
      const sorted = (x) => x.map(key).sort().join("|");
      return sorted(got.values) === sorted(exp.values) ? "Right rows, wrong order. Check your ORDER BY." : `Row ${i + 1} doesn't match the expected result.`;
    }
    return "";
  }
  const left = exp.values.map(r => r.slice());
  for (const r of got.values){ const i = left.findIndex(e => e.every((v, j) => same(r[j], v))); if (i < 0) return "Some rows or values don't match the expected result."; left.splice(i, 1); }
  return "";
}
const table = (res, max = 50) => !res.columns.length ? `<p class="muted">Query ran. No rows returned.</p>` :
  `<div class="q-dtbl"><table><thead><tr>${res.columns.map(c => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${res.values.slice(0, max).map(r => `<tr>${r.map(v => `<td>${v === null ? "<i>NULL</i>" : esc(String(v))}</td>`).join("")}</tr>`).join("")}</tbody></table></div>${res.values.length > max ? `<p class="muted">Showing ${max} of ${res.values.length} rows.</p>` : `<p class="muted">${res.values.length} row${res.values.length === 1 ? "" : "s"}</p>`}`;

/* ---------- Page ---------- */
function route(h){
  const m = h.match(/^daily\/([\d-]+)$/), today = dayKey();
  const date = m && m[1] <= today && m[1] >= D.start ? m[1] : today;
  page(date, date === today);
}
function weekDots(){
  const h = dp().h, out = [];
  for (let i = 6; i >= 0; i--){ const d = dayKey(now() - i * DAY); const fz = (dp().fzd || {})[d]; out.push(`<span class="${h[d] ? "on" : fz ? "fz" : ""} ${i === 0 ? "now" : ""}" title="${nice(d)}${fz ? " · streak freeze" : ""}">${fz && !h[d] ? "❄" : new Date(d + "T00:00:00").toLocaleDateString(undefined, {weekday:"narrow"})}</span>`); }
  return out.join("");
}
function page(date, isToday){
  setKeys(null);
  const id = problemFor(date), p = D.P[id], [ic, tname] = TYPES[p.t], S = dp(), st = dpStreak(), done = S.h[date];
  document.title = "Daily prep · Dagdeep";
  root().innerHTML = `<div class="q-wrap q-daily">
    <a class="q-back" href="#play">← Home</a>
    <section class="q-dhead">
      <div class="q-flamebig ${st ? "" : "off"}">🔥<b>${st}</b><small>day streak</small></div>
      <div><p class="q-eyebrow">Daily interview prep</p><h1>${isToday ? "Today's problem" : `Practice · ${esc(nice(date))}`}</h1>
        <p class="muted">${isToday ? `One problem a day, a different kind each time. New problem in <b>${nextReset()}</b> (6:00 AM).` : "Past problems are for practice: they don't change your streak."}</p>
        <div class="q-week">${weekDots()}</div><small class="muted" id="dBest">Best streak: ${S.b || 0} · Perfect days: ${S.perfect || 0} · ❄️ Freezes: ${S.fz || 0}/2</small></div>
    </section>
    ${isToday ? todayCard() : ""}
    <article class="q-dcard" id="dCard">
      <div class="q-dmeta"><span class="q-dtype">${ic} ${esc(tname)}</span>${p.lvl ? `<span class="q-dlvl ${LVL[p.lvl][1]}">${LVL[p.lvl][0]}</span>` : ""}<span>${esc(p.topic)}</span>${done ? `<span class="q-ddone">✓ done · ${"★".repeat(done)}${"☆".repeat(3 - done)}</span>` : ""}</div>
      <h2>${esc(p.title)}</h2>
      <div class="q-dprompt">${md(p.prompt)}</div>
      <div id="dBody"></div>
      <a class="q-report" href="${reportURL("daily", id, p.title)}" target="_blank" rel="noopener">🚩 Report a problem with this question</a>
    </article>
    ${review()}
    <details class="q-darch"><summary>📚 Past problems</summary><div>${archive()}</div></details>
  </div>`;
  const body = root().querySelector("#dBody"); p._id = id;
  const finish = (score, extra) => complete(date, isToday, id, p, score, extra);
  ({sql:playSQL, design:playPick, mcq:playPick, debug:playDebug, estimate:playEstimate, write:playWrite, order:playOrder})[p.t](p, body, finish);
}
function archive(){
  const today = dayKey(), out = [], h = dp().h;
  for (let d = today; d >= D.start; d = dayKey(Date.parse(d + "T12:00:00") - DAY + 6 * 36e5)){
    if (d === today) continue;
    const p = D.P[problemFor(d)];
    out.push(`<a href="#daily/${d}"><span>${TYPES[p.t][0]}</span><b>${esc(p.title)}</b><small>${esc(nice(d))}${h[d] ? " · ✓" : ""}</small></a>`);
    if (out.length >= 30) break;
  }
  return out.length ? out.join("") : `<p class="muted">Nothing yet. Come back tomorrow and today's problem will be here for practice.</p>`;
}
function review(){
  // Problems you scored 1★ on come back for review two or more days later.
  const S = dp(), today = dayKey(), cut = dayKey(now() - 2 * DAY), list = [];
  Object.entries(S.h).forEach(([d, sc]) => { if (sc === 1 && d <= cut && d < today && !S.rv[d]) list.push(d); });
  if (!list.length) return "";
  return `<section class="q-dreview"><h3>🔁 Review these</h3><p class="muted">You found these hard. Try again now that a few days have passed: it's how things stick.</p><div class="q-darch-list">${list.sort().reverse().slice(0, 5).map(d => { const p = D.P[problemFor(d)];
    return `<a href="#daily/${d}"><span>${TYPES[p.t][0]}</span><b>${esc(p.title)}</b><small>${esc(nice(d))}</small></a>`; }).join("")}</div></section>`;
}
function complete(date, isToday, id, p, score, extra = ""){
  const S = dp(), first = !S.h[date];
  if (first){
    S.h[date] = score;
    if (isToday){
      const y = dayKey(now() - DAY);
      S.s = S.l === y ? (S.s || 0) + 1 : S.l === date ? S.s || 1 : 1; S.l = date; S.b = Math.max(S.b || 0, S.s);
      if (S.s >= 7) unlock("daily7");
      if (S.s % 7 === 0 && (S.fz || 0) < 2){ S.fz = (S.fz || 0) + 1; setTimeout(() => toast(`❄️ ${S.s}-day streak! You earned a streak freeze (${S.fz}/2). It covers a missed day automatically.`), 1200); }
      save(); addXP(10 + score * 5); goalBump("solve");
    } else { save(); addXP(5); }
  } else if (!isToday && S.h[date] === 1 && score >= 2 && !S.rv[date]){ S.rv[date] = 1; save(); addXP(5); toast("🔁 Reviewed! That one's yours now."); }
  const box = root().querySelector("#dBody");
  const res = document.createElement("div"); res.className = "q-dres " + (score === 3 ? "great" : score === 2 ? "good" : "learn");
  res.innerHTML = `<div class="q-dres-h"><span>${score === 3 ? "🎯" : score === 2 ? "👍" : "📖"}</span><div><b>${score === 3 ? "Nailed it!" : score === 2 ? "Got there!" : "Now you know it"}</b>
      <small>${"★".repeat(score)}${"☆".repeat(3 - score)} ${first && isToday ? `· streak ${S.s} 🔥` : first ? "· practice +5 XP" : S.rv[date] ? "· reviewed" : "· already counted"}</small></div></div>
    ${extra}${p.explain ? `<div class="q-dexp"><h4>Why</h4>${md(p.explain)}</div>` : ""}
    <p class="muted">${isToday ? `Next problem in ${nextReset()}. Meanwhile, finish your other daily goals on the home page.` : `<a href="#daily">Back to today's problem →</a>`}</p>`;
  box.appendChild(res); res.scrollIntoView({behavior:"smooth", block:"nearest"});
  if (first && score === 3 && isToday) confetti();
  const h = root().querySelector(".q-flamebig"); if (h && isToday){ h.classList.remove("off"); h.querySelector("b").textContent = dpStreak(); }
  const wk = root().querySelector(".q-week"); if (wk) wk.innerHTML = weekDots();
  const bst = root().querySelector("#dBest"); if (bst) setTimeout(() => bst.textContent = `Best streak: ${S.b || 0} · Perfect days: ${S.perfect || 0}`, 50);
}

/* ---------- SQL ---------- */
function playSQL(p, body, finish){
  const db = D.DBS[p.db];
  body.innerHTML = `<div class="q-dschema"><b>🗄️ ${esc(db.title)}</b> <small class="muted">SQLite dialect</small><p class="muted">${esc(db.about)}</p><div id="dTables" class="muted">Loading the database…</div></div>
    <label class="q-dlab" for="dSql">Your query</label>
    <textarea id="dSql" class="q-dsql" spellcheck="false" rows="7" placeholder="SELECT ..."></textarea>
    <div class="q-dbtns"><button class="btn" id="dRun">▶ Run <small>Ctrl+Enter</small></button><button class="btn big solid" id="dSub">Submit</button><button class="btn" id="dHint">💡 Hint</button><button class="btn" id="dShow">Show answer</button></div>
    <div id="dOut"></div>`;
  const ta = body.querySelector("#dSql"), out = body.querySelector("#dOut");
  let SQL = null, hint = false, tries = 0, over = false;
  sqlEngine().then(S => {
    SQL = S; const d = freshDB(SQL, p.db);
    const tabs = d.exec("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")[0].values.map(r => r[0]);
    body.querySelector("#dTables").innerHTML = tabs.map(t => { const cols = d.exec(`PRAGMA table_info(${t})`)[0].values.map(c => `${c[1]} <i>${c[2].toLowerCase()}</i>`); const n = d.exec(`SELECT COUNT(*) FROM ${t}`)[0].values[0][0];
      return `<details class="q-dtab"><summary><code>${esc(t)}</code> <small>${n} rows</small><span>${cols.join(", ")}</span></summary>${table(d.exec(`SELECT * FROM ${t} LIMIT 8`)[0] || {columns:[], values:[]}, 8)}</details>`; }).join("");
    d.close();
  }).catch(() => { body.querySelector("#dTables").innerHTML = `<span class="q-bad">Couldn't load the SQL engine. Refresh to try again.</span>`; });
  const exec = () => { if (!SQL){ toast("Database still loading…"); return null; }
    const text = ta.value.trim(); if (!text){ toast("Write a query first"); return null; }
    try { return runSQL(SQL, p.db, text); } catch(e){ out.innerHTML = `<div class="q-derr">⚠️ ${esc(String(e.message || e))}</div>`; return null; } };
  body.querySelector("#dRun").onclick = () => { const r = exec(); if (r) out.innerHTML = `<h4>Result</h4>${table(r)}`; };
  setKeys(e => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)){ e.preventDefault(); body.querySelector("#dRun").click(); } });
  ta.addEventListener("keydown", e => { if (e.key === "Tab"){ e.preventDefault(); const s = ta.selectionStart; ta.setRangeText("  ", s, ta.selectionEnd, "end"); } });
  body.querySelector("#dHint").onclick = () => { hint = true; out.insertAdjacentHTML("afterbegin", `<div class="q-dhint">💡 ${fm(p.hint)}</div>`); body.querySelector("#dHint").disabled = true; };
  const answerBox = () => `<div class="q-dans"><h4>Reference answer</h4><pre class="q-code">${esc(p.expect.replace(/ (FROM|JOIN|LEFT JOIN|WHERE|GROUP BY|ORDER BY|HAVING|LIMIT|SELECT|WITH|UNION) /g, "\n$1 ").replace(/^\n/, ""))}</pre></div>`;
  const end = (score, mine) => { if (over) return; over = true; ["dSub", "dShow", "dHint"].forEach(k => body.querySelector("#" + k).disabled = true);
    const exp = runSQL(SQL, p.db, p.expect);
    finish(score, `${mine ? "" : `<h4>Expected result</h4>${table(exp, 12)}`}${answerBox()}`); };
  body.querySelector("#dSub").onclick = () => {
    const r = exec(); if (!r) return; tries++;
    const exp = runSQL(SQL, p.db, p.expect);
    let diff = compare(r, exp, p.ordered);
    out.innerHTML = `<h4>Your result</h4>${table(r)}`;
    // Passing the sample isn't enough: re-run on hidden datasets with edge cases (NULLs, ties, duplicates, empty groups).
    if (!diff) (D.DBS[p.db].hidden || []).some((data, k) => {
      let mine; try { mine = runSQL(SQL, p.db, ta.value.trim(), data); } catch(e){ diff = `Your query errors on hidden test ${k + 1}: ${e.message || e}`; return true; }
      const d2 = compare(mine, runSQL(SQL, p.db, p.expect, data), p.ordered);
      if (d2){ diff = `It works on the sample data but fails hidden test ${k + 1} of ${D.DBS[p.db].hidden.length} (edge cases like NULLs, ties, duplicates or groups with no rows). ${d2}${p.edge ? " Hint: " + p.edge : ""}`; return true; }
    });
    if (!diff){ out.insertAdjacentHTML("afterbegin", `<div class="q-dok">✅ Passed the sample and ${(D.DBS[p.db].hidden || []).length} hidden test datasets.</div>`); end(tries === 1 && !hint ? 3 : 2, true); }
    else { out.insertAdjacentHTML("afterbegin", `<div class="q-derr">❌ Not quite. ${esc(diff)} ${tries >= 2 && !hint ? "Try the hint." : ""}</div>`); }
  };
  body.querySelector("#dShow").onclick = () => { if (!SQL) return; end(1, false); };
}

/* ---------- Design & MCQ ---------- */
function playPick(p, body, finish){
  const opts = shuffle(p.opts.map((o, i) => ({t:o[0], ok:o[1], why:o[2], i})));
  body.innerHTML = `<div class="q-dopts">${opts.map((o, k) => `<button class="q-dopt" data-k="${k}"><kbd>${k + 1}</kbd><span>${fm(o.t)}</span></button>`).join("")}</div>`;
  let over = false;
  const pick = k => { if (over) return; over = true; setKeys(null);
    const o = opts[k], score = o.ok === 1 ? 3 : o.ok > 0 ? 2 : 1;
    body.querySelectorAll(".q-dopt").forEach((b, j) => { const x = opts[j]; b.disabled = true; b.classList.add(x.ok === 1 ? "best" : x.ok > 0 ? "meh" : "no"); if (j === k) b.classList.add("picked");
      if (x.why) b.insertAdjacentHTML("beforeend", `<small class="q-dwhy">${x.ok === 1 ? "✅" : x.ok > 0 ? "🟡" : "❌"} ${fm(x.why)}</small>`); });
    finish(score, p.takeaway ? `<div class="q-dexp"><h4>Takeaway</h4>${md(p.takeaway)}</div>` : ""); };
  body.querySelectorAll(".q-dopt").forEach(b => b.onclick = () => pick(+b.dataset.k));
  setKeys(e => { const n = +e.key; if (n >= 1 && n <= opts.length) pick(n - 1); });
}

/* ---------- Debug ---------- */
function playDebug(p, body, finish){
  body.innerHTML = `<p class="muted">Tap the line that causes the problem.</p><div class="q-dcode">${p.code.map((l, i) => `<button class="q-dline" data-i="${i}"><i>${i + 1}</i><code>${esc(l) || "&nbsp;"}</code></button>`).join("")}</div><div id="dOut"></div>`;
  let tries = 0, over = false; const out = body.querySelector("#dOut");
  body.querySelectorAll(".q-dline").forEach(b => b.onclick = () => {
    if (over) return; const i = +b.dataset.i; tries++;
    if (i === p.bug){ over = true; b.classList.add("hit"); finish(tries === 1 ? 3 : tries === 2 ? 2 : 1); }
    else { b.classList.add("miss"); b.disabled = true;
      if (tries === 1) out.innerHTML = `<div class="q-dhint">💡 ${fm(p.hint)}</div>`;
      if (tries >= 3){ over = true; body.querySelector(`.q-dline[data-i="${p.bug}"]`).classList.add("hit"); finish(1); } }
  });
}

/* ---------- Estimate ---------- */
function playEstimate(p, body, finish){
  body.innerHTML = `<div class="q-dest"><input id="dNum" type="number" inputmode="decimal" step="any" placeholder="Your estimate"><span>${esc(p.unit)}</span><button class="btn big solid" id="dSub">Check</button></div><p class="muted">Within ±${Math.round(p.tol * 100)}% counts as correct. Show your working on paper first, like in an interview.</p><div id="dOut"></div>`;
  const inp = body.querySelector("#dNum"), out = body.querySelector("#dOut"); let tries = 0, over = false;
  const check = () => { if (over) return; const v = parseFloat(inp.value); if (!Number.isFinite(v)){ toast("Enter a number"); return; } tries++;
    const err = Math.abs(v - p.answer) / p.answer;
    if (err <= p.tol){ over = true; finish(tries === 1 ? 3 : 2, `<p><b>Answer ≈ ${p.answer.toLocaleString()} ${esc(p.unit)}</b> (you said ${v.toLocaleString()})</p>`); }
    else if (tries >= 2){ over = true; finish(1, `<p><b>Answer ≈ ${p.answer.toLocaleString()} ${esc(p.unit)}</b> (you said ${v.toLocaleString()})</p>`); }
    else out.innerHTML = `<div class="q-derr">${v > p.answer ? "📉 Too high." : "📈 Too low."} One more try: re-check your units.</div>`; };
  body.querySelector("#dSub").onclick = check;
  inp.addEventListener("keydown", e => { if (e.key === "Enter") check(); });
}

/* ---------- Write ---------- */
function playWrite(p, body, finish){
  body.innerHTML = `<textarea id="dTxt" class="q-dtxt" rows="6" placeholder="Write your answer like you'd say it in the interview…"></textarea>
    <div class="q-dbtns"><button class="btn big solid" id="dSub">Submit</button><small class="muted" id="dCnt">0 words</small></div><div id="dOut"></div>`;
  const ta = body.querySelector("#dTxt"), cnt = body.querySelector("#dCnt");
  ta.oninput = () => { const n = (ta.value.match(/\S+/g) || []).length; cnt.textContent = `${n} word${n === 1 ? "" : "s"}`; };
  body.querySelector("#dSub").onclick = async () => {
    const t = ta.value.trim(); if ((t.match(/\S+/g) || []).length < 15){ toast("Write at least a few sentences (15+ words)"); return; }
    ta.disabled = true; body.querySelector("#dSub").disabled = true;
    const hits = p.keys.map(([label, re]) => [label, re.test(t)]), n = hits.filter(h => h[1]).length, r = n / hits.length;
    let score = r >= 0.75 ? 3 : r >= 0.4 ? 2 : 1, ai = null;
    // Optional AI grading through the Dagdeep grader (Cloud Function). Only for signed-in users; falls back to keywords.
    if (window.DAGDEEP_GRADER_URL && Q.idToken){
      const out = body.querySelector("#dOut"); out.innerHTML = `<p class="muted">🤖 Grading your answer…</p>`;
      try {
        const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 20000);
        const res = await fetch(window.DAGDEEP_GRADER_URL, {method:"POST", signal:ctl.signal, headers:{"Content-Type":"application/json", Authorization:"Bearer " + await Q.idToken()}, body:JSON.stringify({id:p._id, answer:t.slice(0, 2500)})});
        clearTimeout(tm);
        if (res.ok){ ai = await res.json(); if ([1, 2, 3].includes(ai.score)) score = ai.score; }
        else if (res.status === 429) toast("Daily AI-grading limit reached; using the key-point check.");
      } catch(e){}
      out.innerHTML = "";
    }
    const aiBox = ai && ai.feedback ? `<div class="q-dai"><h4>🤖 AI feedback</h4><p>${esc(String(ai.feedback)).slice(0, 1200)}</p>${Array.isArray(ai.missing) && ai.missing.length ? `<p class="muted">Missing: ${ai.missing.slice(0, 5).map(x => esc(String(x))).join(" · ")}</p>` : ""}</div>` : "";
    finish(score, `${aiBox}<div class="q-dcheck"><h4>Key points (${n}/${hits.length})</h4>${hits.map(([l, ok]) => `<span class="${ok ? "on" : ""}">${ok ? "✅" : "⬜"} ${esc(l)}</span>`).join("")}<small class="muted">${ai ? "Keyword check shown for reference; the score above came from AI grading." : "Checked by keywords, so it's a guide, not a grade. Compare with the model answer."}</small></div><div class="q-dans"><h4>Model answer</h4><p>${fm(p.model)}</p></div>`);
  };
}

/* ---------- Order ---------- */
function playOrder(p, body, finish){
  let pool = shuffle(p.items.map((t, i) => ({t, i}))); if (pool.every((x, k) => x.i === k)) pool.reverse();
  const picked = []; let tries = 0, over = false;
  const draw = () => {
    body.innerHTML = `<p class="muted">Tap the steps in order. Tap a placed step to undo it.</p>
      <ol class="q-dord">${picked.map((x, k) => `<li><button data-u="${k}">${fm(x.t)}</button></li>`).join("")}${picked.length < p.items.length ? `<li class="ph">…</li>` : ""}</ol>
      <div class="q-dpool">${pool.map((x, k) => `<button data-k="${k}">${fm(x.t)}</button>`).join("")}</div>
      ${picked.length === p.items.length && !over ? `<button class="btn big solid" id="dSub">Check order</button>` : ""}<div id="dOut"></div>`;
    body.querySelectorAll("[data-k]").forEach(b => b.onclick = () => { if (over) return; picked.push(pool.splice(+b.dataset.k, 1)[0]); draw(); });
    body.querySelectorAll("[data-u]").forEach(b => b.onclick = () => { if (over) return; pool.push(...picked.splice(+b.dataset.u)); draw(); });
    const sub = body.querySelector("#dSub"); if (sub) sub.onclick = () => {
      tries++; const ok = picked.every((x, k) => x.i === k);
      if (ok || tries >= 2){ over = true; draw(); body.querySelectorAll(".q-dord li").forEach((li, k) => li.classList.add(picked[k] && picked[k].i === k ? "ok" : "bad"));
        finish(ok ? (tries === 1 ? 3 : 2) : 1, ok ? "" : `<div class="q-dans"><h4>Correct order</h4><ol>${p.items.map(t => `<li>${fm(t)}</li>`).join("")}</ol></div>`); }
      else { const right = picked.filter((x, k) => x.i === k).length; body.querySelector("#dOut").innerHTML = `<div class="q-derr">${right} of ${p.items.length} in the right place. Undo and try once more.</div>`; }
    };
  };
  draw();
}

Q.daily = {route, problemFor};
})();

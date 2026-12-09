// SQL Detective: solve story cases by querying a case database, then picking the answer.
(function(){
const Q = window.QUEST, {esc, fm, md, root, save, P, addXP, toast, confetti, unlock, shuffle, setKeys} = Q._;
const K = window.SQLKIT, CASES = window.MYSTERY.CASES;
const LVL = {E:["Easy","e"], M:["Medium","m"], H:["Hard","h"]};
const prog = id => { P.mys = P.mys || {}; return P.mys[id] = P.mys[id] || {s:0, st:{}}; };
const starsOf = c => { const g = prog(c.id); return c.steps.reduce((a, s, i) => a + (g.st[i] || 0), 0); };
const closed = c => prog(c.id).s >= c.steps.length;
const pretty = sql => sql.replace(/ (FROM|JOIN|LEFT JOIN|WHERE|GROUP BY|ORDER BY|HAVING|LIMIT|WINDOW|SELECT) /g, "\n$1 ").replace(/^\n/, "");
let cache = {};
const dbOf = c => cache[c.id] || (cache[c.id] = c.db());

function route(h){
  const m = h.match(/^detective\/([a-z0-9-]+)$/), c = m && CASES.find(x => x.id === m[1]);
  if (c) casePage(c); else hub();
}

function hub(){
  setKeys(null); document.title = "SQL Detective · Dagdeep";
  const n = CASES.filter(closed).length;
  root().innerHTML = `<div class="q-wrap q-det">
    <a class="q-back" href="#play">← Home</a>
    <section class="q-dethead"><div class="q-detbadge" aria-hidden="true">🕵️</div><div>
      <p class="q-eyebrow">Solve mysteries with SQL</p><h1>SQL Detective</h1>
      <p class="muted">Each case comes with its own database. Query it, follow the clues, pick the answer, and close the case. Real investigation patterns: filters, joins, anti-joins, window functions and reconciliation.</p>
      <p><b>${n}/${CASES.length}</b> cases closed</p></div></section>
    <div class="q-cases">${CASES.map((c, i) => { const g = prog(c.id), done = closed(c), max = c.steps.length * 3;
      return `<a class="q-casecard ${done ? "done" : ""}" href="#detective/${c.id}">
        <span class="q-caseic" aria-hidden="true">${c.icon}</span>
        <span class="q-caset"><small>Case ${i + 1} · <span class="q-dlvl ${LVL[c.lvl][1]}">${LVL[c.lvl][0]}</span></small><b>${esc(c.title)}</b><span>${esc(c.teaser)}</span>
          <span class="q-casebar"><span style="width:${g.s / c.steps.length * 100}%"></span></span>
          <small class="muted">${done ? `✅ Closed · ${starsOf(c)}/${max}★` : g.s ? `In progress · clue ${g.s + 1} of ${c.steps.length}` : `${c.steps.length} clues · ${esc(c.skills.join(" · "))}`}</small></span></a>`; }).join("")}</div>
  </div>`;
}

function casePage(c){
  setKeys(null); document.title = `${c.title} · SQL Detective · Dagdeep`;
  const g = prog(c.id), i = CASES.indexOf(c), next = CASES[i + 1];
  root().innerHTML = `<div class="q-wrap q-det">
    <a class="q-back" href="#detective">← All cases</a>
    <article class="q-dcard q-mcase">
      <div class="q-dmeta"><span class="q-dtype">${c.icon} Case ${i + 1}</span><span class="q-dlvl ${LVL[c.lvl][1]}">${LVL[c.lvl][0]}</span>${c.skills.map(s => `<span>${esc(s)}</span>`).join("")}</div>
      <h1>${esc(c.title)}</h1>
      <div class="q-dprompt q-story">${md(c.story)}</div>
    </article>
    <div class="q-detgrid">
      <section class="q-dcard q-detcon" aria-label="Case database"><h2>🗄️ Case database</h2><div id="mCon"></div></section>
      <section class="q-detsteps" aria-label="Clues" id="mSteps"></section>
    </div>
    <a class="q-report" href="${Q.reportURL ? Q.reportURL("detective", c.id, c.title) : "#"}" target="_blank" rel="noopener">🚩 Report a problem with this case</a>
  </div>`;
  const con = K.console(root().querySelector("#mCon"), dbOf(c), {id:"m", rows:6, placeholder:"SELECT * FROM " + (dbOf(c).match(/CREATE TABLE (\w+)/) || [, "..."])[1] + " LIMIT 10"});
  const box = root().querySelector("#mSteps");
  const draw = () => {
    box.innerHTML = c.steps.map((s, k) => k < g.s ? solvedStep(c, s, k) : k === g.s ? `<div class="q-step now" id="mNow"></div>` : `<div class="q-step locked"><b>🔒 Clue ${k + 1}</b><small>Solve the clue above to unlock</small></div>`).join("") +
      (closed(c) ? closedCard(c, next) : "");
    box.querySelectorAll("[data-load]").forEach(b => b.onclick = () => { con.set(c.steps[+b.dataset.load].sql); con.run(); root().querySelector("#mCon").scrollIntoView({behavior:"smooth", block:"start"}); });
    if (g.s < c.steps.length) live(c, c.steps[g.s], g.s, box.querySelector("#mNow"), draw);
  };
  draw();
}

function solvedStep(c, s, k){
  const ok = s.opts.find(o => o[1] === 1), st = prog(c.id).st[k] || 1;
  return `<div class="q-step solved"><div class="q-stephead"><b>${s.final ? "🔐 Verdict" : `🔎 Clue ${k + 1}`}</b><span class="q-mstars" aria-label="${st} of 3 stars">${"★".repeat(st)}${"☆".repeat(3 - st)}</span></div>
    <p>${fm(s.q)}</p><p class="q-stepans">✅ ${fm(ok[0])}</p>${s.after ? `<p class="muted">${fm(s.after)}</p>` : ""}
    ${s.sql ? `<details class="q-stepsql"><summary>How to query it</summary><pre class="q-code">${esc(pretty(s.sql))}</pre><button class="btn" data-load="${k}">▶ Run it in the console</button></details>` : ""}</div>`;
}

function closedCard(c, next){
  const max = c.steps.length * 3, got = starsOf(c);
  return `<div class="q-dres great q-closed" role="status"><div class="q-dres-h"><span>🗂️</span><div><b>Case closed!</b><small>${"★".repeat(Math.round(got / max * 5))}${"☆".repeat(5 - Math.round(got / max * 5))} · ${got}/${max} stars</small></div></div>
    <div class="q-dexp"><h4>What you practised</h4>${md(c.lesson)}</div>
    <div class="q-dbtns">${next ? `<a class="btn big solid" href="#detective/${next.id}">Next case: ${esc(next.title)} →</a>` : ""}<a class="btn big" href="#detective">All cases</a><button class="btn big" id="mReplay">↺ Replay</button></div></div>`;
}

function live(c, s, k, el, redraw){
  const g = prog(c.id); let tries = 0, hint = false, over = false;
  const opts = shuffle(s.opts.map(o => ({t:o[0], ok:o[1], why:o[2]})));
  el.innerHTML = `<div class="q-stephead"><b>${s.final ? "🔐 Final verdict" : `🔎 Clue ${k + 1} of ${c.steps.length}`}</b></div>
    <p class="q-stepq">${fm(s.q)}</p>
    ${s.sql ? `<p class="muted q-steptip">Query the case database to find out, then pick your answer. <a class="q-detjump" href="#mCon" data-jump>↓ Open the SQL console</a></p>` : ""}
    <div class="q-dopts">${opts.map((o, j) => `<button class="q-dopt" data-j="${j}"><kbd>${j + 1}</kbd><span>${fm(o.t)}</span></button>`).join("")}</div>
    <div class="q-dbtns">${s.hint ? `<button class="btn" id="mHint">💡 Hint</button>` : ""}</div><div id="mMsg" aria-live="polite"></div>`;
  const msg = el.querySelector("#mMsg");
  const hb = el.querySelector("#mHint"); if (hb) hb.onclick = () => { hint = true; hb.disabled = true; msg.insertAdjacentHTML("afterbegin", `<div class="q-dhint">💡 ${fm(s.hint)}</div>`); };
  const pick = j => {
    if (over) return; const o = opts[j], b = el.querySelector(`[data-j="${j}"]`); if (b.disabled) return;
    tries++;
    if (o.ok !== 1){ b.disabled = true; b.classList.add("no"); b.insertAdjacentHTML("beforeend", `<small class="q-dwhy">❌ ${fm(o.why)}</small>`);
      if (tries === 2 && s.hint && !hint) msg.innerHTML = `<p class="muted">Stuck? Try the hint.</p>`; return; }
    over = true; setKeys(null);
    const st = tries === 1 ? (hint ? 2 : 3) : tries === 2 ? 2 : 1;
    b.classList.add("best", "picked"); b.insertAdjacentHTML("beforeend", `<small class="q-dwhy">✅ ${fm(o.why)}</small>`);
    const firstTime = !(g.st[k] > 0);
    g.st[k] = Math.max(g.st[k] || 0, st); g.s = Math.max(g.s, k + 1); save();
    if (firstTime) addXP(st * 2);
    if (k + 1 >= c.steps.length){
      if (firstTime) addXP(20);
      unlock("sleuth"); if (CASES.every(closed)) unlock("detective");
      confetti(); setTimeout(confetti, 600);
    } else toast(st === 3 ? "🎯 Clue cracked!" : "🔎 Clue found");
    setTimeout(() => { redraw(); const nx = root().querySelector("#mNow, .q-closed"); if (nx) nx.scrollIntoView({behavior:"smooth", block:"center"}); }, 900);
  };
  el.querySelectorAll(".q-dopt").forEach(b => b.onclick = () => pick(+b.dataset.j));
  const jp = el.querySelector("[data-jump]"); if (jp) jp.onclick = e => { e.preventDefault(); const c = root().querySelector("#mCon"); c.scrollIntoView({behavior:"smooth", block:"start"}); setTimeout(() => { const t = c.querySelector("textarea"); if (t) t.focus({preventScroll:true}); }, 400); };
  setKeys(e => { if (/^(TEXTAREA|INPUT)$/.test((e.target || {}).tagName || "")) return; const n = +e.key; if (n >= 1 && n <= opts.length) pick(n - 1); });
}

document.addEventListener("click", e => { if (e.target && e.target.id === "mReplay"){ const m = location.hash.match(/^#detective\/(.+)$/), c = m && CASES.find(x => x.id === m[1]); if (c){ prog(c.id).s = 0; save(); casePage(c); } } });
Q.detective = {route};
})();

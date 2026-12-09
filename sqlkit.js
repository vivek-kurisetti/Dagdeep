// Shared SQL tools for Daily prep and SQL Detective: loads sql.js (SQLite in WebAssembly) on demand,
// runs queries on a fresh copy of a database, compares results and renders tables and a small SQL console.
(function(){
const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
let SQLp = null;
function engine(){
  if (SQLp) return SQLp;
  SQLp = new Promise((ok, bad) => {
    if (window.initSqlJs) return window.initSqlJs({locateFile:f => "vendor/" + f}).then(ok, bad);
    const s = document.createElement("script"); s.src = "vendor/sql-wasm.js";
    s.onload = () => window.initSqlJs({locateFile:f => "vendor/" + f}).then(ok, bad);
    s.onerror = bad; document.head.appendChild(s);
  });
  SQLp.catch(() => { SQLp = null; });
  return SQLp;
}
const fresh = (SQL, data) => { const db = new SQL.Database(); db.run(data); return db; };
function run(SQL, data, text){
  const db = fresh(SQL, data);   // a fresh copy every run, so DROP/DELETE can't break anything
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
      const sorted = x => x.map(key).sort().join("|");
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

// Schema browser: one collapsible entry per table with columns, row count and a preview.
function schema(SQL, data){
  const d = fresh(SQL, data);
  try {
    const tabs = d.exec("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")[0].values.map(r => r[0]);
    return tabs.map(t => { const cols = d.exec(`PRAGMA table_info(${t})`)[0].values.map(c => `${esc(c[1])} <i>${esc(c[2].toLowerCase())}</i>`); const n = d.exec(`SELECT COUNT(*) FROM ${t}`)[0].values[0][0];
      return `<details class="q-dtab"><summary><code>${esc(t)}</code> <small>${n} rows</small><span>${cols.join(", ")}</span></summary>${table(d.exec(`SELECT * FROM ${t} LIMIT 8`)[0] || {columns:[], values:[]}, 8)}</details>`; }).join("");
  } finally { d.close(); }
}

// A self-contained console: schema, editor, Run button, result. Used by SQL Detective.
function console_(el, data, {id = "k", rows = 6, placeholder = "SELECT * FROM ...", onKeys} = {}){
  el.innerHTML = `<div class="q-dschema"><div class="q-kt muted" id="${id}T">Loading the database…</div></div>
    <label class="q-dlab" for="${id}Sql">SQL console <small class="muted">SQLite · your queries never change the data</small></label>
    <textarea id="${id}Sql" class="q-dsql" spellcheck="false" rows="${rows}" placeholder="${esc(placeholder)}"></textarea>
    <div class="q-dbtns"><button class="btn" id="${id}Run">▶ Run <small>Ctrl+Enter</small></button></div><div id="${id}Out" aria-live="polite"></div>`;
  const ta = el.querySelector(`#${id}Sql`), out = el.querySelector(`#${id}Out`); let SQL = null;
  engine().then(S => { SQL = S; el.querySelector(`#${id}T`).innerHTML = schema(S, data); })
    .catch(() => { el.querySelector(`#${id}T`).innerHTML = `<span class="q-bad">Couldn't load the SQL engine. Refresh to try again.</span>`; });
  const go = () => {
    if (!SQL){ out.innerHTML = `<p class="muted">Database still loading…</p>`; return; }
    const text = ta.value.trim(); if (!text){ out.innerHTML = `<p class="muted">Write a query first.</p>`; return; }
    try { out.innerHTML = `<h4>Result</h4>${table(run(SQL, data, text))}`; } catch(e){ out.innerHTML = `<div class="q-derr">⚠️ ${esc(String(e.message || e))}</div>`; }
  };
  el.querySelector(`#${id}Run`).onclick = go;
  ta.addEventListener("keydown", e => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)){ e.preventDefault(); go(); }
    if (e.key === "Tab" && !e.shiftKey && ta.value){ e.preventDefault(); const s = ta.selectionStart; ta.setRangeText("  ", s, ta.selectionEnd, "end"); }
  });
  return {set:v => { ta.value = v; ta.focus(); }, run:go, ready:() => !!SQL};
}
window.SQLKIT = {engine, fresh, run, compare, table, schema, console:console_, esc};
})();

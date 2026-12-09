// Pre-renders crawlable static pages so Google can index Dagdeep's content (the app itself lives behind # routes,
// which search engines treat as one page). Run in CI after copying the site:
//   SITE=https://example.com/ node tools/prerender.mjs _site
// Writes: learn/ (every topic and concept), detective/, spark-lab/, flows/, daily/, privacy/, 404.html, sitemap.xml, robots.txt.
import fs from "node:fs";
import path from "node:path";

const root = new URL("../", import.meta.url).pathname;
const out = path.resolve(process.argv[2] || "_site");
let SITE = process.env.SITE || "https://vivek-kurisetti.github.io/Dagdeep/";
if (!SITE.endsWith("/")) SITE += "/";
const read = f => fs.readFileSync(root + f, "utf8");
const TODAY = (process.env.BUILD_DATE || new Date().toISOString()).slice(0, 10);
const AUTHOR = {"@type":"Person", name:"Vivek Kurisetti", url:"https://www.linkedin.com/in/vivek-kurisetti"};
const REPO = "https://github.com/vivek-kurisetti/Dagdeep";

/* ---------- load content (same loaders as tests/validate.mjs) ---------- */
const Z = {data:{}, D:{}};
const QS = new Proxy({zone:(id, z) => Z.data[id] = z, more:(id, l) => Z.data[id] && Z.data[id].levels.push(...l), deep:(id, m) => Z.D[id] = Object.assign(Z.D[id] || {}, m)}, {get:(t, k) => k in t ? t[k] : () => ({})});
for (const f of fs.readdirSync(root + "zones")) try { new Function("window", "QUEST", read("zones/" + f))({}, QS); } catch(e){}
for (const f of fs.readdirSync(root + "deep")) new Function("QUEST", read("deep/" + f))(QS);
const qe = read("quest-engine.js");
const grab = (src, start) => { const i = src.indexOf(start); const j = src.indexOf("\n]", i); return new Function("return " + src.slice(i + start.length - 1, j + 2))(); };
const ZONES = grab(qe, "const ZONES = [").map(([id, world, title, short]) => ({id, world, title, short}));
const WORLDS = {de:"Data Engineering", ai:"AI Engineering"};
globalThis.window = {};
new Function(read("mystery-data.js"))();
new Function(read("spark-lab-data.js"))();
new Function(read("daily-data.js"))();
const CASES = window.MYSTERY.CASES, LAB = window.SPARKLAB, DAILY = window.DAILY;
const fl = read("flows.js");
const FLOWS = new Function(fl.slice(fl.indexOf("const FLOWS"), fl.indexOf("const ORDER")).replace("const FLOWS =", "return ").trim().replace(/;$/, ""))();

/* ---------- text helpers (ported from quest-engine.js) ---------- */
const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const fm = t => esc(t).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/(^|[\s(])\*([^*\s][^*]*?)\*(?=[\s).,:;!?]|$)/g, "$1<i>$2</i>").replace(/«(.+?)»/g, "<code>$1</code>").replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\n/g, "<br>");
const plain = t => String(t || "").replace(/<[^>]+>/g, "").replace(/\*\*|«|»|`|~~~/g, "").replace(/\s+/g, " ").trim();
const clip = (t, n = 155) => { t = plain(t); return t.length <= n ? t : t.slice(0, t.lastIndexOf(" ", n - 1)) + "…"; };
const slug = t => plain(t).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 70) || "x";
function md(t, rel){
  const L = String(t || "").split("\n"), o = []; let i = 0;
  const special = l => /^\d+\.\s/.test(l) || l.startsWith("![") || l.startsWith("~~~") || l.startsWith("### ") || l.startsWith("- ") || l.trim().startsWith("|") || !l.trim();
  while (i < L.length){
    const l = L[i];
    if (!l.trim()){ i++; continue; }
    if (l.startsWith("~~~")){ const b = []; i++; while (i < L.length && !L[i].startsWith("~~~")) b.push(L[i++]); i++; o.push(`<pre><code>${esc(b.join("\n"))}</code></pre>`); continue; }
    if (l.startsWith("### ")){ o.push(`<h3>${fm(l.slice(4))}</h3>`); i++; continue; }
    { const im = l.match(/^!\[(.*)\]\((.+)\)$/); if (im){ o.push(`<figure><img src="${rel}${esc(im[2])}" alt="${esc(im[1] || "Screenshot")}" loading="lazy"><figcaption>${fm(im[1])}</figcaption></figure>`); i++; continue; } }
    if (/^\d+\.\s/.test(l)){ const b = []; while (i < L.length && /^\d+\.\s/.test(L[i])) b.push(L[i++].replace(/^\d+\.\s/, "")); o.push(`<ol>${b.map(x => `<li>${fm(x)}</li>`).join("")}</ol>`); continue; }
    if (l.startsWith("- ")){ const b = []; while (i < L.length && L[i].startsWith("- ")) b.push(L[i++].slice(2)); o.push(`<ul>${b.map(x => `<li>${fm(x)}</li>`).join("")}</ul>`); continue; }
    if (l.trim().startsWith("|")){ const b = []; while (i < L.length && L[i].trim().startsWith("|")) b.push(L[i++].trim());
      const rows = b.filter(x => !/^\|[\s:|-]+\|$/.test(x)).map(x => x.replace(/^\||\|$/g, "").split("|").map(c => c.trim()));
      o.push(`<div class="tw"><table><thead><tr>${rows[0].map(x => `<th>${fm(x)}</th>`).join("")}</tr></thead><tbody>${rows.slice(1).map(r => `<tr>${r.map(x => `<td>${fm(x)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`); continue; }
    const b = []; while (i < L.length && !special(L[i])) b.push(L[i++]); o.push(`<p>${b.map(fm).join(" ")}</p>`);
  }
  return o.join("");
}
const dataTable = t => t.err ? `<p><b>Error:</b> <code>${esc(t.err)}</code></p>` : `<div class="tw"><table><thead><tr>${t.cols.map(c => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${t.rows.map(r => `<tr>${r.map(v => `<td>${v === null ? "<i>NULL</i>" : esc(String(v))}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;

/* ---------- page shell ---------- */
const urls = [];
function page(rel_path, {title, desc, h1, body, crumbs = [], ld = [], type = "article", priority = 0.6}){
  const depth = rel_path ? rel_path.split("/").length : 0, rel = "../".repeat(depth);
  const url = SITE + (rel_path ? rel_path + "/" : "");
  const bc = [["Dagdeep", ""], ...crumbs];
  const ldAll = [...ld, {"@context":"https://schema.org", "@type":"BreadcrumbList", itemListElement:bc.concat([[h1, rel_path]]).map(([n, p], i) => ({"@type":"ListItem", position:i + 1, name:plain(n), item:SITE + (p ? p + "/" : "")}))}];
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta name="theme-color" content="#15202b">
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="Dagdeep">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${SITE}img/og.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${rel}img/icon-192.png">
<link rel="apple-touch-icon" href="${rel}img/icon-180.png">
<link rel="manifest" href="${rel}manifest.webmanifest">
<link rel="stylesheet" href="${rel}static.css">
${ldAll.map(x => `<script type="application/ld+json">${JSON.stringify(x).replace(/</g, "\\u003c")}</script>`).join("\n")}
</head>
<body>
<header class="top"><div><a class="brand" href="${rel}">Dagdeep</a><nav aria-label="Main"><a href="${rel}#play">Play</a><a href="${rel}learn/">Topics</a><a href="${rel}detective/">SQL Detective</a><a href="${rel}spark-lab/">Spark Lab</a><a href="${rel}daily/">Daily prep</a></nav></div></header>
<main>
<nav class="crumbs" aria-label="Breadcrumb">${bc.map(([n, p]) => `<a href="${rel}${p ? p + "/" : ""}">${esc(plain(n))}</a>`).join(" › ")}</nav>
<h1>${fm(h1)}</h1>
${body(rel)}
</main>
<footer><div><span>Dagdeep · learn data &amp; AI engineering by playing · by <a href="https://www.linkedin.com/in/vivek-kurisetti">Vivek Kurisetti</a></span><span><a href="${rel}privacy/">Privacy</a> · <a href="${REPO}">GitHub</a> · <a href="${rel}#about">About</a></span></div></footer>
</body>
</html>
`;
  const dir = path.join(out, rel_path || "");
  fs.mkdirSync(dir, {recursive:true});
  fs.writeFileSync(path.join(dir, rel_path === "404" ? "../404.html" : "index.html"), html);
  if (rel_path !== "404") urls.push([url, priority]);
}
const resource = (name, desc, url, kind, extra = {}) => ({"@context":"https://schema.org", "@type":"LearningResource", name:plain(name), description:desc, url:SITE + url + "/", inLanguage:"en", learningResourceType:kind, isAccessibleForFree:true, author:AUTHOR, publisher:{"@type":"Organization", name:"Dagdeep", url:SITE}, ...extra});

/* ---------- Topics: every zone and concept ---------- */
const LVLW = {E:"Beginner", M:"Intermediate", H:"Advanced"};
let conceptN = 0;
const zoneConcepts = {};
for (const z of ZONES){
  const Zd = Z.data[z.id]; if (!Zd) continue;
  const list = [], seen = new Set();
  (Zd.levels || []).forEach((L, li) => (L.rounds || []).forEach(r => { if (r[0] !== "learn") return;
    let s = slug(r[1]); while (seen.has(s)) s += "-2"; seen.add(s);
    list.push({z, li, level:L, r, s, D:(Z.D[z.id] || {})[r[1]] || {}}); }));
  zoneConcepts[z.id] = list;
}
for (const z of ZONES){
  const list = zoneConcepts[z.id]; if (!list) continue;
  list.forEach((c, k) => {
    conceptN++;
    const {r, D, li, level} = c, prev = list[k - 1], next = list[k + 1];
    const p = `learn/${z.id}/${c.s}`, desc = clip(r[2]);
    const sec = (ic, h, html) => html ? `<section class="sec"><h2>${ic} ${h}</h2>${html}</section>` : "";
    page(p, {title:`${plain(r[1])} · ${z.title} explained with examples | Dagdeep`, desc, h1:r[1],
      crumbs:[["Topics", "learn"], [z.title, `learn/${z.id}`]], priority:0.7,
      ld:[resource(`${plain(r[1])} (${z.title})`, desc, p, "Concept explainer", {about:z.title, teaches:plain(r[1]), isPartOf:{"@type":"Course", name:`${z.title} on Dagdeep`, url:`${SITE}learn/${z.id}/`, description:z.short, provider:{"@type":"Organization", name:"Dagdeep", url:SITE}}})],
      body:rel => `<p class="lead">${fm(r[2])}</p>
        <p><span class="tag">${esc(z.title)}</span><span class="tag">${esc(WORLDS[z.world])}</span><span class="tag">Drill ${li + 1}: ${esc(level.t)}</span></p>
        ${r[3] && r[3].length ? `<ol>${r[3].map(f => `<li>${fm(f)}</li>`).join("")}</ol>` : ""}
        ${r[4] ? `<pre><code>${esc(r[4])}</code></pre>` : ""}
        ${sec("🔍", "In depth", D.d ? md(D.d, rel) : "")}
        ${sec("🏠", "Real-life analogy", D.life ? `<p>${fm(D.life)}</p>` : "")}
        ${sec("🏭", "On the job", D.work ? md(D.work, rel) : "")}
        ${sec("💻", "Example", D.ex ? `<pre><code>${esc(D.ex)}</code></pre>` : "")}
        ${sec("⚠️", "Common mistakes", D.pit && D.pit.length ? `<ul>${D.pit.map(x => `<li>${fm(x)}</li>`).join("")}</ul>` : "")}
        ${r[5] ? sec("⚙️", "Internals", md(r[5], rel)) : ""}
        ${D.q ? `<details><summary>🧠 Interview check: ${fm(D.q[0])}</summary><p>${fm(D.q[1])}</p></details>` : ""}
        <div class="card"><b>Practise it.</b> Drill ${li + 1} of the ${esc(z.title)} zone turns this concept into quick decisions, bug hunts and ordering puzzles.<br>
        <a class="cta" href="${rel}#learn-${z.id}-${li}">▶ Play the drill</a> <a class="cta alt" href="${rel}#zone-${z.id}">Open the ${esc(z.title)} zone</a></div>
        <nav class="pn" aria-label="More ${esc(z.title)} concepts">${prev ? `<a href="${rel}learn/${z.id}/${prev.s}/">← ${esc(plain(prev.r[1]))}</a>` : "<span></span>"}${next ? `<a href="${rel}learn/${z.id}/${next.s}/">${esc(plain(next.r[1]))} →</a>` : ""}</nav>`});
  });
  const desc = `${z.title}: ${z.short}. ${list.length} concepts explained in depth with real-life analogies, on-the-job stories, code examples and common mistakes.`;
  page(`learn/${z.id}`, {title:`Learn ${z.title}: ${list.length} concepts with examples | Dagdeep`, desc, h1:`Learn ${z.title}`, crumbs:[["Topics", "learn"]], priority:0.8,
    ld:[{"@context":"https://schema.org", "@type":"Course", name:`${z.title} on Dagdeep`, description:desc, url:`${SITE}learn/${z.id}/`, inLanguage:"en", isAccessibleForFree:true, provider:{"@type":"Organization", name:"Dagdeep", url:SITE},
      hasCourseInstance:{"@type":"CourseInstance", courseMode:"online", courseWorkload:`PT${Math.max(1, Math.round(list.length * 6 / 60))}H`}, offers:{"@type":"Offer", price:0, priceCurrency:"USD", category:"Free"}}],
    body:rel => `<p class="lead">${esc(z.short)}. ${list.length} concepts, each with an in-depth explanation, a real-life analogy, a story from the job, an example and the usual mistakes.</p>
      <a class="cta" href="${rel}#zone-${z.id}">▶ Play the ${esc(z.title)} zone</a>
      ${[...new Set(list.map(c => c.li))].map(li => { const L = Zd(z).levels[li]; return `<h2>Drill ${li + 1}: ${fm(L.t)}</h2>${L.sub ? `<p class="muted">${fm(L.sub)}</p>` : ""}<ul class="grid">${list.filter(c => c.li === li).map(c => `<li><a href="${rel}learn/${z.id}/${c.s}/">${fm(c.r[1])}</a><p>${esc(clip(c.r[2], 120))}</p></li>`).join("")}</ul>`; }).join("")}`});
}
function Zd(z){ return Z.data[z.id]; }
page("learn", {title:"Data & AI engineering topics: Spark, Kafka, Iceberg, RAG, agents and more | Dagdeep", desc:`${conceptN} concepts across ${ZONES.length} data and AI engineering topics, each explained in depth with analogies, real work stories, examples and common mistakes.`, h1:"Topics", priority:0.9,
  body:rel => ["de", "ai"].map(w => `<h2>${WORLDS[w]}</h2><ul class="grid">${ZONES.filter(z => z.world === w && zoneConcepts[z.id]).map(z => `<li><a href="${rel}learn/${z.id}/">${esc(z.title)}</a><p>${esc(z.short)} · ${zoneConcepts[z.id].length} concepts</p></li>`).join("")}</ul>`).join("")});

/* ---------- SQL Detective ---------- */
CASES.forEach((c, i) => {
  const p = `detective/${c.id}`, desc = clip(`SQL mystery: ${plain(c.teaser)} ${plain(c.story)}`);
  page(p, {title:`${c.title}: a SQL mystery to solve | SQL Detective · Dagdeep`, desc, h1:`${c.icon} ${c.title}`, crumbs:[["SQL Detective", "detective"]], priority:0.7,
    ld:[resource(`${c.title} (SQL mystery)`, desc, p, "Interactive exercise", {educationalLevel:LVLW[c.lvl], teaches:c.skills.join(", "), interactivityType:"active"})],
    body:rel => `<p class="lead">${fm(c.teaser)}</p><p>${c.skills.map(s => `<span class="tag">${esc(s)}</span>`).join("")}<span class="tag">${LVLW[c.lvl]}</span></p>
      <div class="card">${md(c.story, rel)}</div>
      <h2>The clues</h2><p>Each clue is answered by querying the case database (SQLite, right in your browser), then picking the answer.</p>
      <ol>${c.steps.map(s => `<li>${fm(s.q)}</li>`).join("")}</ol>
      <a class="cta" href="${rel}#detective/${c.id}">🕵️ Solve this case</a>
      <h2>What you practise</h2><p>${fm(c.lesson)}</p>
      <nav class="pn">${CASES[i - 1] ? `<a href="${rel}detective/${CASES[i - 1].id}/">← ${esc(CASES[i - 1].title)}</a>` : "<span></span>"}${CASES[i + 1] ? `<a href="${rel}detective/${CASES[i + 1].id}/">${esc(CASES[i + 1].title)} →</a>` : ""}</nav>`});
});
page("detective", {title:"SQL Detective: solve mysteries with SQL (free, in your browser) | Dagdeep", desc:`${CASES.length} story cases solved by writing SQL against a real database in your browser: fraud, missing rows, coupon rings, cost spikes. Joins, anti-joins, window functions and reconciliation.`, h1:"🕵️ SQL Detective", priority:0.9,
  ld:[resource("SQL Detective", "Solve story-driven mysteries by querying a SQLite database in the browser.", "detective", "Interactive exercise", {interactivityType:"active"})],
  body:rel => `<p class="lead">Solve mysteries with SQL. Every case ships with its own database. Query it in the browser, follow the clues, pick the answer, close the case.</p><a class="cta" href="${rel}#detective">Start investigating</a>
    <ul class="grid">${CASES.map(c => `<li><a href="${rel}detective/${c.id}/">${c.icon} ${esc(c.title)}</a><p>${esc(c.teaser)}</p><p>${LVLW[c.lvl]} · ${esc(c.skills.join(" · "))}</p></li>`).join("")}</ul>`});

/* ---------- Spark Lab ---------- */
const KIND = {out:"Predict the output", code:"Pick the code", plan:"Count the shuffles"};
LAB.P.forEach((q, i) => {
  const p = `spark-lab/${q.id}`, desc = clip(`PySpark puzzle: ${plain(q.prompt)} ${plain(q.explain)}`);
  const right = q.kind === "plan" ? null : q.opts.find(o => o.ok === 1);
  page(p, {title:`PySpark: ${plain(q.title)} (${KIND[q.kind].toLowerCase()}) | Spark Lab · Dagdeep`, desc, h1:q.title, crumbs:[["Spark Lab", "spark-lab"]], priority:0.6,
    ld:[resource(`PySpark puzzle: ${q.title}`, desc, p, "Practice problem", {educationalLevel:LVLW[q.lvl], about:["Apache Spark", "PySpark", q.topic]})],
    body:rel => `<p><span class="tag">${KIND[q.kind]}</span><span class="tag">${esc(q.topic)}</span><span class="tag">${LVLW[q.lvl]}</span></p>
      <div class="lead">${md(q.prompt, rel)}</div>
      ${Object.entries(q.inputs).map(([n, t]) => `<h2>Input <code>${esc(n)}</code></h2>${dataTable(t)}`).join("")}
      ${q.kind === "code" ? `<h2>Wanted output</h2>${dataTable(q.target)}<h2>Which code produces it?</h2>${q.opts.map((o, k) => `<p><b>Option ${"ABCD"[k]}</b></p><pre><code>${esc(o.code)}</code></pre>`).join("")}`
        : `<h2>Code</h2><pre><code>${esc(q.code)}</code></pre>${q.kind === "plan" ? "<p><b>How many shuffle Exchanges are in the physical plan?</b></p>" : "<p><b>What does it return?</b></p>"}`}
      <a class="cta" href="${rel}#sparklab/${q.id}">⚡ Try it (pick an answer)</a>
      <details><summary>Show the answer and explanation</summary>
        ${q.kind === "plan" ? `<p><b>${q.answer}</b> shuffle${q.answer === 1 ? "" : "s"}.</p><pre><code>${esc(q.plan.join("\n"))}</code></pre>` : q.kind === "code" ? `<pre><code>${esc(right.code)}</code></pre>` : dataTable(right.res)}
        ${md(q.explain, rel)}<p class="muted">Output produced by running PySpark ${esc(LAB.version)}.</p></details>
      <nav class="pn">${LAB.P[i - 1] ? `<a href="${rel}spark-lab/${LAB.P[i - 1].id}/">← ${esc(LAB.P[i - 1].title)}</a>` : "<span></span>"}${LAB.P[i + 1] ? `<a href="${rel}spark-lab/${LAB.P[i + 1].id}/">${esc(LAB.P[i + 1].title)} →</a>` : ""}</nav>`});
});
const labTopics = [...new Set(LAB.P.map(q => q.topic))];
page("spark-lab", {title:"Spark Lab: PySpark transformation puzzles (joins, windows, NULLs, shuffles) | Dagdeep", desc:`${LAB.P.length} PySpark puzzles verified on real Spark: predict the output, pick the right code, count the shuffles. Joins, window functions, NULL handling, explode, pivot and query plans.`, h1:"⚡ Spark Lab", priority:0.9,
  ld:[resource("Spark Lab", "PySpark transformation puzzles verified on real Spark.", "spark-lab", "Practice problem", {about:["Apache Spark", "PySpark"]})],
  body:rel => `<p class="lead">Look at the input and the code, then pick what Spark really returns. Every answer was produced by PySpark ${esc(LAB.version)}, so the NULLs, ties and surprises are real.</p><a class="cta" href="${rel}#sparklab">Play Spark Lab</a>
    ${labTopics.map(t => `<h2>${esc(t)}</h2><ul class="grid">${LAB.P.filter(q => q.topic === t).map(q => `<li><a href="${rel}spark-lab/${q.id}/">${esc(q.title)}</a><p>${KIND[q.kind]} · ${LVLW[q.lvl]}</p></li>`).join("")}</ul>`).join("")}`});

/* ---------- Data flows ---------- */
const flowIds = Object.keys(FLOWS);
flowIds.forEach(id => {
  const f = FLOWS[id], name = `${f.tab} ${f.sub}`, p = `flows/${id}`, desc = clip(`Step by step: ${plain(f.intro)}`);
  page(p, {title:`How ${name} works, step by step | Dagdeep data flows`, desc, h1:`How ${name} works`, crumbs:[["Data flows", "flows"]], priority:0.7,
    ld:[resource(`How ${name} works`, desc, p, "Animated walkthrough", {about:f.tab})],
    body:rel => `<p class="lead">${f.intro}</p><a class="cta" href="${rel}#${id}">▶ Watch the animated flow</a>
      <ol>${f.steps.map(s => `<li><h2>${esc(s.title)}</h2><p>${s.body}</p>${s.code ? `<pre><code>${esc(s.code)}</code></pre>` : ""}</li>`).join("")}</ol>`});
});
page("flows", {title:"How databases and engines work inside: animated data flows | Dagdeep", desc:"Step-by-step walkthroughs of what happens inside Spark, Postgres, MySQL, Redshift, Iceberg and CDC when you read and write data.", h1:"Data flows", priority:0.8,
  body:rel => `<p class="lead">What really happens inside the engine when you read or write data, one step at a time.</p><ul class="grid">${flowIds.map(id => `<li><a href="${rel}flows/${id}/">${esc(FLOWS[id].tab)} ${esc(FLOWS[id].sub)}</a><p>${esc(clip(FLOWS[id].intro, 110))}</p></li>`).join("")}</ul>`});

/* ---------- Daily, privacy, 404 ---------- */
const nP = Object.keys(DAILY.P).length, nSQL = Object.values(DAILY.P).filter(p => p.t === "sql").length;
page("daily", {title:"Daily data engineering interview prep: one problem a day | Dagdeep", desc:`A new data-engineering interview problem every day at 6 AM: SQL you run against a real database, design decisions, debugging, estimates and more. ${nP} problems, streaks and goals.`, h1:"Daily interview prep", priority:0.8,
  body:rel => `<p class="lead">One problem a day, a different kind each time, so prep becomes a habit.</p><a class="cta" href="${rel}#daily">Solve today's problem</a>
    <ul class="grid"><li><b>🧮 Write SQL</b><p>${nSQL} problems on sample databases, checked on hidden edge-case data too.</p></li><li><b>🏗️ Design decisions</b><p>Pick the right architecture and learn why the others fall short.</p></li><li><b>🐞 Find the bug</b><p>Spot the line that breaks a pipeline.</p></li><li><b>📐 Estimate</b><p>Back-of-the-envelope sizing.</p></li><li><b>✍️ Explain it</b><p>Answer in your own words like in a real interview.</p></li><li><b>🔮 Predict the output</b><p>Read code, predict what it prints.</p></li></ul>
    <h2>Streaks and goals</h2><p>Three daily goals (solve the problem, earn 50 XP, read 3 concepts), streak freezes, milestones and a weekly recap. Progress syncs across devices when you sign in with Google.</p>`});
page("privacy", {title:"Privacy policy | Dagdeep", desc:"What Dagdeep stores, why, and how to delete it.", h1:"Privacy policy", priority:0.3, type:"website",
  body:() => `<p class="muted">Last updated ${TODAY}</p>
    <h2>The short version</h2><p>Dagdeep is a free learning game. It works without an account. If you sign in, your game progress is saved so you can continue on another device. There are no ads, and nothing is sold or shared for marketing.</p>
    <h2>What is stored</h2><ul><li><b>Without signing in:</b> your progress (XP, stars, streaks, settings) is kept only in your browser's local storage on your device.</li>
    <li><b>If you sign in with Google:</b> we receive your Google account ID, name, email address and profile photo from Google Sign-In (Firebase Authentication). Your progress and display name are saved in Google Cloud Firestore under your account ID so they sync across devices.</li>
    <li><b>Error reports:</b> if something breaks while you are signed in, a short technical report (error message, page, app version, browser type) is saved so it can be fixed. It contains no answers you typed.</li>
    <li><b>AI grading (optional, if enabled):</b> when you ask for feedback on a written answer, that answer is sent to the grading service and to Anthropic's API to produce feedback. It is not used to identify you.</li></ul>
    <h2>What is not collected</h2><p>No advertising IDs, no location, no contacts, no tracking cookies and no analytics profiles. SQL you run in SQL Detective and Daily prep runs entirely inside your browser.</p>
    <h2>Where data lives</h2><p>Account data is stored by Google Firebase (Google Cloud). The website is hosted on GitHub Pages, which may keep standard server logs (such as IP addresses) for security.</p>
    <h2>Deleting your data</h2><p>Use <b>Account → Start fresh</b> to clear your progress, and sign out to stop syncing. To delete your account data entirely, open an issue at <a href="${REPO}/issues">${REPO.replace("https://", "")}</a> or contact the author on <a href="https://www.linkedin.com/in/vivek-kurisetti">LinkedIn</a>, and it will be removed within 30 days. Clearing your browser storage removes local progress.</p>
    <h2>Children</h2><p>Dagdeep is meant for students and working professionals and is not directed at children under 13.</p>
    <h2>Changes</h2><p>Changes to this policy will be posted on this page with a new date.</p>`});
page("404", {title:"Page not found | Dagdeep", desc:"This page doesn't exist.", h1:"Page not found", type:"website",
  body:() => `<p class="lead">That page doesn't exist (or moved).</p><p><a class="cta" href="${SITE}">Go to Dagdeep</a> <a class="cta alt" href="${SITE}learn/">Browse topics</a></p>`});
// The 404 page is served from any depth, so its relative links would break: rewrite them to absolute URLs.
{ const f = path.join(out, "404.html"); fs.writeFileSync(f, fs.readFileSync(f, "utf8").replace(/(href|src)="(?:\.\.\/)+/g, `$1="${SITE}`)); fs.rmSync(path.join(out, "404"), {recursive:true, force:true}); }

/* ---------- sitemap + robots ---------- */
urls.unshift([SITE, 1.0]);
fs.writeFileSync(path.join(out, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(([u, p]) => `  <url><loc>${esc(u)}</loc><lastmod>${TODAY}</lastmod><priority>${p.toFixed(1)}</priority></url>`).join("\n")}\n</urlset>\n`);
fs.writeFileSync(path.join(out, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}sitemap.xml\n`);
console.log(`pre-rendered ${urls.length} pages (${conceptN} concepts, ${CASES.length} cases, ${LAB.P.length} Spark Lab puzzles, ${flowIds.length} flows) for ${SITE}`);

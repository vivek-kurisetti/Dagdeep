// Lighthouse checks on the built site. Fails CI if accessibility / best practices / SEO drop below the budget.
// Run: node tests/lighthouse.mjs _site
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import lighthouse from "lighthouse";
import * as chromeLauncher from "chrome-launcher";
import {chromium} from "playwright";

const dir = path.resolve(process.argv[2] || "_site");
const TYPES = {".html":"text/html", ".js":"text/javascript", ".css":"text/css", ".wasm":"application/wasm", ".png":"image/png", ".webmanifest":"application/manifest+json", ".txt":"text/plain", ".json":"application/json"};
const server = http.createServer((req, res) => {
  const p = path.join(dir, decodeURIComponent(req.url.split("?")[0]).replace(/\/$/, "/index.html"));
  if (!p.startsWith(dir) || !fs.existsSync(p)){ res.writeHead(404); return res.end(); }
  res.writeHead(200, {"Content-Type":TYPES[path.extname(p)] || "application/octet-stream"}); fs.createReadStream(p).pipe(res);
}).listen(0);
const base = `http://localhost:${server.address().port}/`;
const BUDGET = {accessibility:0.95, "best-practices":0.9, seo:0.9};
const PAGES = ["#play", "#daily", "#zone-spark/learn", "#detective/midnight-refunds", "#sparklab/filter-null", "learn/spark/dataframes-are-recipes/", "spark-lab/running-sum-ties/"];

const chrome = await chromeLauncher.launch({chromePath:process.env.CHROME || chromium.executablePath(), chromeFlags:["--headless=new", "--no-sandbox"]});
const bad = [];
for (const h of PAGES){
  const r = await lighthouse(base + h, {port:chrome.port, output:"json", logLevel:"error", onlyCategories:Object.keys(BUDGET), formFactor:"mobile", screenEmulation:{mobile:true, width:390, height:844, deviceScaleFactor:2, disabled:false}});
  const line = Object.keys(BUDGET).map(k => { const sc = r.lhr.categories[k].score; if (sc < BUDGET[k]) bad.push(`${h} ${k} ${Math.round(sc * 100)} < ${BUDGET[k] * 100}`); return `${k} ${Math.round(sc * 100)}`; }).join(" · ");
  console.log(`${h}: ${line}`);
  for (const k of Object.keys(BUDGET)) if (r.lhr.categories[k].score < BUDGET[k])
    r.lhr.categories[k].auditRefs.map(a => r.lhr.audits[a.id]).filter(a => a.score !== null && a.score < 1 && a.scoreDisplayMode === "binary").forEach(a => console.log(`   ✗ ${a.id}: ${a.title}`));
}
await chrome.kill(); server.close();
if (bad.length){ console.error("Lighthouse budget failed:\n" + bad.join("\n")); process.exit(1); }
console.log("✓ Lighthouse budgets met");

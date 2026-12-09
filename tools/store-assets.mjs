// Generates Play Store listing graphics and the web-app manifest screenshots from the built site.
//   node tools/store-assets.mjs _site            (needs: npm i playwright; set CHROME=/path/to/chrome if needed)
// Writes store/feature-graphic.png, store/icon-512.png, store/phone-*.png, store/tablet-*.png and img/shot-*.png.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import {chromium} from "playwright";

const site = path.resolve(process.argv[2] || "_site"), repo = new URL("../", import.meta.url).pathname;
const T = {".html":"text/html", ".js":"text/javascript", ".css":"text/css", ".wasm":"application/wasm", ".png":"image/png", ".webmanifest":"application/manifest+json"};
const srv = http.createServer((q, r) => { let p = path.join(site, decodeURIComponent(q.url.split("?")[0])); if (p.endsWith("/")) p += "index.html";
  if (!fs.existsSync(p)){ r.writeHead(404); return r.end(); } r.writeHead(200, {"Content-Type":T[path.extname(p)] || "application/octet-stream"}); fs.createReadStream(p).pipe(r); }).listen(0);
const base = `http://localhost:${srv.address().port}/`;
const browser = await chromium.launch({executablePath:process.env.CHROME || undefined});
fs.mkdirSync(repo + "store", {recursive:true});

async function shoot(file, {w, h, dpr, hash, prep, dark}){
  const ctx = await browser.newContext({viewport:{width:w, height:h}, deviceScaleFactor:dpr, colorScheme:dark ? "dark" : "light"});
  await ctx.route(/^https?:\/\/(?!localhost)/, r => r.abort());
  const pg = await ctx.newPage();
  await pg.goto(base + "#play"); await pg.waitForSelector("#qToday");
  await pg.evaluate(() => { const P = QUEST.progress; P.mys = {"midnight-refunds":{s:2, st:{0:3, 1:3}}}; QUEST._.save(); });
  await pg.goto(base + hash); await pg.waitForTimeout(1500);
  if (prep) await prep(pg);
  await pg.waitForTimeout(600);
  await pg.screenshot({path:file}); await ctx.close();
  console.log("wrote", path.relative(repo, file));
}
const SCREENS = [
  ["home", "#play"],
  ["detective", "#detective/midnight-refunds", async pg => { await pg.waitForSelector("#mT .q-dtab", {timeout:20000}); await pg.fill("#mSql", "SELECT c.holder_name, COUNT(*) AS refunds, SUM(r.amount) AS total\nFROM refunds r JOIN cards c USING(card_last4)\nWHERE r.emp_id = 'E107'\n  AND strftime('%H', r.created_at) < '06'\nGROUP BY 1"); await pg.click("#mRun"); await pg.evaluate(() => scrollTo(0, document.querySelector(".q-detcon").getBoundingClientRect().top + scrollY - 80)); }],
  ["sparklab", "#sparklab/running-sum-ties", async pg => pg.evaluate(() => document.querySelector(".q-sinputs").scrollIntoView({block:"start"}))],
  ["daily", "#daily"],
  ["concept", "#zone-spark/learn", async pg => { await pg.waitForSelector(".q-concept"); await pg.evaluate(() => { const c = document.querySelectorAll(".q-concept")[1] || document.querySelector(".q-concept"); c.querySelectorAll("details").forEach(d => d.open = true); if (c.tagName === "DETAILS") c.open = true; c.scrollIntoView({block:"start"}); }); }],
  ["flow", "#spark-stages", async pg => { await pg.waitForSelector("#steps button"); for (let i = 0; i < 4; i++) await pg.click("#next"); }]
];
// Play Store phone screenshots: 1080 x 2160 (2:1, within Play's limits). Tablet: 1920 x 1200.
let n = 0;
for (const [name, hash, prep] of SCREENS) await shoot(`${repo}store/phone-${++n}-${name}.png`, {w:432, h:864, dpr:2.5, hash, prep});
for (const [name, hash, prep] of SCREENS.slice(0, 3)) await shoot(`${repo}store/tablet-${name}.png`, {w:1280, h:800, dpr:1.5, hash, prep});
// Web-app manifest screenshots (richer install dialog on Android and desktop Chrome).
await shoot(`${repo}img/shot-narrow-home.png`, {w:400, h:800, dpr:2, hash:"#play"});
await shoot(`${repo}img/shot-narrow-detective.png`, {w:400, h:800, dpr:2, hash:SCREENS[1][1], prep:SCREENS[1][2]});
await shoot(`${repo}img/shot-wide-sparklab.png`, {w:1280, h:720, dpr:1, hash:SCREENS[2][1], prep:SCREENS[2][2]});

// Feature graphic 1024 x 500 and the 512 x 512 store icon.
{ const ctx = await browser.newContext({viewport:{width:1024, height:500}}); const pg = await ctx.newPage();
  const icon = "data:image/png;base64," + fs.readFileSync(repo + "img/icon-512.png").toString("base64");
  await pg.setContent(`<html><body style="margin:0"><div style="width:1024px;height:500px;box-sizing:border-box;padding:56px 64px;display:flex;align-items:center;gap:48px;
    background:radial-gradient(circle at 85% 20%, #3b2a6b 0, transparent 45%), radial-gradient(circle at 10% 90%, #0f5c52 0, transparent 40%), #15202b; color:#eef1f4; font-family:system-ui,'Segoe UI',Roboto,sans-serif">
    <img src="${icon}" style="width:220px;height:220px;border-radius:48px;box-shadow:0 20px 60px rgba(0,0,0,.45)">
    <div><div style="font-size:30px;font-weight:700;letter-spacing:.18em;text-transform:uppercase;color:#ff9a55">Dagdeep</div>
    <div style="font-size:50px;line-height:1.1;font-weight:800;margin:12px 0 22px">Learn data &amp; AI<br>engineering by playing</div>
    <div style="display:flex;gap:12px;flex-wrap:wrap;font-size:22px;font-weight:600">${["🕵️ SQL Detective", "⚡ Spark Lab", "🔥 Daily prep"].map(t => `<span style="padding:8px 16px;border-radius:999px;background:rgba(255,255,255,.1)">${t}</span>`).join("")}</div></div></div></body></html>`);
  await pg.screenshot({path:repo + "store/feature-graphic.png"}); await ctx.close(); console.log("wrote store/feature-graphic.png"); }
fs.copyFileSync(repo + "img/icon-512.png", repo + "store/icon-512.png");
await browser.close(); srv.close();

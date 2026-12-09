// Browser smoke tests on the built site (_site). Run: node tests/smoke.mjs _site
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import {chromium} from "playwright";

const dir = path.resolve(process.argv[2] || "_site");
const TYPES = {".html":"text/html", ".js":"text/javascript", ".css":"text/css", ".wasm":"application/wasm", ".json":"application/json", ".png":"image/png", ".webmanifest":"application/manifest+json", ".txt":"text/plain"};
const server = http.createServer((req, res) => {
  const p = path.join(dir, decodeURIComponent(req.url.split("?")[0]).replace(/\/$/, "/index.html"));
  if (!p.startsWith(dir) || !fs.existsSync(p)){ res.writeHead(404); return res.end(); }
  res.writeHead(200, {"Content-Type":TYPES[path.extname(p)] || "application/octet-stream", Date:new Date().toUTCString()}); fs.createReadStream(p).pipe(res);
}).listen(0);
const base = `http://localhost:${server.address().port}/`;
const browser = await chromium.launch({executablePath:process.env.CHROME || undefined});
const failures = [];
const check = (name, ok, extra = "") => { console.log(`${ok ? "✓" : "✗"} ${name}${extra ? " · " + extra : ""}`); if (!ok) failures.push(name); };

async function page(w = 390){
  const ctx = await browser.newContext({viewport:{width:w, height:844}});
  await ctx.route(/^https?:\/\/(?!localhost)/, r => r.abort());          // no network beyond the site (Firebase, fonts)
  const pg = await ctx.newPage(); pg.errs = [];
  pg.on("pageerror", e => pg.errs.push(String(e)));
  return {ctx, pg};
}
const noScroll = pg => pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
async function forceDaily(pg, id){
  await pg.goto(base + "#daily"); await pg.waitForSelector("#dCard");
  await pg.evaluate(pid => { const o = DAILY.order, i = o.indexOf(pid), t = QUEST._.dayKey();
    const n = Math.round((Date.parse(t + "T00:00:00Z") - Date.parse(DAILY.start + "T00:00:00Z")) / 864e5) % o.length;
    o.splice(i, 1); o.splice(n, 0, pid); QUEST.daily.route("daily"); }, id);
}

try {
  // Home + goals card
  { const {ctx, pg} = await page(); await pg.goto(base + "#play"); await pg.waitForSelector("#qToday");
    check("home renders with daily goals", await pg.isVisible("#qToday") && !pg.errs.length, pg.errs.join(" | ")); check("home: no sideways scroll", await noScroll(pg)); await ctx.close(); }

  // Concepts + deep notes for every zone
  { const {ctx, pg} = await page(); const zones = fs.readdirSync(path.join(dir, "deep")).map(f => f.replace(".js", "")); let bad = [];
    for (const z of zones){ await pg.goto(base + `#zone-${z}/learn`); await pg.waitForSelector(".q-concept", {timeout:15000});
      await pg.waitForFunction(() => document.querySelectorAll(".q-dive").length === document.querySelectorAll(".q-concept").length, null, {timeout:8000}).catch(() => bad.push(z)); }
    check(`concepts with deep notes in ${zones.length} zones`, !bad.length && !pg.errs.length, bad.concat(pg.errs).join(", ")); await ctx.close(); }

  // Daily: SQL (wrong, then right) with hidden datasets
  { const {ctx, pg} = await page(); await forceDaily(pg, "sql-net"); await pg.waitForSelector(".q-dtab", {timeout:20000});
    await pg.fill("#dSql", "SELECT m.name, SUM(p.amount) - COALESCE(SUM(r.amount),0) FROM payments p JOIN merchants m ON m.id=p.merchant_id LEFT JOIN refunds r ON r.payment_id=p.id WHERE p.status='SUCCESS' GROUP BY m.id");
    await pg.click("#dSub"); await pg.waitForSelector(".q-derr"); const wrongCaught = !(await pg.$(".q-dres"));
    await pg.fill("#dSql", await pg.evaluate(() => DAILY.P["sql-net"].expect)); await pg.click("#dSub"); await pg.waitForSelector(".q-dres");
    check("daily SQL: wrong query rejected, reference accepted on hidden data", wrongCaught && await pg.isVisible(".q-dok") && !pg.errs.length, pg.errs.join(" | "));
    check("daily SQL: streak + goal recorded", await pg.evaluate(() => QUEST._.dpStreak() === 1 && QUEST.progress.dg.hit.solve === 1));
    check("daily SQL: no sideways scroll", await noScroll(pg)); await ctx.close(); }

  // Daily: one problem of every other type
  const solve = {
    design: async pg => pg.click(".q-dopt >> nth=0"),
    mcq: async pg => pg.click(".q-dopt >> nth=0"),
    output: async pg => pg.click(".q-dopt >> nth=0"),
    classify: async pg => { const n = await pg.locator(".q-dcrow").count(); for (let i = 0; i < n; i++) await pg.locator(".q-dcrow").nth(i).locator("button").first().click(); await pg.click("#dSub"); },
    debug: async pg => { const b = await pg.evaluate(() => DAILY.P[QUEST.daily.problemFor(QUEST._.dayKey())].bug); await pg.click(`.q-dline[data-i="${b}"]`); },
    estimate: async pg => { await pg.fill("#dNum", String(await pg.evaluate(() => DAILY.P[QUEST.daily.problemFor(QUEST._.dayKey())].answer))); await pg.click("#dSub"); },
    write: async pg => { await pg.fill("#dTxt", "This answer mentions several relevant ideas in enough words to pass the minimum length for the written check here."); await pg.click("#dSub"); },
    order: async pg => { const items = await pg.evaluate(() => DAILY.P[QUEST.daily.problemFor(QUEST._.dayKey())].items); for (const it of items) await pg.locator(".q-dpool button", {hasText:it}).first().click(); await pg.click("#dSub"); }
  };
  for (const [t, fn] of Object.entries(solve)){
    const {ctx, pg} = await page(); const id = await (async () => { await pg.goto(base + "#daily"); await pg.waitForSelector("#dCard"); return pg.evaluate(tt => DAILY.order.find(k => DAILY.P[k].t === tt), t); })();
    await forceDaily(pg, id); await fn(pg); await pg.waitForSelector(".q-dres", {timeout:8000}).catch(() => {});
    check(`daily ${t} (${id})`, !!(await pg.$(".q-dres")) && !pg.errs.length && await noScroll(pg), pg.errs.join(" | ")); await ctx.close();
  }

  // SQL Detective: hub, console query, and a whole case played to "Case closed"
  { const {ctx, pg} = await page(); await pg.goto(base + "#detective"); await pg.waitForSelector(".q-casecard");
    const cards = await pg.locator(".q-casecard").count();
    await pg.goto(base + "#detective/midnight-refunds"); await pg.waitForSelector("#mT .q-dtab", {timeout:20000});
    await pg.fill("#mSql", "SELECT COUNT(*) AS n FROM refunds"); await pg.click("#mRun"); await pg.waitForSelector("#mOut table");
    const steps = await pg.evaluate(() => MYSTERY.CASES[0].steps.map(s => s.opts.find(o => o[1] === 1)[0]));
    for (const t of steps){ await pg.waitForSelector("#mNow .q-dopt"); await pg.locator("#mNow .q-dopt", {hasText:t}).first().click(); await pg.waitForTimeout(1000); }
    await pg.waitForSelector(".q-closed", {timeout:8000}).catch(() => {});
    check(`SQL Detective: ${cards} cases listed, console runs, case 1 closes`, cards >= 8 && !!(await pg.$(".q-closed")) && await pg.evaluate(() => QUEST.progress.mys["midnight-refunds"].s === MYSTERY.CASES[0].steps.length) && !pg.errs.length, pg.errs.join(" | "));
    check("SQL Detective: no sideways scroll", await noScroll(pg)); await ctx.close(); }

  // Spark Lab: hub + one puzzle of each kind solved (wrong picks are allowed, they just cost stars)
  { const {ctx, pg} = await page(); await pg.goto(base + "#sparklab"); await pg.waitForSelector(".q-labcard"); const n = await pg.locator(".q-labcard").count(); let ok = true;
    for (const id of ["filter-null", "anti-join", "plan-smj"]){
      await pg.goto(base + "#sparklab/" + id); await pg.waitForSelector(".q-sopt");
      const k = await pg.locator(".q-sopt").count();
      for (let i = 0; i < k && !(await pg.$(".q-dres")); i++){ const b = pg.locator(".q-sopt").nth(i); if (await b.isEnabled()) await b.click(); }
      ok = ok && !!(await pg.$(".q-dres")) && await noScroll(pg);
    }
    check(`Spark Lab: ${n} puzzles listed, output/code/plan puzzles solvable`, n >= 40 && ok && await pg.evaluate(() => Object.keys(QUEST.progress.spk).length === 3) && !pg.errs.length, pg.errs.join(" | ")); await ctx.close(); }

  // Data flows play to the end
  { const {ctx, pg} = await page(1280); await pg.goto(base + "#spark-stages"); await pg.waitForSelector("#steps button");
    const n = await pg.locator("#steps button").count(); for (let i = 1; i < n; i++) await pg.click("#next");
    check("data flow plays every step", (await pg.innerText("#counter")).includes(String(n)) && !pg.errs.length, pg.errs.join(" | ")); await ctx.close(); }
} catch(e){ failures.push(String(e)); console.error(e); }

await browser.close(); server.close();
if (failures.length){ console.error(`\n${failures.length} smoke test(s) failed`); process.exit(1); }
console.log("\n✓ all smoke tests passed");

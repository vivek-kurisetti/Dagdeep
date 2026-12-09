// SQL Detective: story cases solved by querying a case database.
// Each case has its own seeded SQLite database and a chain of steps. In each step the player explores
// with SQL, then picks the answer from options. `sql` is the reference query (shown after the step) and
// `key` is the value it returns in its first cell; tests/validate.mjs checks that the correct option matches it.
(function(){
function rng(seed){ let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
const q = v => typeof v === "string" ? `'${v.replace(/'/g, "''")}'` : v === null ? "NULL" : v;
const T = (name, cols, rows) => `CREATE TABLE ${name} (${cols});\n` + rows.map(r => `INSERT INTO ${name} VALUES (${r.map(q).join(", ")});`).join("\n");
const pad = n => String(n).padStart(2, "0");
const ts = (d, h, m) => `2026-${d} ${pad(h)}:${pad(m)}:00`;
const pick = (r, a) => a[Math.floor(r() * a.length)];

/* ---------- 1. The Midnight Refunds ---------- */
function refundsDB(){
  const r = rng(7);
  const emps = [["E101","Aisha Khan","Support","day"],["E102","Ravi Teja","Support","day"],["E103","Farah Ali","Support","night"],["E104","Manoj Iyer","Support","day"],["E105","Lakshmi N","Support","day"],["E106","Sameer Joshi","Finance","day"],["E107","Kiran Mehta","Support","day"],["E108","Deepa Rao","Support","day"],["E109","Imran Shaikh","IT","day"],["E110","Nisha Gupta","Support","day"],["E111","Tarun Bose","Finance","day"],["E112","Rohit Desai","IT","day"]];
  const support = ["E101","E102","E104","E105","E107","E108","E110"];
  const cards = [], refunds = []; let id = 5001;
  const holders = ["Arun P","Bhavna S","Chetan R","Divya M","Esha T","Gopal K","Harini V","Jay D","Kavya L","Mohit B","Naina C","Om P","Pallavi J","Rahul S","Swati G","Uday N","Varun H","Yamini A"];
  holders.forEach((h, i) => cards.push([String(1100 + i * 377).slice(-4), h]));
  cards.push(["4417","Anita Desai"], ["9021","Anita Desai"], ["7310","Farah Ali"]);
  for (let day = 1; day <= 14; day++){
    const n = 14 + Math.floor(r() * 8);
    for (let k = 0; k < n; k++){
      const e = pick(r, support), c = pick(r, cards.slice(0, 18))[0];
      refunds.push([id++, e, "ORD" + (70000 + Math.floor(r() * 9999)), Math.round(200 + r() * 2300), c, ts(`11-${pad(day)}`, 9 + Math.floor(r() * 10), Math.floor(r() * 60))]);
    }
    // the night-shift agent does a few genuine late refunds
    if (day % 3 === 0) refunds.push([id++, "E103", "ORD" + (80000 + day), Math.round(300 + r() * 900), pick(r, cards.slice(0, 18))[0], ts(`11-${pad(day)}`, 1 + (day % 3), 10 + day)]);
  }
  // The fraud: refunds under Kiran's login, between 1 and 4 AM, to two cards.
  const fraud = [[2,4417,4800],[3,9021,4950],[5,4417,4990],[6,4417,4700],[8,9021,4980],[9,4417,4890],[10,4417,4999],[11,9021,4600],[12,4417,4950],[13,4417,4875]];
  const logins = [];
  fraud.forEach(([d, c, a], i) => {
    const h = 1 + (i % 3), m = 5 + i * 3;
    refunds.push([id++, "E107", "ORD" + (90000 + i * 37), a, String(c), ts(`11-${pad(d)}`, h, m)]);
    logins.push(["E107", "WS-31", ts(`11-${pad(d)}`, h, m - 4)]);
  });
  // normal logins: everyone at their own desk in the morning
  const ws = emps.map((e, i) => ["WS-" + pad(10 + i * 2), e[0]]);
  ws.push(["WS-31", "E112"]);
  for (let day = 1; day <= 14; day++) emps.forEach((e, i) => { if (e[0] !== "E103" && r() < 0.9) logins.push([e[0], "WS-" + pad(10 + i * 2), ts(`11-${pad(day)}`, 9, Math.floor(r() * 30))]); });
  for (let day = 1; day <= 14; day++) logins.push(["E103", "WS-14", ts(`11-${pad(day)}`, 0, 5)]);
  const contacts = [["E112","Anita Desai","spouse"],["E107","Sunil Mehta","father"],["E103","Zoya Ali","sister"],["E101","Asif Khan","brother"],["E109","Rukhsar S","spouse"],["E111","Mitali Bose","spouse"]];
  return [
    T("employees", "emp_id TEXT PRIMARY KEY, name TEXT, team TEXT, shift TEXT", emps),
    T("refunds", "refund_id INTEGER PRIMARY KEY, emp_id TEXT, order_id TEXT, amount INTEGER, card_last4 TEXT, created_at TEXT", refunds),
    T("cards", "card_last4 TEXT, holder_name TEXT", cards),
    T("login_audit", "emp_id TEXT, workstation TEXT, login_at TEXT", logins),
    T("workstations", "workstation TEXT, assigned_emp TEXT", ws),
    T("emergency_contacts", "emp_id TEXT, contact_name TEXT, relation TEXT", contacts)
  ].join("\n");
}

/* ---------- 2. The Vanishing Rows ---------- */
function pipelineDB(){
  const r = rng(11);
  const jobs = ["orders_to_redshift","payments_to_redshift","refunds_to_redshift","customers_snapshot"];
  const runs = []; let id = 1;
  const ver = {orders_to_redshift:"v2.3.1", payments_to_redshift:"v1.9.0", refunds_to_redshift:"v1.4.2", customers_snapshot:"v3.0.0"};
  for (let d = 1; d <= 30; d++){
    const date = `2026-10-${pad(d)}`;
    if (d === 18) ver.orders_to_redshift = "v2.4.0";
    if (d === 9) ver.payments_to_redshift = "v1.9.1";
    if (d === 22) ver.customers_snapshot = "v3.1.0";
    jobs.forEach(j => {
      const n = Math.round((j === "customers_snapshot" ? 50000 : j === "refunds_to_redshift" ? 9000 : 120000) * (0.85 + r() * 0.3));
      let out = n;
      if (j === "orders_to_redshift" && d >= 18) out = Math.round(n * (0.9 - r() * 0.04));
      const failed = j === "payments_to_redshift" && d === 14;
      if (j === "refunds_to_redshift" && d === 25) out = n - 3;   // a one-off: 3 malformed rows quarantined
      runs.push([id++, j, date, n, failed ? 0 : out, failed ? "FAILED" : "SUCCESS", ver[j]]);
      if (failed) runs.push([id++, j, date, n, n, "SUCCESS", ver[j]]);   // retried
    });
  }
  const deploys = [
    [1,"payments_to_redshift","v1.9.1","2026-10-08 18:40:00","Vikram","Bump connector library for TLS fix"],
    [2,"orders_to_redshift","v2.4.0","2026-10-17 21:15:00","Neha","Enrich orders with customer tier: switched LEFT JOIN customers to INNER JOIN"],
    [3,"customers_snapshot","v3.1.0","2026-10-21 17:05:00","Vikram","Add phone_verified column"],
    [4,"refunds_to_redshift","v1.4.2","2026-09-28 12:00:00","Sana","Quarantine rows with malformed amounts"],
    [5,"orders_to_redshift","v2.3.1","2026-09-20 16:30:00","Arjun","Raise COPY parallelism to 8"]];
  const cust = []; for (let i = 1; i <= 8; i++) cust.push([`2026-10-${pad(10 + i * 2)}`, Math.round(1400 + r() * 300), i >= 4 ? Math.round(150 + r() * 40) : 0]);
  return [
    T("job_runs", "run_id INTEGER PRIMARY KEY, job TEXT, run_date TEXT, rows_in INTEGER, rows_out INTEGER, status TEXT, version TEXT", runs),
    T("deploys", "deploy_id INTEGER PRIMARY KEY, job TEXT, version TEXT, deployed_at TEXT, author TEXT, note TEXT", deploys),
    T("new_customers_daily", "signup_date TEXT, signups INTEGER, signups_without_tier INTEGER", cust)
  ].join("\n");
}

/* ---------- 3. The Coupon Ring ---------- */
function couponDB(){
  const r = rng(23);
  const first = ["Aditya","Bhavya","Chirag","Disha","Eshan","Gauri","Hemant","Ira","Jatin","Kriti","Lalit","Mansi","Nikhil","Ojas","Prisha","Rhea","Siddh","Tanvi","Ujjwal","Vani","Yash","Zara","Akash","Bina","Charu","Dev","Ekta","Faiz","Gita","Harsh"];
  const users = [], devices = [], orders = []; let oid = 1;
  first.forEach((n, i) => {
    const uid = 100 + i, ref = i > 3 && r() < 0.3 ? 100 + Math.floor(r() * i) : null;
    users.push([uid, n, `2026-0${7 + (i % 3)}-${pad(1 + i)}`, ref]);
    devices.push([uid, "dev-" + (1000 + i * 7).toString(16)]);
    const k = 1 + Math.floor(r() * 5);
    for (let j = 0; j < k; j++) orders.push([oid++, uid, `2026-${pad(9 + (j % 2))}-${pad(1 + Math.floor(r() * 27))}`, Math.round(250 + r() * 1800), j === 0 && r() < 0.5 ? "WELCOME100" : null]);
  });
  // families sharing a tablet
  devices.push([105, "dev-shared-a"], [106, "dev-shared-a"], [111, "dev-shared-b"], [112, "dev-shared-b"], [113, "dev-shared-b"]);
  // the ring: 9 fresh accounts on one phone, all referred by Bala, one coupon order each
  users.push([142, "Bala", "2026-08-02", null]);
  devices.push([142, "dev-9b3e"]);
  for (let j = 0; j < 4; j++) orders.push([oid++, 142, `2026-09-${pad(3 + j * 6)}`, Math.round(400 + r() * 900), null]);
  const fake = ["Ravi K","Ravi K.","R Kumar","Kumar R","Ravikumar","R. Kumar","Ravi Kr","RK","Ravi_K"];
  fake.forEach((n, i) => {
    const uid = 200 + i; users.push([uid, n, `2026-10-${pad(2 + i)}`, i === 4 ? 117 : 142]);
    devices.push([uid, "dev-77f"]);
    orders.push([oid++, uid, `2026-10-${pad(2 + i)}`, 120 + i * 5, "WELCOME100"]);
  });
  return [
    T("users", "user_id INTEGER PRIMARY KEY, name TEXT, signup_date TEXT, referred_by INTEGER", users),
    T("devices", "user_id INTEGER, device_id TEXT", devices),
    T("orders", "order_id INTEGER PRIMARY KEY, user_id INTEGER, order_date TEXT, amount INTEGER, coupon TEXT", orders)
  ].join("\n");
}

/* ---------- 4. The Double-Counted Revenue ---------- */
function revenueDB(){
  const r = rng(31);
  const orders = [], pays = [], batches = []; let oid = 9001, pid = 1;
  for (let d = 1; d <= 10; d++){
    const day = `2026-11-${pad(d)}`, b = `B-11${pad(d)}`;
    batches.push([b, `${day} 23:50:00`, `payments_${day}.csv`]);
    const n = 8 + Math.floor(r() * 5);
    for (let k = 0; k < n; k++){
      const amt = Math.round(300 + r() * 4200), o = oid++;
      orders.push([o, day, amt]);
      if (r() < 0.2) pays.push(["P" + pid++, o, "failed", `${day} ${pad(10 + k)}:00:00`, b]);
      pays.push(["P" + pid++, o, "success", `${day} ${pad(10 + k)}:05:00`, b]);
    }
  }
  // 7 Nov's file was loaded a second time the next morning after a retry, under a new batch id.
  batches.push(["B-1107R", "2026-11-08 07:12:00", "payments_2026-11-07.csv"]);
  pays.filter(p => p[4] === "B-1107").forEach(p => pays.push([p[0], p[1], p[2], p[3], "B-1107R"]));
  return [
    T("orders", "order_id INTEGER PRIMARY KEY, order_date TEXT, amount INTEGER", orders),
    T("payments", "payment_id TEXT, order_id INTEGER, status TEXT, attempt_at TEXT, batch_id TEXT", pays),
    T("load_batches", "batch_id TEXT, loaded_at TEXT, source_file TEXT", batches)
  ].join("\n");
}

/* ---------- 5. The Ghost Merchant ---------- */
function merchantDB(){
  const r = rng(43);
  const names = ["Annapurna Foods","Bright Opticals","City Pharma","Deccan Textiles","Evergreen Nursery","Fresh Basket","Galaxy Mobiles","Hill View Bakery","Indus Hardware","Jasmine Florists","Kaveri Sweets","Lotus Electronics"];
  const staff = [["S01","Priya Nair"],["S02","Suresh Babu"],["S03","Hari Prasad"],["S04","Meena Rao"]];
  const merchants = [], kyc = [], settle = [], bank = []; let sid = 1;
  names.forEach((n, i) => {
    const mid = "M-0" + (900 + i * 3);
    merchants.push([mid, n, `2026-0${6 + (i % 4)}-${pad(3 + i)}`, staff[i % 4][0]]);
    if (i !== 7) kyc.push([mid, i === 10 ? "rejected" : "approved", `2026-0${6 + (i % 4)}-${pad(5 + i)}`]);
    const acct = "AC-" + (31000 + i * 113);
    if (i !== 10) for (let k = 0; k < 6; k++) settle.push([sid++, mid, Math.round(8000 + r() * 40000), `2026-10-${pad(1 + k * 5)}`, acct]);
  });
  // Hill View Bakery (i = 7) has no KYC row but is settled normally; a slip, not fraud. It is small.
  // The ghost: onboarded under Priya's login, no KYC row, money lands in Suresh's personal account.
  merchants.push(["M-0931", "Quick Mart Traders", "2026-09-28", "S01"]);
  [[ "2026-10-04", 182000],[ "2026-10-11", 196500],[ "2026-10-18", 174250],[ "2026-10-25", 199900],[ "2026-11-01", 188400]].forEach(([d, a]) => settle.push([sid++, "M-0931", a, d, "AC-55210"]));
  staff.forEach((s, i) => bank.push([s[0], "AC-" + (55000 + i * 37)]));
  bank[1][1] = "AC-55210";
  const access = [["S01","2026-09-28 22:41:00","onboard_merchant","10.0.4.77"],["S02","2026-09-28 22:38:00","login","10.0.4.77"],["S01","2026-09-28 09:12:00","login","10.0.2.15"],["S01","2026-09-28 18:02:00","logout","10.0.2.15"]];
  return [
    T("merchants", "merchant_id TEXT PRIMARY KEY, name TEXT, onboarded_at TEXT, onboarded_by TEXT", merchants),
    T("kyc", "merchant_id TEXT, status TEXT, verified_at TEXT", kyc),
    T("settlements", "settlement_id INTEGER PRIMARY KEY, merchant_id TEXT, amount INTEGER, settled_at TEXT, bank_account TEXT", settle),
    T("staff", "staff_id TEXT, name TEXT", staff),
    T("staff_bank_accounts", "staff_id TEXT, bank_account TEXT", bank),
    T("access_log", "staff_id TEXT, at TEXT, action TEXT, ip TEXT", access)
  ].join("\n");
}

/* ---------- 6. Impossible Travel ---------- */
function travelDB(){
  const r = rng(59);
  const emps = [["U1","Arjun"],["U2","Bhoomi"],["U3","Chaitanya"],["U4","Divya"],["U5","Eshwar"],["U6","Fatima"],["U7","Gautam"],["U8","Hema"]];
  const home = {U1:"Hyderabad",U2:"Bengaluru",U3:"Hyderabad",U4:"Pune",U5:"Hyderabad",U6:"Mumbai",U7:"Bengaluru",U8:"Hyderabad"};
  const logins = []; let id = 1;
  for (let d = 1; d <= 7; d++) emps.forEach(([u]) => {
    const ip = "49.205." + (u.charCodeAt(1) * 3) + "." + (10 + d);
    logins.push([id++, u, home[u], ip, "laptop-" + u.toLowerCase(), ts(`11-${pad(d)}`, 9, Math.floor(r() * 50))]);
    if (r() < 0.5) logins.push([id++, u, home[u], ip, "phone-" + u.toLowerCase(), ts(`11-${pad(d)}`, 13 + Math.floor(r() * 6), Math.floor(r() * 59))]);
  });
  // Divya genuinely flew Pune -> Delhi: 6 hours apart, fine.
  logins.push([id++, "U4", "Delhi", "103.21.9.4", "laptop-u4", ts("11-05", 20, 30)]);
  // The attack: one IP, three accounts, a city nobody works in.
  logins.push([id++, "U1", "Minsk", "185.220.101.7", "unknown-linux", ts("11-04", 3, 12)]);
  logins.push([id++, "U5", "Minsk", "185.220.101.7", "unknown-linux", ts("11-04", 3, 14)]);
  logins.push([id++, "U8", "Minsk", "185.220.101.7", "unknown-linux", ts("11-04", 3, 17)]);
  logins.push([id++, "U1", "Hyderabad", "49.205.147.4", "phone-u1", ts("11-04", 3, 58)]);
  return T("employees", "user_id TEXT, name TEXT", emps) + "\n" + T("logins", "login_id INTEGER PRIMARY KEY, user_id TEXT, city TEXT, ip TEXT, device TEXT, login_at TEXT", logins);
}

/* ---------- 7. The Runaway Warehouse Bill ---------- */
function costDB(){
  const r = rng(71);
  const users = [["finance_etl","Finance"],["analytics_bot","Analytics"],["ritu.a","Analytics"],["growth_dash","Growth"],["ops_alerts","Ops"]];
  const tables = ["events","orders","payments","users_dim"];
  const log = []; let id = 1;
  for (let d = 5; d <= 18; d++){
    users.forEach(([u]) => {
      const n = u === "analytics_bot" ? 12 : 3 + Math.floor(r() * 3);
      for (let k = 0; k < n; k++){
        const t = u === "analytics_bot" ? "events" : pick(r, tables);
        const full = u === "analytics_bot" && d >= 12;
        const gb = full ? 2400 + Math.round(r() * 200) : t === "events" ? 20 + Math.round(r() * 15) : 2 + Math.round(r() * 8);
        log.push([id++, u, t, ts(`11-${pad(d)}`, Math.floor(k * 24 / n), Math.floor(r() * 59)), gb, full ? 0 : t === "events" ? 1 : r() < 0.6 ? 1 : 0]);
      }
    });
  }
  const changes = [[1,"orders","2026-11-03 10:00:00","Added column coupon_code"],[2,"events","2026-11-12 02:30:00","Renamed partition column dt to event_date"],[3,"users_dim","2026-11-14 16:20:00","Backfilled city for 2025 signups"],[4,"payments","2026-11-09 11:45:00","Changed sort key to (merchant_id, paid_at)"]];
  return T("query_log", "query_id INTEGER PRIMARY KEY, user_name TEXT, table_name TEXT, started_at TEXT, gb_scanned INTEGER, used_partition_filter INTEGER", log) + "\n" +
    T("users", "user_name TEXT, team TEXT", users) + "\n" + T("table_changes", "change_id INTEGER, table_name TEXT, changed_at TEXT, change TEXT", changes);
}

/* ---------- 8. Who Ate the Inventory? ---------- */
function stockDB(){
  const r = rng(83);
  const skus = ["EARBUDS-X2","CHARGER-65W","CABLE-C2C","POWERBANK-10K","SMARTWATCH-S","CASE-P14"];
  const shifts = []; const sup = ["Rekha","Venkat","Joseph","Anil"];
  for (let d = 1; d <= 14; d++) ["M","N"].forEach((s, k) => shifts.push([`S${pad(d)}${s}`, sup[(d + k * 2) % 4], `2026-11-${pad(d)} ${s === "M" ? "08" : "20"}:00:00`]));
  const moves = []; let id = 1;
  skus.forEach(s => moves.push([id++, s, 500, "in", "S01M", "2026-11-01 08:30:00"]));
  for (let d = 1; d <= 14; d++) ["M","N"].forEach(sh => skus.forEach(s => {
    const out = 5 + Math.floor(r() * 18); moves.push([id++, s, -out, "out", `S${pad(d)}${sh}`, `2026-11-${pad(d)} ${sh === "M" ? 10 + Math.floor(r() * 8) : 21 + Math.floor(r() * 2)}:${pad(Math.floor(r() * 59))}:00`]);
    if (r() < 0.08) moves.push([id++, s, -1, "adjust", `S${pad(d)}${sh}`, `2026-11-${pad(d)} ${sh === "M" ? 17 : 23}:40:00`]);   // the odd damaged unit
  }));
  // Night-shift "damaged" write-offs on the most expensive item, always under one supervisor.
  [[3,"N",-6],[7,"N",-8],[11,"N",-7],[3,"M",-1]].forEach(([d, sh, n]) => moves.push([id++, "EARBUDS-X2", n, "adjust", `S${pad(d)}${sh}`, `2026-11-${pad(d)} ${sh === "M" ? 16 : 23}:55:00`]));
  // and a few that never got recorded at all
  const counts = skus.map(s => { const sys = moves.filter(m => m[1] === s).reduce((a, m) => a + m[2], 0); return [s, sys - (s === "EARBUDS-X2" ? 9 : s === "CABLE-C2C" ? 1 : 0), "2026-11-15 07:00:00"]; });
  const prices = [["EARBUDS-X2",4999],["CHARGER-65W",1899],["CABLE-C2C",399],["POWERBANK-10K",1499],["SMARTWATCH-S",6999],["CASE-P14",299]];
  return T("shifts", "shift_id TEXT, supervisor TEXT, start_at TEXT", shifts) + "\n" + T("stock_moves", "move_id INTEGER PRIMARY KEY, sku TEXT, qty INTEGER, kind TEXT, shift_id TEXT, moved_at TEXT", moves) + "\n" +
    T("cycle_count", "sku TEXT, counted_qty INTEGER, counted_at TEXT", counts) + "\n" + T("prices", "sku TEXT, unit_price INTEGER", prices);
}

const CASES = [
{id:"midnight-refunds", icon:"🌙", lvl:"E", title:"The Midnight Refunds", db:refundsDB,
 teaser:"Refunds are leaving the company at 2 AM. Nobody on the day shift should be awake.",
 story:"Finance noticed that the refunds total for the first two weeks of November is about **₹48,000 higher** than usual. Support refunds are supposed to happen during office hours, and only **Farah** works the night shift.\n\nYou have read access to the support database. Find out where the money went.",
 skills:["WHERE on time ranges","GROUP BY","JOINs across 3+ tables"],
 steps:[
  {q:"Who issued the most refunds between 00:00 and 05:59?", hint:"`strftime('%H', created_at)` gives the hour as text like '02'. Filter on it, then GROUP BY emp_id and join employees for the name.",
   sql:"SELECT e.name, COUNT(*) AS n FROM refunds r JOIN employees e USING(emp_id) WHERE strftime('%H', r.created_at) < '06' GROUP BY e.name ORDER BY n DESC LIMIT 1", key:"Kiran Mehta",
   opts:[["Kiran Mehta",1,"10 refunds at night, and Kiran is on the day shift."],["Farah Ali",0,"Farah has a few night refunds, but she is the night shift. That's her job."],["Rohit Desai",0,"Rohit is in IT and never issues refunds under his own ID."],["Aisha Khan",0,"Aisha only refunds during office hours."]],
   after:"Kiran is on the **day** shift, yet their ID issued 10 refunds between 1 and 4 AM, each close to ₹5,000. Suspicious."},
  {q:"How many different cards received Kiran's night-time refunds?", hint:"COUNT(DISTINCT card_last4) with the same night filter and emp_id = 'E107'.",
   sql:"SELECT COUNT(DISTINCT card_last4) FROM refunds WHERE emp_id = 'E107' AND strftime('%H', created_at) < '06'", key:"2",
   opts:[["2",1,"Cards ending 4417 and 9021."],["1",0,"Look again: there are two card endings."],["10",0,"That's the number of refunds, not cards."],["5",0,"Use COUNT(DISTINCT card_last4)."]],
   after:"Just two cards: **4417** and **9021**. Real customers would be spread over many cards."},
  {q:"Whose name is on those two cards?", hint:"Join refunds to cards on card_last4.",
   sql:"SELECT DISTINCT c.holder_name FROM refunds r JOIN cards c USING(card_last4) WHERE r.emp_id = 'E107' AND strftime('%H', r.created_at) < '06'", key:"Anita Desai",
   opts:[["Anita Desai",1,"Both cards belong to her."],["Kiran Mehta",0,"Neither card is in Kiran's name."],["Sunil Mehta",0,"Sunil is Kiran's father, but not the card holder."],["Farah Ali",0,"Farah's card is 7310."]],
   after:"Both cards belong to **Anita Desai**. She isn't an employee. So who is she?"},
  {q:"Anita Desai is the emergency contact of which employee?", hint:"Look in emergency_contacts and join employees.",
   sql:"SELECT e.name FROM emergency_contacts c JOIN employees e USING(emp_id) WHERE c.contact_name = 'Anita Desai'", key:"Rohit Desai",
   opts:[["Rohit Desai",1,"Anita is Rohit's spouse."],["Kiran Mehta",0,"Kiran's contact is Sunil Mehta."],["Imran Shaikh",0,"Imran's contact is Rukhsar."],["Tarun Bose",0,"Tarun's contact is Mitali Bose."]],
   after:"Anita is **Rohit Desai's spouse**. Rohit works in IT. But the refunds were made with Kiran's login…"},
  {q:"From which workstation did Kiran's account log in a few minutes before each night refund, and whose desk is it?", hint:"login_audit has the workstation for each login. Join workstations to see who it's assigned to.",
   sql:"SELECT l.workstation || ' (' || e.name || ')' FROM login_audit l JOIN workstations w USING(workstation) JOIN employees e ON e.emp_id = w.assigned_emp WHERE l.emp_id = 'E107' AND strftime('%H', l.login_at) < '06' GROUP BY 1 ORDER BY COUNT(*) DESC LIMIT 1", key:"WS-31 (Rohit Desai)",
   opts:[["WS-31 (Rohit Desai)",1,"Every night login came from Rohit's machine."],["WS-22 (Kiran Mehta)",0,"Kiran's own desk is only used in the morning."],["WS-14 (Farah Ali)",0,"That's where Farah logs in for the night shift."],["WS-28 (Nisha Gupta)",0,"Nisha's machine only has her own morning logins."]],
   after:"Kiran's account was used from **Rohit's workstation**. As an IT admin, Rohit could reset Kiran's password."},
  {q:"Case closed. Who is the most likely culprit?", final:true,
   opts:[["Rohit Desai: used Kiran's login from his own machine to refund money to his spouse's cards",1,"Motive (spouse's cards), means (IT access) and opportunity (his workstation at night)."],["Kiran Mehta: the refunds are under Kiran's ID",0,"The ID is Kiran's, but every night session came from Rohit's machine."],["Anita Desai: she received the money",0,"She received it, but she has no access to the support tool."],["Farah Ali: she's the only one awake at night",0,"Farah's night refunds are normal and go to many different cards."]]}
 ],
 lesson:"Real fraud investigations look just like this: filter on time, group to find outliers, then join outward (cards → people → relationships → devices). Each join adds one more piece of evidence."},

{id:"vanishing-rows", icon:"🫥", lvl:"E", title:"The Vanishing Rows", db:pipelineDB,
 teaser:"Redshift says there were fewer orders this month. Sales says there weren't.",
 story:"The October orders report in Redshift shows about **10% fewer orders** than the source database. Sales is furious, and the on-call engineer swears every job ran green.\n\nYou have the pipeline's run log, its deploy history and a sign-up table. Find where the rows went.",
 skills:["Comparing columns","MIN/MAX dates","Joining on version"],
 steps:[
  {q:"Which job has the most successful runs where rows_out < rows_in?", hint:"WHERE status = 'SUCCESS' AND rows_out < rows_in, then GROUP BY job.",
   sql:"SELECT job FROM job_runs WHERE status = 'SUCCESS' AND rows_out < rows_in GROUP BY job ORDER BY COUNT(*) DESC LIMIT 1", key:"orders_to_redshift",
   opts:[["orders_to_redshift",1,"13 runs lost rows."],["payments_to_redshift",0,"Its only problem was one failed run that was retried."],["refunds_to_redshift",0,"Only one run, with 3 quarantined rows. That's by design."],["customers_snapshot",0,"It never loses rows."]],
   after:"It's **orders_to_redshift**, and it loses rows quietly: every one of those runs is marked SUCCESS."},
  {q:"On which date did it start losing rows?", hint:"MIN(run_date) with the same filter for that job.",
   sql:"SELECT MIN(run_date) FROM job_runs WHERE job = 'orders_to_redshift' AND rows_out < rows_in", key:"2026-10-18",
   opts:[["2026-10-18",1,"Every run from the 18th onward loses rows."],["2026-10-01",0,"Early October runs are complete."],["2026-10-14",0,"That's when payments failed and was retried."],["2026-10-22",0,"That's a customers_snapshot change."]],
   after:"It started on **18 October**, and it's happened every day since."},
  {q:"Which version of the job was running from that day?", hint:"Select version for that job and date.",
   sql:"SELECT version FROM job_runs WHERE job = 'orders_to_redshift' AND run_date = '2026-10-18'", key:"v2.4.0",
   opts:[["v2.4.0",1,"The version changed overnight from v2.3.1."],["v2.3.1",0,"That's the version before the problem."],["v1.9.1",0,"That's a payments job version."],["v3.1.0",0,"That's customers_snapshot."]]},
  {q:"What did that deploy change?", hint:"Look up v2.4.0 for orders_to_redshift in deploys.",
   sql:"SELECT note FROM deploys WHERE job = 'orders_to_redshift' AND version = 'v2.4.0'", key:"Enrich orders with customer tier: switched LEFT JOIN customers to INNER JOIN",
   opts:[["Enrich orders with customer tier: switched LEFT JOIN customers to INNER JOIN",1,"An INNER JOIN drops every order whose customer has no matching row."],["Raise COPY parallelism to 8",0,"That was the older v2.3.1, and parallelism doesn't drop rows."],["Bump connector library for TLS fix",0,"That's the payments job."],["Add phone_verified column",0,"That's customers_snapshot, four days later."]]},
  {q:"Final question: why does the INNER JOIN lose about 10% of orders?", final:true, hint:"Look at new_customers_daily: signups_without_tier.",
   opts:[["New customers don't get a tier until the next day, so their orders have no match and the INNER JOIN drops them",1,"From mid-October around 10% of sign-ups have no tier yet. A LEFT JOIN with a default tier keeps those orders."],["Redshift silently drops rows when COPY runs in parallel",0,"COPY doesn't drop rows; it fails loudly on bad data."],["The job failed and was retried",0,"These runs were all marked SUCCESS."],["Duplicate orders were removed",0,"Deduplication wouldn't start on the exact day of a join change."]]}
 ],
 lesson:"Row counts in vs out, tracked per run, catch silent data loss that 'job succeeded' never will. Changing a LEFT JOIN to an INNER JOIN is one of the most common causes of missing data."},

{id:"coupon-ring", icon:"🎟️", lvl:"M", title:"The Coupon Ring", db:couponDB,
 teaser:"WELCOME100 is for new customers. Nine 'new customers' share one phone.",
 story:"Marketing's **WELCOME100** coupon gives ₹100 off a first order, and the referrer gets ₹50 when a referred friend orders. October redemptions doubled, but repeat orders didn't.\n\nYou have users, devices and orders. Is someone gaming the programme?",
 skills:["COUNT DISTINCT","HAVING","Self-joins"],
 steps:[
  {q:"Which device_id is linked to the most user accounts?", hint:"GROUP BY device_id, COUNT(DISTINCT user_id), sort descending.",
   sql:"SELECT device_id FROM devices GROUP BY device_id ORDER BY COUNT(DISTINCT user_id) DESC LIMIT 1", key:"dev-77f",
   opts:[["dev-77f",1,"9 accounts on one device."],["dev-shared-b",0,"3 accounts; a family sharing a tablet is normal."],["dev-shared-a",0,"Only 2 accounts."],["dev-9b3e",0,"Just one account."]],
   after:"**9 accounts** on a single phone. A family tablet might have two or three."},
  {q:"How many orders using WELCOME100 came from accounts on that device?", hint:"Join orders to devices on user_id.",
   sql:"SELECT COUNT(*) FROM orders o JOIN devices d USING(user_id) WHERE d.device_id = 'dev-77f' AND o.coupon = 'WELCOME100'", key:"9",
   opts:[["9",1,"Every account used the coupon once."],["1",0,"Count every account on the device, not just one."],["18",0,"Each account only ordered once."],["0",0,"Check the coupon column."]]},
  {q:"Who referred most of those accounts?", hint:"Self-join: users AS u JOIN users AS ref ON ref.user_id = u.referred_by.",
   sql:"SELECT ref.name FROM devices d JOIN users u USING(user_id) JOIN users ref ON ref.user_id = u.referred_by WHERE d.device_id = 'dev-77f' GROUP BY ref.name ORDER BY COUNT(*) DESC LIMIT 1", key:"Bala",
   opts:[["Bala",1,"8 of the 9 accounts were referred by Bala."],["Ravi K",0,"That's one of the fake accounts, not the referrer."],["Tanvi",0,"Tanvi referred only one of them."],["Nobody: they signed up on their own",0,"The referred_by column says otherwise."]],
   after:"**Bala** referred 8 of the 9. And their names (Ravi K, R Kumar, RK…) look like one person typing variations."},
  {q:"How much did the programme pay out because of this device: coupons (₹100 each) plus referral bonuses (₹50 per referred account that ordered)?", hint:"9 coupons, and count how many of the accounts have a referrer.",
   sql:"SELECT SUM(CASE WHEN o.coupon = 'WELCOME100' THEN 100 ELSE 0 END) + SUM(CASE WHEN u.referred_by IS NOT NULL THEN 50 ELSE 0 END) FROM orders o JOIN devices d USING(user_id) JOIN users u USING(user_id) WHERE d.device_id = 'dev-77f'", key:"1350",
   opts:[["₹1350",1,"9 × ₹100 + 9 × ₹50 (every account was referred by someone)."],["₹900",0,"That's only the coupons."],["₹1300",0,"Close, but every one of the 9 accounts has a referrer."],["₹450",0,"That's only the referral bonuses."]]},
  {q:"What's the best rule to stop this next time?", final:true,
   opts:[["Allow WELCOME100 once per device and payment method, and pay referral bonuses only after the friend's second order",1,"It blocks the multi-account trick without hurting real new customers."],["Remove the coupon entirely",0,"That works, but it also kills a programme that brings real customers."],["Block every device with more than one account",0,"That would block the families sharing a tablet."],["Ban anyone named Ravi",0,"Names are free to change. Devices and payment methods are harder."]]}
 ],
 lesson:"Fraud detection is mostly GROUP BY + HAVING on the thing that's hard to fake (device, card, address), then a self-join to follow the referral chain."},

{id:"double-revenue", icon:"💸", lvl:"M", title:"The Double-Counted Revenue", db:revenueDB,
 teaser:"The CEO is celebrating a record day. You're not so sure.",
 story:"The revenue dashboard shows **7 November** as the best day ever, far above any other day. The dashboard runs:\n\n~~~\nSELECT o.order_date, SUM(o.amount)\nFROM orders o JOIN payments p ON p.order_id = o.order_id\nWHERE p.status = 'success'\nGROUP BY o.order_date\n~~~\n\nBefore the CEO tweets about it, check the numbers.",
 skills:["Fan-out joins","Finding duplicates with HAVING","Idempotent loads"],
 steps:[
  {q:"On which date is the dashboard's number different from SUM(amount) in orders?", hint:"Compute both per date (two subqueries or CTEs) and compare.",
   sql:"WITH d AS (SELECT o.order_date, SUM(o.amount) s FROM orders o JOIN payments p ON p.order_id = o.order_id WHERE p.status = 'success' GROUP BY o.order_date), t AS (SELECT order_date, SUM(amount) s FROM orders GROUP BY order_date) SELECT d.order_date FROM d JOIN t USING(order_date) WHERE d.s <> t.s", key:"2026-11-07",
   opts:[["2026-11-07",1,"The only date where the two disagree, and the dashboard is exactly double."],["2026-11-08",0,"That's when the extra load ran, but it loaded 7 Nov's data."],["None: they all match",0,"Run the comparison. One date doesn't match."],["Every date",0,"Only one date is off."]],
   after:"The record day isn't real: the dashboard counts 7 November **exactly twice**."},
  {q:"How many payment_ids appear more than once in payments?", hint:"GROUP BY payment_id HAVING COUNT(*) > 1, then count those groups.",
   sql:"SELECT COUNT(*) FROM (SELECT payment_id FROM payments GROUP BY payment_id HAVING COUNT(*) > 1)", key:"14",
   opts:[["14",1,"Every payment row from 7 November (successes and failed attempts) is in the table twice."],["0",0,"Group by payment_id and check HAVING COUNT(*) > 1."],["28",0,"That's the number of duplicate rows, not distinct payment_ids."],["1",0,"There are more."]]},
  {q:"Which load batch brought in the second copies?", hint:"Look at the batch_id of the duplicated rows, and at load_batches.",
   sql:"SELECT p.batch_id FROM payments p JOIN load_batches b USING(batch_id) WHERE p.payment_id IN (SELECT payment_id FROM payments GROUP BY payment_id HAVING COUNT(*) > 1) GROUP BY p.batch_id ORDER BY MAX(b.loaded_at) DESC LIMIT 1", key:"B-1107R",
   opts:[["B-1107R",1,"Loaded on 8 November at 07:12 from the same file as B-1107."],["B-1107",0,"That's the original, correct load."],["B-1108",0,"That's 8 November's own file."],["B-1110",0,"That's the last normal batch."]],
   after:"**B-1107R** re-loaded `payments_2026-11-07.csv` after an Airflow retry, and the loader simply appended it again."},
  {q:"What's the right long-term fix?", final:true,
   opts:[["Make the load idempotent: MERGE/upsert on payment_id (or delete-then-insert by file), and alert when a source_file is loaded twice",1,"A rerun then gives the same result instead of duplicates."],["Add DISTINCT to the dashboard query",0,"That hides the symptom in one place while every other query is still wrong."],["Turn off Airflow retries",0,"Retries are good. The loads just need to be safe to retry."],["Delete the B-1107R rows and move on",0,"Fine for today. It will happen again with the next retry."]]}
 ],
 lesson:"A JOIN multiplies rows when the right side has more than one match. Duplicated loads make that worse. Every load should be safe to run twice (idempotent)."},

{id:"ghost-merchant", icon:"👻", lvl:"M", title:"The Ghost Merchant", db:merchantDB,
 teaser:"₹9.4 lakh settled to a shop nobody has ever visited.",
 story:"An auditor flagged that one merchant received **large weekly settlements** but nobody on the sales team has heard of it. Every merchant must pass KYC before getting paid.\n\nYou have merchants, KYC, settlements, staff and an access log.",
 skills:["LEFT JOIN … IS NULL","SUM","Joining on non-key columns"],
 steps:[
  {q:"Which merchant has the most settled money but no KYC record at all?", hint:"merchants LEFT JOIN kyc … WHERE kyc.merchant_id IS NULL, then join settlements and sum.",
   sql:"SELECT m.name FROM merchants m LEFT JOIN kyc k USING(merchant_id) JOIN settlements s USING(merchant_id) WHERE k.merchant_id IS NULL GROUP BY m.name ORDER BY SUM(s.amount) DESC LIMIT 1", key:"Quick Mart Traders",
   opts:[["Quick Mart Traders",1,"No KYC row, and nearly ₹9.4 lakh settled."],["Hill View Bakery",0,"Also missing KYC, but it's a small, long-standing shop. Probably a paperwork slip."],["Kaveri Sweets",0,"Kaveri's KYC was rejected, and it was never paid."],["Galaxy Mobiles",0,"Galaxy passed KYC."]]},
  {q:"How much has been settled to Quick Mart Traders in total?", hint:"SUM(amount) from settlements for merchant M-0931.",
   sql:"SELECT SUM(amount) FROM settlements WHERE merchant_id = 'M-0931'", key:"941050",
   opts:[["₹941050",1,"Five weekly settlements of around ₹1.8–2 lakh."],["₹199900",0,"That's the single largest settlement."],["₹182000",0,"That's just the first one."],["₹0",0,"It definitely got paid."]]},
  {q:"The settlements go to bank account AC-55210. Whose account is that?", hint:"staff_bank_accounts has staff payroll accounts.",
   sql:"SELECT s.name FROM staff_bank_accounts b JOIN staff s USING(staff_id) WHERE b.bank_account = 'AC-55210'", key:"Suresh Babu",
   opts:[["Suresh Babu",1,"It's his salary account."],["Priya Nair",0,"Priya onboarded the merchant, but this isn't her account."],["Nobody on staff",0,"Check staff_bank_accounts."],["Hari Prasad",0,"Hari's account is different."]]},
  {q:"The merchant was onboarded by Priya's ID (S01). From which IP was it onboarded, and who else used that IP just before?", hint:"Look at access_log around 2026-09-28 22:4x.",
   sql:"SELECT b.ip || ' · ' || s.name FROM access_log a JOIN access_log b ON b.ip = a.ip AND b.staff_id <> a.staff_id JOIN staff s ON s.staff_id = b.staff_id WHERE a.action = 'onboard_merchant'", key:"10.0.4.77 · Suresh Babu",
   opts:[["10.0.4.77 · Suresh Babu",1,"Suresh logged in from that IP 3 minutes before."],["10.0.2.15 · Priya Nair",0,"That's Priya's usual IP, and she logged out at 18:02."],["10.0.4.77 · Meena Rao",0,"Meena never used that IP."],["No one else",0,"Self-join access_log on ip."]]},
  {q:"Who should the auditor investigate?", final:true,
   opts:[["Suresh Babu: he used Priya's credentials after hours from his own machine to create a merchant that pays him",1,"Money trail, IP trail and timing all point to him."],["Priya Nair: her ID onboarded the merchant",0,"She had logged out hours earlier, from a different IP."],["Hill View Bakery",0,"A missing KYC row, but nothing else is odd."],["The KYC vendor",0,"No KYC check was ever started for this merchant."]]}
 ],
 lesson:"Anti-joins (LEFT JOIN … IS NULL) find what's missing: payments without KYC, orders without payment, users without consent. Auditors use them constantly."},

{id:"impossible-travel", icon:"✈️", lvl:"H", title:"Impossible Travel", db:travelDB,
 teaser:"Arjun logged in from Minsk at 3:12 AM and from Hyderabad 46 minutes later.",
 story:"Security got a vague alert: *someone's account may be compromised.* No names. You have a week of employee logins with city, IP and device.\n\nHumans can't fly 5,000 km in an hour. Use that.",
 skills:["Window functions (LAG)","Time differences","Pivoting from one clue to many"],
 steps:[
  {q:"Which employee has two consecutive logins from different cities less than 2 hours apart?", hint:"LAG(city) and LAG(login_at) OVER (PARTITION BY user_id ORDER BY login_at). In SQLite, (julianday(a) - julianday(b)) * 24 gives hours.",
   sql:"WITH x AS (SELECT user_id, city, login_at, LAG(city) OVER w AS pc, LAG(login_at) OVER w AS pt FROM logins WINDOW w AS (PARTITION BY user_id ORDER BY login_at)) SELECT e.name FROM x JOIN employees e USING(user_id) WHERE pc <> city AND (julianday(login_at) - julianday(pt)) * 24 < 2 GROUP BY e.name", key:"Arjun",
   opts:[["Arjun",1,"Minsk at 03:12, then Hyderabad (his phone) at 03:58. 46 minutes apart."],["Divya",0,"She went Pune → Delhi with about 6 hours in between. That's a normal flight."],["Eshwar",0,"Eshwar has a Minsk login too, but it's hours away from his other logins, so this check doesn't catch it."],["Nobody",0,"Use LAG to compare each login with the previous one."]],
   after:"**Arjun** was in Minsk and Hyderabad within the same hour. Someone has his password."},
  {q:"What IP address did the Minsk login use?", hint:"Filter logins on city = 'Minsk'.",
   sql:"SELECT ip FROM logins WHERE user_id = 'U1' AND city = 'Minsk'", key:"185.220.101.7",
   opts:[["185.220.101.7",1,"A known anonymising-proxy range."],["49.205.147.4",0,"That's Arjun's real home IP."],["103.21.9.4",0,"That's Divya's Delhi IP."],["127.0.0.1",0,"That's localhost."]]},
  {q:"How many different employees logged in from that same IP?", hint:"COUNT(DISTINCT user_id) WHERE ip = …",
   sql:"SELECT COUNT(DISTINCT user_id) FROM logins WHERE ip = '185.220.101.7'", key:"3",
   opts:[["3",1,"Arjun, Eshwar and Hema, within 5 minutes."],["1",0,"Pivot on the IP: it's not just Arjun."],["8",0,"Not everyone."],["2",0,"Count again."]],
   after:"One IP, **three accounts, five minutes**. That's credential stuffing, not one stolen laptop."},
  {q:"What should security do now?", final:true,
   opts:[["Reset passwords and revoke sessions for all three accounts, block the IP, and turn on MFA",1,"Fixes all the victims, not just the one that triggered the alert."],["Reset only Arjun's password",0,"Eshwar and Hema were hit too."],["Block all logins from outside India",0,"Attackers will just use another proxy, and travelling staff get locked out."],["Wait for more evidence",0,"Three compromised accounts is enough evidence."]]}
 ],
 lesson:"LAG/LEAD compare each row to the previous one in a partition: the core of sessionisation, impossible-travel checks and change detection. Then pivot on the shared attribute (the IP) to find every victim."},

{id:"warehouse-bill", icon:"🧾", lvl:"H", title:"The Runaway Warehouse Bill", db:costDB,
 teaser:"The data warehouse bill jumped 60× overnight. Nobody changed any queries.",
 story:"Finance forwarded the cloud bill: query costs went from steady to **about sixty times higher** in mid-November. Every team says *we didn't change anything.*\n\nYou have the query log (with GB scanned and whether a partition filter was used), users, and a table-change log.",
 skills:["Daily aggregates","Before/after comparisons","Correlating with change logs"],
 steps:[
  {q:"On which day did total GB scanned first jump above 10,000?", hint:"GROUP BY date(started_at), SUM(gb_scanned), then find the first day over 10,000.",
   sql:"SELECT date(started_at) d FROM query_log GROUP BY d HAVING SUM(gb_scanned) > 10000 ORDER BY d LIMIT 1", key:"2026-11-12",
   opts:[["2026-11-12",1,"From about 500 GB a day to over 29,000."],["2026-11-14",0,"The jump starts earlier."],["2026-11-09",0,"That day is normal."],["2026-11-05",0,"That's the first day in the log."]]},
  {q:"Which user accounts for the most GB scanned from that day on?", hint:"Filter started_at >= '2026-11-12', GROUP BY user_name.",
   sql:"SELECT user_name FROM query_log WHERE started_at >= '2026-11-12' GROUP BY user_name ORDER BY SUM(gb_scanned) DESC LIMIT 1", key:"analytics_bot",
   opts:[["analytics_bot",1,"Its 12 queries a day each scan ~2.4 TB now."],["ritu.a",0,"Ritu's queries are small."],["finance_etl",0,"Unchanged."],["growth_dash",0,"Unchanged."]]},
  {q:"Since that day, what fraction of analytics_bot's queries used a partition filter?", hint:"AVG(used_partition_filter) for that user from that date.",
   sql:"SELECT AVG(used_partition_filter) FROM query_log WHERE user_name = 'analytics_bot' AND started_at >= '2026-11-12'", key:"0",
   opts:[["0%",1,"None of them. Before the 12th, all of them did."],["100%",0,"That was before the 12th."],["50%",0,"Check again."],["It can't be measured",0,"It's in the used_partition_filter column."]],
   after:"The bot's SQL didn't change, but it **stopped pruning partitions** overnight."},
  {q:"What changed on the bot's table that day?", hint:"Which table does analytics_bot query? Look it up in table_changes.",
   sql:"SELECT change FROM table_changes WHERE table_name = (SELECT table_name FROM query_log WHERE user_name = 'analytics_bot' LIMIT 1) AND date(changed_at) = '2026-11-12'", key:"Renamed partition column dt to event_date",
   opts:[["Renamed partition column dt to event_date",1,"The bot still filters on dt, which is now just an ordinary column, so every query scans the whole table."],["Added column coupon_code",0,"That's the orders table, on 3 November."],["Changed sort key to (merchant_id, paid_at)",0,"That's the payments table."],["Backfilled city for 2025 signups",0,"That's users_dim, two days later."]]},
  {q:"What's the best fix?", final:true,
   opts:[["Point the bot's filter at event_date now, and add a cost guardrail (alert or block queries without a partition filter on big tables)",1,"Fixes today's bill and catches the next silent change."],["Rename the column back and never change schemas",0,"Schemas must be able to change. Guardrails and contracts are the fix."],["Buy more compute",0,"That pays for the waste; it doesn't stop it."],["Delete analytics_bot",0,"Its dashboards are needed. Its filter is what's wrong."]]}
 ],
 lesson:"Partition pruning is the biggest cost lever in a warehouse or lakehouse. A rename that turns a partition filter into a plain-column filter is a silent 10–100× cost bug."},

{id:"inventory", icon:"📦", lvl:"H", title:"Who Ate the Inventory?", db:stockDB,
 teaser:"The shelf says 9 earbuds are missing. The system says they never existed.",
 story:"A cycle count on 15 November found less stock than the system expects. Some loss is normal (damaged units), but the **most expensive SKU** looks off.\n\nYou have every stock movement (in, out, adjust), the shift roster and the count.",
 skills:["Expected vs actual","Filtering by kind","Joining to rosters"],
 steps:[
  {q:"Which SKU has the biggest loss in rupees between the system's stock (sum of moves) and the physical count?", hint:"Expected = SUM(qty) per SKU from stock_moves. Gap = expected − counted_qty. Multiply by unit_price.",
   sql:"WITH e AS (SELECT sku, SUM(qty) exp FROM stock_moves GROUP BY sku) SELECT e.sku FROM e JOIN cycle_count c USING(sku) JOIN prices p USING(sku) ORDER BY (e.exp - c.counted_qty) * p.unit_price DESC LIMIT 1", key:"EARBUDS-X2",
   opts:[["EARBUDS-X2",1,"9 units × ₹4,999 ≈ ₹45,000 gone without any record."],["CABLE-C2C",0,"Off by one cable, ₹399."],["SMARTWATCH-S",0,"Matches the count."],["CHARGER-65W",0,"Matches the count."]]},
  {q:"Besides the 9 unrecorded units, how many EARBUDS-X2 were written off as 'adjust' (damaged) in total?", hint:"SUM(-qty) for kind = 'adjust' and that SKU.",
   sql:"SELECT -SUM(qty) FROM stock_moves WHERE sku = 'EARBUDS-X2' AND kind = 'adjust'", key:"25",
   opts:[["25",1,"Far more than any other SKU's damage."],["9",0,"Those are the units with no record at all."],["7",0,"That's the number of adjustment rows, not units."],["0",0,"Look at kind = 'adjust'."]],
   after:"**25 damaged earbuds** in two weeks, when other SKUs lose 2–4. And most of them happened late at night."},
  {q:"Which supervisor was on shift for the most written-off EARBUDS-X2 units?", hint:"Join stock_moves to shifts on shift_id, filter adjust + SKU, group by supervisor.",
   sql:"SELECT s.supervisor FROM stock_moves m JOIN shifts s USING(shift_id) WHERE m.sku = 'EARBUDS-X2' AND m.kind = 'adjust' GROUP BY s.supervisor ORDER BY -SUM(m.qty) DESC LIMIT 1", key:"Venkat",
   opts:[["Venkat",1,"22 of the 25, all on his night shifts, always just before midnight."],["Anil",0,"Only one written-off unit on his shifts."],["Joseph",0,"Only one written-off unit on his shifts."],["Rekha",0,"Only one written-off unit on her shifts."]]},
  {q:"What should the warehouse change?", final:true,
   opts:[["Require a second person and a photo to approve 'damaged' write-offs of high-value items, and alert on adjust spikes per supervisor",1,"Makes the easy cover story hard, and spots the pattern early."],["Fire everyone on the night shift",0,"The data points at one supervisor's shifts, not every night shift."],["Stop counting stock",0,"Counting is how you found this."],["Raise the price of earbuds",0,"…no."]]}
 ],
 lesson:"Reconciliation (expected vs actual) is the backbone of finance and inventory data work. Break the gap down by kind, then by person and time."}
];
window.MYSTERY = {CASES};
})();

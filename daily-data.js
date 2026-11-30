// Daily interview prep: sample databases and a mixed pool of problems.
// Types: sql (write a query, checked against a reference query), design (pick an approach),
// debug (find the bad line), estimate (back-of-envelope number), write (explain in words),
// order (put steps in order), mcq (single answer). One problem per day, rotating through DAILY.order.
(function(){
// Small seeded PRNG so the sample data is identical for everyone, every day.
function rng(seed){ let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
const q = v => typeof v === "string" ? `'${v.replace(/'/g, "''")}'` : v === null ? "NULL" : v;
const ins = (t, rows) => rows.map(r => `INSERT INTO ${t} VALUES (${r.map(q).join(", ")});`).join("\n");

function payDB(seed = 42, edge = false){
  const r = rng(seed);
  const merchants = [[1,"Chai Point","Hyderabad","Food"],[2,"PageTurn Books","Bengaluru","Retail"],[3,"QuickFix","Hyderabad","Services"],[4,"UrbanKart","Mumbai","Retail"],[5,"FitZone","Pune","Health"],[6,"Spice Route","Hyderabad","Food"],[7,"ByteCloud","Bengaluru","Software"],[8,"Glow Salon","Mumbai","Services"]];
  const cities = ["Hyderabad","Bengaluru","Mumbai","Pune","Chennai"];
  const names = ["Aarav","Diya","Kabir","Meera","Rohan","Sana","Vikram","Isha","Arjun","Neha","Karthik","Pooja"];
  const customers = names.map((n, i) => [i + 1, n, cities[i % 5], `2026-10-${String(1 + i * 2).padStart(2, "0")}`]);
  const methods = ["UPI","UPI","UPI","CARD","CARD","NETBANKING"];
  const payments = []; let id = 1001;
  for (let d = 1; d <= 7; d++){
    const n = 6 + Math.floor(r() * 4);
    for (let k = 0; k < n; k++){
      let m = 1 + Math.floor(r() * 7);                 // merchants 1..7 get traffic
      const st = r() < 0.78 ? "SUCCESS" : r() < 0.7 ? "FAILED" : "PENDING";
      const amt = Math.round((100 + r() * (m === 7 ? 9000 : 2400)) / 10) * 10;
      const hh = String(8 + Math.floor(r() * 13)).padStart(2, "0"), mm = String(Math.floor(r() * 60)).padStart(2, "0");
      payments.push([id++, m, 1 + Math.floor(r() * 12), amt, st, methods[Math.floor(r() * methods.length)], `2026-11-0${d} ${hh}:${mm}:00`]);
    }
  }
  // Glow Salon (8) only ever has failed attempts.
  payments.push([id++, 8, 3, 1500, "FAILED", "CARD", "2026-11-03 18:20:00"], [id++, 8, 5, 900, "FAILED", "UPI", "2026-11-06 11:05:00"]);
  if (edge){
    // Hidden-test edge cases: a successful payment with no merchant (bad upstream data),
    // a failed guest checkout with no customer, a merchant with no payments at all.
    merchants.push([9, "New Shop", "Chennai", "Retail"]);
    payments.push([id++, null, 4, 700, "SUCCESS", "UPI", "2026-11-05 14:00:00"], [id++, 2, null, 450, "FAILED", "CARD", "2026-11-02 20:10:00"]);
    // a loyal customer who pays the same merchant repeatedly
    customers.push([13, "Ritu", "Hyderabad", "2026-10-30"]);
    payments.push([id++, 3, 13, 300, "SUCCESS", "UPI", "2026-11-02 09:00:00"], [id++, 3, 13, 320, "SUCCESS", "UPI", "2026-11-04 09:00:00"], [id++, 3, 13, 280, "SUCCESS", "CARD", "2026-11-06 09:00:00"]);
  }
  const succ = payments.filter(p => p[4] === "SUCCESS" && p[1] !== null);
  const refunds = [[1, succ[2][0], Math.round(succ[2][3] / 2), "2026-11-04 10:00:00"], [2, succ[5][0], succ[5][3], "2026-11-05 12:30:00"], [3, succ[9][0], 200, "2026-11-06 09:15:00"], [4, succ[9][0], 300, "2026-11-07 16:45:00"], [5, succ[14][0], 150, "2026-11-07 19:10:00"]];
  if (edge) refunds.push([6, succ[2][0], 100, "2026-11-06 08:00:00"], [7, succ[2][0], 50, "2026-11-07 08:00:00"]);
  return `CREATE TABLE merchants (id INTEGER PRIMARY KEY, name TEXT, city TEXT, category TEXT);
CREATE TABLE customers (id INTEGER PRIMARY KEY, name TEXT, city TEXT, signup_date TEXT);
CREATE TABLE payments (id INTEGER PRIMARY KEY, merchant_id INTEGER, customer_id INTEGER, amount INTEGER, status TEXT, method TEXT, created_at TEXT);
CREATE TABLE refunds (id INTEGER PRIMARY KEY, payment_id INTEGER, amount INTEGER, created_at TEXT);
${ins("merchants", merchants)}
${ins("customers", customers)}
${ins("payments", payments)}
${ins("refunds", refunds)}`;
}

function hrDB(edge = false){
  const e = [[1,"Anita","Engineering",null,320000,"2018-04-01"],[2,"Ravi","Engineering",1,210000,"2019-07-15"],[3,"Sunil","Engineering",1,240000,"2020-01-10"],[4,"Priya","Engineering",2,250000,"2021-03-22"],[5,"Manoj","Engineering",2,150000,"2023-06-01"],
    [6,"Deepa","Data",null,300000,"2017-09-12"],[7,"Farhan","Data",6,230000,"2020-11-02"],[8,"Lakshmi","Data",6,230000,"2021-05-19"],[9,"Tarun","Data",7,180000,"2022-08-08"],[10,"Zoya","Data",7,195000,"2024-02-14"],
    [11,"Harish","Sales",null,200000,"2016-02-01"],[12,"Bhavna","Sales",11,120000,"2022-10-10"],[13,"Naveen","Sales",11,135000,"2023-01-03"]];
  // Hidden-test edge cases: salary equal to the manager's, a tie at the top, a one-person department.
  if (edge) e.push([14,"Kiran","Engineering",2,210000,"2024-07-01"],[15,"Omar","Data",null,320000,"2019-03-03"],[16,"Rekha","Ops",null,170000,"2020-06-06"]);
  return `CREATE TABLE employees (id INTEGER PRIMARY KEY, name TEXT, dept TEXT, manager_id INTEGER, salary INTEGER, hired TEXT);
${ins("employees", e)}`;
}

function appDB(seed = 7, edge = false){
  const r = rng(seed);
  const users = []; for (let i = 1; i <= 14; i++) users.push([i, `2026-11-0${1 + (i % 5)}`, ["IN","IN","IN","US","SG"][i % 5], i % 4 === 0 ? "pro" : "free"]);
  const evs = []; let id = 1;
  const steps = ["view","view","add_to_cart","purchase"];
  users.forEach(([u, sd]) => {
    const days = 1 + Math.floor(r() * 4);
    for (let d = 0; d < days; d++){
      const day = 1 + (u % 5) + d * (1 + Math.floor(r() * 2));
      if (day > 9) break;
      const depth = 1 + Math.floor(r() * 4);
      for (let s = 0; s < depth; s++) evs.push([id++, u, steps[s], `2026-11-0${day} ${String(9 + s).padStart(2, "0")}:${String(Math.floor(r() * 60)).padStart(2, "0")}:00`]);
    }
  });
  // a few exact duplicates from a retrying SDK
  [3, 10, 17, 25].forEach(i => { const e = evs[i]; if (e) evs.push([id++, e[1], e[2], e[3]]); });
  // Hidden-test edge cases: a triple duplicate and a user who only ever purchased.
  if (edge){ const e = evs[5]; evs.push([id++, e[1], e[2], e[3]], [id++, e[1], e[2], e[3]]); users.push([15, "2026-11-03", "IN", "free"]); evs.push([id++, 15, "purchase", "2026-11-04 12:00:00"]); }
  return `CREATE TABLE users (id INTEGER PRIMARY KEY, signup_date TEXT, country TEXT, plan TEXT);
CREATE TABLE events (id INTEGER PRIMARY KEY, user_id INTEGER, event TEXT, ts TEXT);
${ins("users", users)}
${ins("events", evs)}`;
}

const DBS = {
  pay:{title:"Payments DB", sql:payDB(), hidden:[payDB(99, true), payDB(2026, true)], about:"A small payments company: merchants, customers, payments (status SUCCESS / FAILED / PENDING) and refunds. Amounts are in rupees."},
  hr:{title:"HR DB", sql:hrDB(), hidden:[hrDB(true)], about:"One employees table with a self-reference: manager_id points to another employee (NULL for department heads)."},
  app:{title:"App events DB", sql:appDB(), hidden:[appDB(11, true), appDB(23, true)], about:"Product analytics: users and their events (view → add_to_cart → purchase). Some events were sent twice by a retrying SDK."}
};

// ---- Problems ---------------------------------------------------------------
const P = {
// ===== SQL =====
"sql-top-gmv":{t:"sql", db:"pay", topic:"Aggregation · JOIN", title:"Top 3 merchants by GMV",
  prompt:"Return the **top 3 merchants by successful GMV** (sum of «amount» for «status = 'SUCCESS'»). Columns: merchant name, gmv. Highest first.",
  expect:"SELECT m.name, SUM(p.amount) AS gmv FROM payments p JOIN merchants m ON m.id = p.merchant_id WHERE p.status = 'SUCCESS' GROUP BY m.id, m.name ORDER BY gmv DESC LIMIT 3;", ordered:true,
  hint:"JOIN payments to merchants, filter SUCCESS, GROUP BY merchant, ORDER BY the sum descending, LIMIT 3.",
  explain:"Filter before aggregating so failed and pending attempts don't inflate GMV. Group by the merchant **id** (names aren't guaranteed unique), then sort and limit. In an interview, mention ties: «LIMIT 3» picks arbitrarily among equal totals; use «DENSE_RANK()» if ties should all be included."},
"sql-no-success":{t:"sql", db:"pay", topic:"Anti-join", title:"Merchants with zero successful payments",
  prompt:"List the names of merchants that have **no successful payment at all** (they may have failed attempts, or no payments).",
  expect:"SELECT m.name FROM merchants m WHERE NOT EXISTS (SELECT 1 FROM payments p WHERE p.merchant_id = m.id AND p.status = 'SUCCESS');", ordered:false,
  hint:"Use NOT EXISTS (or LEFT JOIN ... WHERE p.id IS NULL with the status condition inside the ON clause).",
  explain:"This is an **anti-join**. «NOT EXISTS» is the safest form. A LEFT JOIN works only if «status = 'SUCCESS'» sits in the ON clause; putting it in WHERE turns the LEFT JOIN back into an inner join. Avoid «NOT IN (subquery)» when the subquery can return NULL: then it returns no rows at all."},
"sql-method-rate":{t:"sql", db:"pay", topic:"Conditional aggregation", title:"Success rate by payment method",
  prompt:"For each payment «method», return the method, total attempts, and the **success rate in percent rounded to 1 decimal**.",
  expect:"SELECT method, COUNT(*) AS attempts, ROUND(100.0 * SUM(CASE WHEN status = 'SUCCESS' THEN 1 ELSE 0 END) / COUNT(*), 1) AS success_pct FROM payments GROUP BY method;", ordered:false,
  hint:"SUM(CASE WHEN status = 'SUCCESS' THEN 1 ELSE 0 END) counts successes. Multiply by 100.0 (not 100) to avoid integer division.",
  explain:"**Conditional aggregation** computes several metrics in one pass. The classic bug is integer division: «100 * successes / attempts» in many engines truncates. Using «100.0» forces decimals. Real dashboards also exclude PENDING from the denominator or show it separately, which is worth saying out loud."},
"sql-running":{t:"sql", db:"pay", topic:"Window functions", title:"Daily GMV with a running total",
  prompt:"For each day, return the date («YYYY-MM-DD»), that day's successful GMV, and the **running total** of GMV up to and including that day. Order by date.",
  expect:"SELECT date(created_at) AS day, SUM(amount) AS gmv, SUM(SUM(amount)) OVER (ORDER BY date(created_at)) AS running_gmv FROM payments WHERE status = 'SUCCESS' GROUP BY date(created_at) ORDER BY day;", ordered:true,
  hint:"Aggregate per day first, then apply SUM(...) OVER (ORDER BY day). In SQLite, date(created_at) extracts the day.",
  explain:"Window functions run **after** GROUP BY, so «SUM(SUM(amount)) OVER (ORDER BY day)» sums the daily totals cumulatively. You can also write a CTE with daily totals and a plain «SUM(gmv) OVER (ORDER BY day)» on top, which reads more clearly."},
"sql-first-pay":{t:"sql", db:"pay", topic:"ROW_NUMBER", title:"Each customer's first successful payment",
  prompt:"For every customer with at least one successful payment, return «customer_id», the payment «id» and «created_at» of their **first** successful payment.",
  expect:"SELECT customer_id, id, created_at FROM (SELECT customer_id, id, created_at, ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY created_at, id) AS rn FROM payments WHERE status = 'SUCCESS') WHERE rn = 1;", ordered:false,
  hint:"ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY created_at) and keep rn = 1.",
  explain:"The 'first/latest per group' pattern: «ROW_NUMBER()» partitioned by the group, ordered by time, then filter «rn = 1». Add a tiebreaker («id») so the result is deterministic. A «MIN(created_at)» + join-back also works but can return two rows when timestamps tie."},
"sql-net":{t:"sql", db:"pay", topic:"Join fan-out", title:"Net revenue after refunds",
  prompt:"For each merchant with successful payments, return the merchant name and **net revenue** = successful payment amounts minus refunded amounts. Some payments were refunded more than once.",
  expect:"WITH r AS (SELECT payment_id, SUM(amount) AS refunded FROM refunds GROUP BY payment_id) SELECT m.name, SUM(p.amount - COALESCE(r.refunded, 0)) AS net FROM payments p JOIN merchants m ON m.id = p.merchant_id LEFT JOIN r ON r.payment_id = p.id WHERE p.status = 'SUCCESS' GROUP BY m.id, m.name;", ordered:false,
  hint:"If you LEFT JOIN refunds directly, a payment with 2 refunds appears twice and its amount is counted twice. Aggregate refunds per payment first.",
  explain:"This is the **join fan-out** trap: joining a one-to-many table before aggregating duplicates the 'one' side. Pre-aggregate refunds per payment in a CTE, then join 1:1. Interviewers love this because the wrong query runs fine and looks plausible."},
"sql-beat-manager":{t:"sql", db:"hr", topic:"Self-join", title:"Employees who earn more than their manager",
  prompt:"Return the «name» of every employee whose salary is **higher than their manager's salary**.",
  expect:"SELECT e.name FROM employees e JOIN employees m ON m.id = e.manager_id WHERE e.salary > m.salary;", ordered:false,
  hint:"Join employees to itself: e (employee) and m (manager) ON m.id = e.manager_id.",
  explain:"A **self-join** treats the same table as two roles. Department heads have NULL manager_id, so the inner join drops them naturally, which is what we want here."},
"sql-top2-dept":{t:"sql", db:"hr", topic:"DENSE_RANK", title:"Top 2 salaries in each department",
  prompt:"For each department, return «dept», «name», «salary» for employees whose salary is among the **top 2 distinct salaries** in their department (ties included).",
  expect:"SELECT dept, name, salary FROM (SELECT dept, name, salary, DENSE_RANK() OVER (PARTITION BY dept ORDER BY salary DESC) AS rk FROM employees) WHERE rk <= 2;", ordered:false,
  hint:"DENSE_RANK() OVER (PARTITION BY dept ORDER BY salary DESC) and keep rank ≤ 2.",
  explain:"«ROW_NUMBER» would cut ties arbitrarily, «RANK» leaves gaps after ties (1, 1, 3), «DENSE_RANK» gives 1, 1, 2, which matches 'top 2 distinct salaries'. Knowing the difference between the three is a very common interview check."},
"sql-dupes":{t:"sql", db:"app", topic:"Data quality", title:"Find duplicate events",
  prompt:"A retrying SDK sent some events twice. Return «user_id», «event», «ts» and the number of copies for every (user_id, event, ts) that appears **more than once**.",
  expect:"SELECT user_id, event, ts, COUNT(*) AS copies FROM events GROUP BY user_id, event, ts HAVING COUNT(*) > 1;", ordered:false,
  hint:"GROUP BY the columns that define 'the same event' and use HAVING COUNT(*) > 1.",
  explain:"WHERE filters rows **before** grouping; HAVING filters groups **after**. In a pipeline you'd dedupe with «ROW_NUMBER() OVER (PARTITION BY user_id, event, ts ORDER BY id)» and keep rn = 1, or better, send an event id from the SDK so retries are idempotent."},
"sql-active3":{t:"sql", db:"app", topic:"COUNT DISTINCT", title:"Users active on 3+ different days",
  prompt:"Return the «user_id» of users who had events on **at least 3 distinct days**.",
  expect:"SELECT user_id FROM events GROUP BY user_id HAVING COUNT(DISTINCT date(ts)) >= 3;", ordered:false,
  hint:"COUNT(DISTINCT date(ts)) per user, filtered with HAVING.",
  explain:"Count distinct **days**, not events: one busy day with 10 events shouldn't qualify. «date(ts)» truncates the timestamp to a day in SQLite (use «DATE(ts)» / «CAST(ts AS DATE)» elsewhere)."},
"sql-funnel":{t:"sql", db:"app", topic:"Funnels", title:"Funnel: view → cart → purchase",
  prompt:"Return a funnel with one row per step: «event» and the number of **distinct users** who did it, for «view», «add_to_cart» and «purchase». Order the rows view, add_to_cart, purchase.",
  expect:"SELECT event, COUNT(DISTINCT user_id) AS users FROM events WHERE event IN ('view','add_to_cart','purchase') GROUP BY event ORDER BY CASE event WHEN 'view' THEN 1 WHEN 'add_to_cart' THEN 2 ELSE 3 END;", ordered:true,
  hint:"COUNT(DISTINCT user_id) per event, and ORDER BY a CASE expression to force the step order.",
  explain:"Distinct users per step gives the classic funnel. A stricter version requires steps in order per user (purchase after cart after view), done with per-user MIN(ts) per step and comparisons. Mention that follow-up in an interview."},

// ===== DESIGN =====
"d-live-gmv":{t:"design", topic:"Real-time analytics", title:"Live GMV for merchants",
  prompt:"Merchants want a dashboard of **GMV per minute** with data no older than **5 seconds**. Volume: ~3,000 payments/second at peak, 400 merchants refreshing at once. What do you build?",
  opts:[["Kafka → Flink (1-min windows, event time) → real-time OLAP store (StarRocks / Pinot / Druid) → dashboard",1,"Streaming pre-aggregation keeps freshness in seconds, and an OLAP store serves hundreds of concurrent dashboard queries in milliseconds."],
    ["Nightly Spark job into Redshift, dashboards query Redshift",0,"Fine for daily reports, but data would be up to 24 hours old. Fails the 5-second requirement."],
    ["Dashboards query the OLTP Postgres primary directly with GROUP BY",0,"400 concurrent aggregations on the payments primary would hurt checkout latency. Never put analytics load on the transactional primary."],
    ["Write raw events to S3 and run Athena on every refresh",0.5,"Works for ad-hoc analysis, but Athena latency (seconds to minutes) and per-scan cost make it a poor fit for many concurrent sub-second refreshes."]],
  takeaway:"Freshness + concurrency → **stream processing + a real-time OLAP store**. Use event time and watermarks so late events land in the right minute."},
"d-cdc-lake":{t:"design", topic:"CDC", title:"MySQL orders into the lake",
  prompt:"Analytics needs the **orders** table from MySQL (updates and deletes happen all day) in the lakehouse with **≤ 1 hour** freshness, without loading the production database.",
  opts:[["Debezium reads the binlog → Kafka → Spark/Flink MERGE into an Iceberg table (merge-on-read + scheduled compaction)",1,"Log-based CDC captures inserts, updates and deletes with almost no load on MySQL; MERGE keeps the lake table current."],
    ["Hourly SELECT * WHERE updated_at > last_run",0.5,"Simple, but misses hard deletes and any row where updated_at wasn't set, and adds query load every hour."],
    ["Full table dump every hour",0,"Huge load and cost for a big table, and you still can't see intermediate changes."],
    ["Have the application also write every change to Kafka (dual write)",0,"Dual writes drift: a Kafka failure after the DB commit (or vice versa) loses or invents events. Use CDC or an outbox."]],
  takeaway:"For change capture, read the **database's own log** (binlog/WAL). Make the sink idempotent: MERGE by key with a version/position check."},
"d-spark-join":{t:"design", topic:"Spark joins", title:"Joining 2 TB with 150 MB",
  prompt:"A Spark job joins a **2 TB** payments table with a **150 MB** merchants table on «merchant_id». It runs a sort-merge join and takes 40 minutes. Best first move?",
  opts:[["Broadcast the merchants table (hint or raise the threshold), so the 2 TB side never shuffles",1,"A 150 MB dimension fits comfortably in executor memory; broadcasting removes the shuffle and sort of 2 TB."],
    ["Salt the join key on both sides",0,"Salting fixes skew, but there's no sign of skew here, and it adds work to the small side."],
    ["Repartition both tables by merchant_id before joining",0,"That's exactly the shuffle that's slow. It doesn't remove it."],
    ["Add more executors",0.5,"It may help a bit, but you'd still shuffle 2 TB. Fix the plan before scaling hardware."]],
  takeaway:"Small dimension (up to a few hundred MB in memory) + big fact = **broadcast hash join**. Check the plan for «BroadcastHashJoin» and watch the in-memory size, not the Parquet size."},
"d-kafka-key":{t:"design", topic:"Kafka", title:"Pick a partition key",
  prompt:"Order events (CREATED → PAID → SHIPPED) go to Kafka. Consumers need events **for the same order in order**. One merchant generates **30%** of all traffic. Which key?",
  opts:[["order_id",1,"All events of one order land in one partition, in order, and orders are spread evenly, so the big merchant doesn't create a hot partition."],
    ["merchant_id",0,"Keeps per-merchant order but puts 30% of traffic in one partition: a hot spot that limits throughput."],
    ["No key (round-robin / sticky)",0,"Best spread, but events of one order can land in different partitions and arrive out of order."],
    ["customer_id",0.5,"Keeps a customer's orders together and spreads well, but ordering is guaranteed per customer rather than per order; usually more than you need."]],
  takeaway:"Key by the entity whose **ordering** matters, as long as it has high cardinality. Avoid keys that concentrate traffic."},
"d-rag-policy":{t:"design", topic:"RAG", title:"Policy assistant",
  prompt:"Build an assistant over **50,000 policy documents** that change **weekly**. Answers must **cite** the source. Users search with natural language and with exact circular numbers like «RBI/2026-27/41».",
  opts:[["RAG with hybrid retrieval (BM25 + vectors), a reranker, citations in the prompt, and incremental re-indexing when documents change",1,"Fresh, citable, and hybrid search handles both meaning and exact IDs. Re-indexing keeps it current without retraining."],
    ["Fine-tune a model on all documents every week",0,"Expensive, can't cite sources, and still stale between runs. Fine-tuning teaches behaviour, not changing facts."],
    ["Put all documents into a long-context prompt",0,"50,000 documents won't fit, and even if they did, cost and 'lost in the middle' make it unreliable."],
    ["Vector search only",0.5,"Good for meaning, but weak on exact identifiers like circular numbers. Add keyword search."]],
  takeaway:"Changing knowledge + citations → **RAG**. IDs and codes → add **keyword** search next to vectors, then rerank."},
"d-sessions":{t:"design", topic:"Storage choice", title:"Session store",
  prompt:"Store login sessions for **10 M users**: lookup by session id in **< 10 ms**, ~20k reads/s, sessions expire after **30 minutes** of inactivity.",
  opts:[["Redis or DynamoDB keyed by session id, with TTL for expiry",1,"Key-value access, millisecond latency at high read rates, and built-in TTL removes expired sessions automatically."],
    ["A Postgres table with a nightly DELETE of old rows",0.5,"Can work at this scale with an index, but expiry via big DELETEs causes bloat and vacuum work; a TTL store fits better."],
    ["Parquet files in S3",0,"Object storage latency and request costs are wrong for per-request lookups."],
    ["Redshift table",0,"A columnar warehouse is built for scans, not 20k single-row lookups per second."]],
  takeaway:"Match the store to the **access pattern**: point lookups + expiry → key-value store with TTL."},
"d-agent-refund":{t:"design", topic:"Agent safety", title:"An agent that can refund",
  prompt:"Your support agent can call «issue_refund(payment_id, amount)». It reads customer emails. How do you make it safe?",
  opts:[["Merchant/customer identity from the session (not the model), amount limits, human approval above a threshold, idempotency keys, and the email treated as untrusted data",1,"Limits what a hijacked or confused model can do, prevents double refunds, and keeps prompt injection from driving money movement."],
    ["A strong system prompt saying 'never refund unless it's legitimate'",0,"Prompts aren't a security boundary; injected text in an email can override them."],
    ["Let the model pass any payment_id and trust it",0,"A crafted email could make it refund someone else's payment (confused deputy)."],
    ["Log every refund and review weekly",0.5,"Good for audit, but it detects problems after money is gone. Add controls before the action."]],
  takeaway:"Assume the model can be tricked: **scope tools in code**, require **approval** for irreversible actions, and make writes **idempotent**."},

// ===== DEBUG =====
"b-left-where":{t:"debug", topic:"SQL", title:"The disappearing merchants",
  prompt:"This query should list **every** merchant with their refund total for November (0 if none). Merchants without refunds are missing. Which line causes it?",
  code:["SELECT m.name, COALESCE(SUM(r.amount), 0) AS refunded","FROM merchants m","LEFT JOIN payments p ON p.merchant_id = m.id","LEFT JOIN refunds r ON r.payment_id = p.id","WHERE r.created_at >= '2026-11-01'","GROUP BY m.name;"],
  bug:4, hint:"What happens to a filter on the right-hand table of a LEFT JOIN when there's no matching row?",
  explain:"For merchants with no refunds, «r.created_at» is NULL, and «NULL >= '2026-11-01'» isn't true, so WHERE removes them: the LEFT JOIN acts like an inner join. Move the condition into the join: «LEFT JOIN refunds r ON r.payment_id = p.id AND r.created_at >= '2026-11-01'»."},
"b-collect":{t:"debug", topic:"PySpark", title:"Driver out of memory",
  prompt:"This job dies with «java.lang.OutOfMemoryError» on the **driver** after reading a 300 GB table. Which line is the problem?",
  code:["df = spark.read.parquet(\"s3://lake/events/dt=2026-11-18/\")","clean = df.filter(\"event IS NOT NULL\").dropDuplicates([\"event_id\"])","rows = clean.collect()","for r in rows:","    write_to_api(r)"],
  bug:2, hint:"Which call brings the whole dataset into one process?",
  explain:"«collect()» pulls every row to the driver. With hundreds of GB that can't fit. Keep work distributed: «clean.foreachPartition(send_batch)» (with batching and rate limits) or write results to storage and let another service read them."},
"b-commit-early":{t:"debug", topic:"Kafka", title:"Lost messages after a crash",
  prompt:"After a pod crash, some payments never reached the database, even though the topic had them. Which line causes the loss?",
  code:["msgs = consumer.consume(500, timeout=1.0)","consumer.commit(asynchronous=False)","with db.transaction():","    for m in msgs:","        upsert_payment(m)"],
  bug:1, hint:"What does a committed offset promise?",
  explain:"Committing **before** processing means a crash in between skips those messages forever (at-most-once). Commit **after** the DB transaction succeeds (at-least-once) and keep «upsert_payment» idempotent so replays are harmless."},
"b-not-in":{t:"debug", topic:"SQL", title:"NOT IN returns nothing",
  prompt:"The query should return customers who never paid. It returns **zero rows**, even though such customers exist. Which line is responsible?",
  code:["SELECT c.name","FROM customers c","WHERE c.id NOT IN (","  SELECT p.customer_id FROM payments p",")"],
  bug:2, hint:"Some payments rows have customer_id = NULL (guest checkouts). How does NOT IN treat NULL?",
  explain:"«x NOT IN (1, 2, NULL)» is never true: comparing with NULL gives unknown, so every row is filtered out. Use «NOT EXISTS (SELECT 1 FROM payments p WHERE p.customer_id = c.id)», or filter NULLs in the subquery."},
"b-incremental":{t:"debug", topic:"Pipelines", title:"Refunds missing from the lake",
  prompt:"An hourly incremental load copies new orders to the lake. Order **status changes** (e.g. to REFUNDED) never show up. Which line is wrong?",
  code:["last = get_watermark('orders')","rows = mysql.query(\"\"\"","  SELECT * FROM orders","  WHERE created_at > %s","\"\"\", last)","lake.upsert('orders', rows, key='id')","set_watermark('orders', max(r['created_at'] for r in rows))"],
  bug:3, hint:"Which timestamp changes when an existing order is updated?",
  explain:"Filtering on «created_at» only finds new rows; updates to old orders are never re-read. Use «updated_at» (with a small overlap window for late commits), or better, log-based CDC that also captures deletes."},
"b-index-lock":{t:"debug", topic:"Postgres", title:"Checkout froze during a migration",
  prompt:"A migration ran during the day and checkout writes stalled for 6 minutes. Which line caused it?",
  code:["BEGIN;","ALTER TABLE payments ADD COLUMN risk_score int;","CREATE INDEX idx_pay_risk ON payments (risk_score);","COMMIT;"],
  bug:2, hint:"Which statement blocks writes for as long as it runs on a big table?",
  explain:"A plain «CREATE INDEX» takes a lock that blocks INSERT/UPDATE/DELETE until it finishes scanning the whole table. Use «CREATE INDEX CONCURRENTLY» (outside a transaction block) and set «lock_timeout» for DDL. Adding a nullable column without a volatile default is instant."},

// ===== ESTIMATE =====
"e-kafka-storage":{t:"estimate", topic:"Capacity", title:"Kafka storage",
  prompt:"A topic receives **20,000 msgs/s** at a steady rate, **1 KB** each. Retention **7 days**, replication factor **3**. Roughly how much disk across the cluster, in **TB**?",
  answer:36.3, unit:"TB", tol:0.15,
  explain:"20,000 × 1 KB = 20 MB/s. × 86,400 s = 1.73 TB/day. × 7 days ≈ 12.1 TB. × 3 replicas ≈ **36 TB** (before compression; with lz4/zstd it might be 3–5× less). Always say which assumptions you made."},
"e-shuffle":{t:"estimate", topic:"Spark", title:"Shuffle partitions",
  prompt:"A stage shows **600 GB** of shuffle write. You want about **200 MB** per shuffle partition. How many partitions should «spark.sql.shuffle.partitions» be?",
  answer:3000, unit:"partitions", tol:0.1,
  explain:"600 GB ÷ 200 MB = 600,000 MB ÷ 200 ≈ **3,000**. The default of 200 would make each task handle ~3 GB and spill heavily. With AQE on, set a high value and let it coalesce."},
"e-vacuum":{t:"estimate", topic:"Postgres", title:"When does autovacuum start?",
  prompt:"A table has **500 million** live rows and default settings («autovacuum_vacuum_threshold = 50», «autovacuum_vacuum_scale_factor = 0.2»). About how many **million** dead rows pile up before autovacuum starts?",
  answer:100, unit:"million rows", tol:0.05,
  explain:"50 + 0.2 × 500 M ≈ **100 million** dead rows. That's why big, frequently updated tables get per-table settings like «autovacuum_vacuum_scale_factor = 0.01»."},
"e-llm-cost":{t:"estimate", topic:"LLM cost", title:"Daily cost of a support bot",
  prompt:"**50,000** conversations/day. Each uses **3,000 input** and **400 output** tokens. Prices: **$3** per million input tokens, **$15** per million output tokens. Daily cost in **USD**?",
  answer:750, unit:"USD/day", tol:0.08,
  explain:"Input: 50k × 3,000 = 150 M tokens × $3/M = $450. Output: 50k × 400 = 20 M × $15/M = $300. Total ≈ **$750/day**. Prompt caching on the repeated system prompt could cut the input part a lot."},

// ===== WRITE =====
"w-skew":{t:"write", topic:"Spark", title:"Explain a slow stage",
  prompt:"In 3–5 sentences, as if to an interviewer: one task in a Spark stage runs 40 minutes while the other 199 finish in 30 seconds. What's going on, how do you confirm it, and how do you fix it?",
  keys:[["Names skew / a hot key", /skew|hot key|hot partition|one key|uneven/i],["Confirms in Spark UI (max vs median, shuffle read)", /spark ui|median|max|shuffle read|task metrics|summary/i],["AQE skew join", /aqe|adaptive|skew ?join/i],["Salting", /salt/i],["Broadcast or filter nulls / bad keys", /broadcast|null|filter/i]],
  model:"That's data skew: one join or group key has far more rows than the rest, so one task gets a huge partition. I'd confirm it in the Spark UI by comparing median and max task duration and shuffle read size, then check the top keys with a groupBy count (often NULL or one giant merchant). Fixes: enable AQE skew join, broadcast the other side if it's small, filter or separately handle NULL keys, or salt the hot key."},
"w-idempotent":{t:"write", topic:"Streaming", title:"Make a consumer idempotent",
  prompt:"Explain how you'd make a Kafka → Postgres pipeline produce correct results even when messages are delivered more than once.",
  keys:[["At-least-once / replays happen", /at.least.once|replay|duplicat|redeliver/i],["Upsert / unique key / ON CONFLICT", /upsert|on conflict|unique|merge|primary key/i],["Commit offsets after processing", /commit.*after|after.*commit/i],["Ordering / version check", /version|lsn|offset.*check|newer|timestamp|sequence/i],["Transactions or idempotency key", /transaction|idempoten|dedup/i]],
  model:"Kafka consumers are at-least-once, so replays will happen. I commit offsets only after the DB transaction succeeds, and make writes idempotent: upsert by a business key (INSERT ... ON CONFLICT) or keep a processed-message table with a unique constraint. To stop an old replayed event overwriting a newer one, I store a version (offset, LSN or updated_at) and only apply newer ones."},
"w-mvcc":{t:"write", topic:"Postgres", title:"MVCC in four sentences",
  prompt:"Explain Postgres MVCC in 3–4 sentences: how can a long SELECT keep running while other sessions UPDATE the same rows?",
  keys:[["Updates create new row versions", /version|new row|copy|tuple/i],["Snapshot decides visibility", /snapshot|visib/i],["xmin / xmax", /xmin|xmax|transaction id|xid/i],["Readers and writers don't block", /block/i],["Vacuum removes dead versions", /vacuum|dead|bloat/i]],
  model:"An UPDATE doesn't overwrite a row; it writes a new version and marks the old one with the updating transaction's id (xmax), while the new version gets xmin. Each query reads with a snapshot of which transactions were committed when it started, so it keeps seeing the versions that were visible then. That's why readers don't block writers and vice versa. Old versions become dead tuples that VACUUM later removes."},
"w-rag-debug":{t:"write", topic:"RAG", title:"Debug a RAG bot",
  prompt:"Your RAG assistant gives wrong answers about 25% of the time. Describe how you'd find the cause and fix it.",
  keys:[["Separate retrieval vs generation", /retriev.*generat|generat.*retriev|separately/i],["Eval set / recall@k", /eval|golden|recall|precision|metric/i],["Chunking / parsing", /chunk|pars|extract/i],["Hybrid search / rerank", /hybrid|bm25|keyword|rerank/i],["Faithfulness / grounding / traces", /faithful|ground|trace|cite|citation/i]],
  model:"First I'd build a labelled eval set of real questions and split failures into retrieval (the right chunk never reached the prompt, measured with recall@k) and generation (it was there but the model ignored it, measured with faithfulness). Traces show what the model actually saw. Retrieval fixes: better parsing and chunking, hybrid keyword + vector search, a reranker. Generation fixes: fewer, better chunks, quote-then-answer prompts and citations. Re-run the eval after every change."},

// ===== ORDER =====
"o-pg-commit":{t:"order", topic:"Postgres", title:"What happens on COMMIT",
  prompt:"Put these steps of an UPDATE + COMMIT in Postgres in the right order.",
  items:["Backend gets a transaction ID","New row version written in shared buffers","WAL record added to WAL buffers","WAL flushed to disk (fsync)","Transaction marked committed in pg_xact","Checkpointer writes the dirty page to the table file"],
  explain:"Durability comes from the WAL flush at commit; the data page reaches the table file later at a checkpoint. If the server crashes in between, recovery replays WAL."},
"o-spark-job":{t:"order", topic:"Spark", title:"Life of a Spark job",
  prompt:"Order the steps from calling an action to getting results.",
  items:["An action (write / count) creates a job","Catalyst builds the physical plan","DAGScheduler cuts stages at shuffles","Map tasks run and write shuffle files","Reduce tasks fetch shuffle blocks","Results are written and the job commits"],
  explain:"Transformations only build a plan; the action triggers planning, stage splitting at each Exchange, then map and reduce stages."},
"o-rag":{t:"order", topic:"RAG", title:"A RAG request",
  prompt:"Order the steps of answering one question with RAG.",
  items:["Embed the question","Retrieve candidates (vector + keyword)","Rerank and keep the top few","Build the prompt with chunks and citation rules","Generate the answer","Validate citations / format before showing"],
  explain:"Retrieve wide and cheap, rerank narrow and accurate, then generate with only the best context."},

// ===== MCQ =====
"m-iceberg":{t:"mcq", topic:"Iceberg", title:"What makes an Iceberg commit atomic?",
  prompt:"Two Spark jobs write to the same Iceberg table at once. What makes each commit all-or-nothing?",
  opts:[["The catalog swaps the pointer to a new metadata.json only if it still points to the version the writer started from",1],["Iceberg renames the data folder at the end",0],["S3 locks the bucket during the write",0],["Readers wait until writers finish",0]],
  explain:"Data files are written first and are invisible; the commit is a compare-and-swap of the table's metadata pointer in the catalog. The loser refreshes, re-applies its metadata and retries."},
"m-distkey":{t:"mcq", topic:"Redshift", title:"Choosing a DISTKEY",
  prompt:"«orders» (2 B rows) and «order_items» (8 B rows) are almost always joined on «order_id». What distribution should they use?",
  opts:[["DISTKEY(order_id) on both, so the join is collocated",1],["DISTSTYLE ALL on both",0],["DISTKEY(status) on both",0],["EVEN on both",0]],
  explain:"Same high-cardinality DISTKEY on both big tables puts matching rows on the same slice: the plan shows DS_DIST_NONE. ALL is for small tables; status is low-cardinality and skewed; EVEN forces redistribution at query time."}
};

// ---- Added problems (Dec 2026) ----
Object.assign(P, {
// ===== SQL =====
"sql-city-gmv":{t:"sql", db:"pay", lvl:"E", topic:"GROUP BY", title:"GMV by merchant city",
  prompt:"Return each merchant **city** and its total successful GMV, highest first.",
  expect:"SELECT m.city, SUM(p.amount) AS gmv FROM payments p JOIN merchants m ON m.id = p.merchant_id WHERE p.status = 'SUCCESS' GROUP BY m.city ORDER BY gmv DESC;", ordered:true,
  wrong:["SELECT m.city, SUM(p.amount) AS gmv FROM payments p JOIN merchants m ON m.id = p.merchant_id GROUP BY m.city ORDER BY gmv DESC;"],
  hint:"Join to merchants for the city, filter SUCCESS, group by city.",
  explain:"Group by the attribute you report on (city), not the merchant. Forgetting the status filter is the most common slip: failed attempts would count as revenue."},
"sql-avg-ticket":{t:"sql", db:"pay", lvl:"E", topic:"AVG", title:"Average ticket size by method",
  prompt:"For each payment «method», return the **average successful payment amount**, rounded to 2 decimals.",
  expect:"SELECT method, ROUND(AVG(amount), 2) AS avg_amount FROM payments WHERE status = 'SUCCESS' GROUP BY method;", ordered:false,
  wrong:["SELECT method, ROUND(AVG(amount), 2) FROM payments GROUP BY method;"],
  hint:"AVG over successful rows only, then ROUND(..., 2).",
  explain:"«AVG» ignores NULLs but not failed rows: filter them in WHERE. Average ticket size is a standard payments KPI, often reported next to median because a few large payments skew the mean."},
"sql-multi-merchant":{t:"sql", db:"pay", lvl:"M", topic:"COUNT DISTINCT", title:"Customers who paid 2+ merchants",
  prompt:"Return the «customer_id» of customers with successful payments at **two or more different merchants**.",
  expect:"SELECT customer_id FROM payments WHERE status = 'SUCCESS' AND customer_id IS NOT NULL AND merchant_id IS NOT NULL GROUP BY customer_id HAVING COUNT(DISTINCT merchant_id) >= 2;", ordered:false,
  wrong:["SELECT customer_id FROM payments WHERE status = 'SUCCESS' GROUP BY customer_id HAVING COUNT(*) >= 2;"],
  edge:"COUNT(*) counts payments, not merchants. Also ignore rows with no merchant.",
  hint:"COUNT(DISTINCT merchant_id) per customer, with HAVING.",
  explain:"«COUNT(*) >= 2» would include someone who paid the same merchant twice. «COUNT(DISTINCT merchant_id)» answers the actual question. Note that COUNT(DISTINCT col) skips NULLs automatically."},
"sql-refund-pct":{t:"sql", db:"pay", lvl:"H", topic:"CTEs", title:"Refund rate per merchant",
  prompt:"For each merchant with successful payments, return the merchant name and **refunded amount as a percent of its successful GMV**, rounded to 1 decimal. Merchants with no refunds show 0.",
  expect:"WITH g AS (SELECT merchant_id, SUM(amount) AS gmv FROM payments WHERE status = 'SUCCESS' AND merchant_id IS NOT NULL GROUP BY merchant_id), r AS (SELECT p.merchant_id, SUM(r.amount) AS refunded FROM refunds r JOIN payments p ON p.id = r.payment_id GROUP BY p.merchant_id) SELECT m.name, ROUND(100.0 * COALESCE(r.refunded, 0) / g.gmv, 1) AS refund_pct FROM g JOIN merchants m ON m.id = g.merchant_id LEFT JOIN r ON r.merchant_id = g.merchant_id;", ordered:false,
  wrong:["SELECT m.name, ROUND(100.0 * SUM(r.amount) / SUM(p.amount), 1) FROM payments p JOIN merchants m ON m.id = p.merchant_id LEFT JOIN refunds r ON r.payment_id = p.id WHERE p.status = 'SUCCESS' GROUP BY m.id;"],
  edge:"Joining refunds before summing GMV double-counts payments that were refunded twice, and merchants without refunds become NULL instead of 0.",
  hint:"Compute GMV per merchant and refunds per merchant in two separate CTEs, then join them.",
  explain:"Two different grains (payments and refunds) means two aggregates computed **separately**, then joined on the merchant. COALESCE turns 'no refunds' into 0. This is the same fan-out trap as the net-revenue problem, one level harder."},
"sql-dod":{t:"sql", db:"pay", lvl:"M", topic:"LAG", title:"Day-over-day GMV change",
  prompt:"For each day, return the day («YYYY-MM-DD»), successful GMV, the **previous day's GMV** (NULL for the first day) and the change (GMV minus previous). Order by day.",
  expect:"WITH d AS (SELECT date(created_at) AS day, SUM(amount) AS gmv FROM payments WHERE status = 'SUCCESS' GROUP BY date(created_at)) SELECT day, gmv, LAG(gmv) OVER (ORDER BY day) AS prev_gmv, gmv - LAG(gmv) OVER (ORDER BY day) AS change FROM d ORDER BY day;", ordered:true,
  wrong:["SELECT date(created_at) d, SUM(amount), LAG(SUM(amount)) OVER (ORDER BY date(created_at)), 0 FROM payments GROUP BY d ORDER BY d;"],
  hint:"Daily totals in a CTE, then LAG(gmv) OVER (ORDER BY day).",
  explain:"«LAG» reads a value from the previous row in the window order. It returns NULL for the first row, and «gmv − NULL» is NULL too, which is the honest answer. If a day has no sales at all, LAG compares with the last day that had sales, so real reports join to a calendar table first."},
"sql-share":{t:"sql", db:"pay", lvl:"M", topic:"Window over aggregate", title:"Each merchant's share of GMV",
  prompt:"Return each merchant's name and its **share of total successful GMV** in percent, rounded to 1 decimal (only merchants with successful payments).",
  expect:"SELECT m.name, ROUND(100.0 * SUM(p.amount) / SUM(SUM(p.amount)) OVER (), 1) AS share_pct FROM payments p JOIN merchants m ON m.id = p.merchant_id WHERE p.status = 'SUCCESS' GROUP BY m.id, m.name;", ordered:false,
  hint:"SUM(SUM(amount)) OVER () gives the grand total next to every group.",
  explain:"An empty «OVER ()» window spans the whole result, so «SUM(SUM(x)) OVER ()» is the grand total of the grouped sums. The alternative is a scalar subquery for the total; both work, the window version reads the data once."},
"sql-best-day":{t:"sql", db:"pay", lvl:"H", topic:"Ranking", title:"Each merchant's best day",
  prompt:"For each merchant with successful payments, return the merchant name, the **day with its highest successful GMV**, and that GMV. If two days tie, pick the earlier day.",
  expect:"WITH d AS (SELECT merchant_id, date(created_at) AS day, SUM(amount) AS gmv FROM payments WHERE status = 'SUCCESS' AND merchant_id IS NOT NULL GROUP BY merchant_id, date(created_at)), r AS (SELECT *, ROW_NUMBER() OVER (PARTITION BY merchant_id ORDER BY gmv DESC, day) AS rn FROM d) SELECT m.name, r.day, r.gmv FROM r JOIN merchants m ON m.id = r.merchant_id WHERE rn = 1;", ordered:false,
  wrong:["SELECT m.name, date(p.created_at), MAX(p.amount) FROM payments p JOIN merchants m ON m.id = p.merchant_id WHERE status = 'SUCCESS' GROUP BY m.id;"],
  edge:"Find the best DAY by daily total, not the largest single payment.",
  hint:"Aggregate per merchant per day first, then ROW_NUMBER() per merchant ordered by gmv DESC, day.",
  explain:"Two steps: aggregate to the merchant-day grain, then rank inside each merchant. «MAX(amount)» finds the biggest single payment, a different question. The secondary sort key («day») makes ties deterministic."},
"sql-stale-pending":{t:"sql", db:"pay", lvl:"E", topic:"Filtering", title:"Stuck pending payments",
  prompt:"Ops wants payments still **PENDING** that were created **before 2026-11-05**. Return the payment «id», merchant «name» and «created_at», oldest first.",
  expect:"SELECT p.id, m.name, p.created_at FROM payments p JOIN merchants m ON m.id = p.merchant_id WHERE p.status = 'PENDING' AND p.created_at < '2026-11-05' ORDER BY p.created_at;", ordered:true,
  hint:"Text timestamps in ISO format compare correctly as strings: created_at < '2026-11-05'.",
  explain:"ISO-8601 strings sort chronologically, so plain comparison works. In a real system this query drives a reconciliation job: pending payments older than the bank's SLA get re-queried or auto-failed."},
"sql-no-refund-cust":{t:"sql", db:"pay", lvl:"M", topic:"Anti-join", title:"Customers never refunded",
  prompt:"Return the «name» of customers who have at least one successful payment and **none of whose payments were ever refunded**.",
  expect:"SELECT c.name FROM customers c WHERE EXISTS (SELECT 1 FROM payments p WHERE p.customer_id = c.id AND p.status = 'SUCCESS') AND NOT EXISTS (SELECT 1 FROM payments p JOIN refunds r ON r.payment_id = p.id WHERE p.customer_id = c.id);", ordered:false,
  hint:"EXISTS for 'has a successful payment', NOT EXISTS for 'any refunded payment'.",
  explain:"EXISTS / NOT EXISTS express 'has / has none' directly and are immune to the duplicate rows a JOIN would create. They also behave correctly with NULLs, unlike NOT IN."},
"sql-2nd-salary":{t:"sql", db:"hr", lvl:"E", topic:"DISTINCT ranking", title:"Second highest salary",
  prompt:"Return the **second highest distinct salary** in the company as a single value.",
  expect:"SELECT MAX(salary) AS second_highest FROM employees WHERE salary < (SELECT MAX(salary) FROM employees);", ordered:false,
  wrong:["SELECT salary FROM employees ORDER BY salary DESC LIMIT 1 OFFSET 1;"],
  edge:"If two people share the top salary, the 'second row' is still the top salary. Use distinct salaries.",
  hint:"MAX of salaries below the overall MAX, or DENSE_RANK() = 2.",
  explain:"«ORDER BY … LIMIT 1 OFFSET 1» breaks when the top salary is shared: it returns the top salary again. «MAX(salary) WHERE salary < MAX» or «DENSE_RANK() = 2» works on distinct values. A classic, mostly to see if you think about ties."},
"sql-dept-stats":{t:"sql", db:"hr", lvl:"E", topic:"GROUP BY", title:"Headcount and average salary",
  prompt:"For each department return «dept», headcount and average salary rounded to the nearest rupee, **highest average first**.",
  expect:"SELECT dept, COUNT(*) AS headcount, ROUND(AVG(salary)) AS avg_salary FROM employees GROUP BY dept ORDER BY avg_salary DESC;", ordered:true,
  hint:"COUNT(*), ROUND(AVG(salary)) grouped by dept, then ORDER BY the average DESC.",
  explain:"You can ORDER BY an alias of an aggregate. ROUND with no digits rounds to an integer (it returns a REAL in SQLite, which the checker treats as a number)."},
"sql-above-avg":{t:"sql", db:"hr", lvl:"M", topic:"Correlated subquery", title:"Above their department's average",
  prompt:"Return «name», «dept», «salary» of employees who earn **more than the average salary of their own department**.",
  expect:"SELECT name, dept, salary FROM (SELECT name, dept, salary, AVG(salary) OVER (PARTITION BY dept) AS dept_avg FROM employees) WHERE salary > dept_avg;", ordered:false,
  wrong:["SELECT name, dept, salary FROM employees WHERE salary > (SELECT AVG(salary) FROM employees);"],
  edge:"Compare with the employee's own department average, not the company average.",
  hint:"AVG(salary) OVER (PARTITION BY dept), or a correlated subquery on the same dept.",
  explain:"A window «AVG … OVER (PARTITION BY dept)» puts each department's average on every row, so the filter is a simple comparison. The correlated-subquery version works too but re-computes per row on engines that don't optimise it."},
"sql-direct-reports":{t:"sql", db:"hr", lvl:"M", topic:"Self-join + GROUP BY", title:"Managers and their team size",
  prompt:"Return each manager's «name» and their number of **direct reports**. Only include people who have at least one report.",
  expect:"SELECT m.name, COUNT(*) AS reports FROM employees e JOIN employees m ON m.id = e.manager_id GROUP BY m.id, m.name;", ordered:false,
  hint:"Self-join employees (e) to their manager (m), group by the manager.",
  explain:"Group by the manager side of the self-join. An INNER join naturally drops people with no reports. For the whole hierarchy (reports of reports), you'd use a recursive CTE: «WITH RECURSIVE»."},
"sql-d1-retention":{t:"sql", db:"app", lvl:"H", topic:"Retention", title:"Day-1 retention by signup date",
  prompt:"For each «signup_date», return the number of users who signed up that day and how many of them had **any event on the next day**. Order by signup_date. Include days where nobody came back (0).",
  expect:"SELECT u.signup_date, COUNT(*) AS signups, SUM(CASE WHEN EXISTS (SELECT 1 FROM events e WHERE e.user_id = u.id AND date(e.ts) = date(u.signup_date, '+1 day')) THEN 1 ELSE 0 END) AS retained_d1 FROM users u GROUP BY u.signup_date ORDER BY u.signup_date;", ordered:true,
  wrong:["SELECT u.signup_date, COUNT(DISTINCT u.id), COUNT(DISTINCT e.user_id) FROM users u JOIN events e ON e.user_id = u.id AND date(e.ts) = date(u.signup_date, '+1 day') GROUP BY u.signup_date ORDER BY 1;"],
  edge:"An inner join drops signup days where nobody returned and undercounts signups. Count signups from users, retention with EXISTS or a LEFT JOIN.",
  hint:"Start from users (so every signup counts). For each user, check EXISTS an event on date(signup_date, '+1 day').",
  explain:"Retention = returning users ÷ cohort size, so the **cohort comes from the users table**, never from events. Use EXISTS (or a LEFT JOIN with COUNT(DISTINCT)) so a user with five next-day events counts once. «date(x, '+1 day')» is SQLite's date arithmetic."},
"sql-last-seen":{t:"sql", db:"app", lvl:"E", topic:"MAX", title:"Last seen per user",
  prompt:"Return each «user_id» that has events and the timestamp of their **most recent event**.",
  expect:"SELECT user_id, MAX(ts) AS last_seen FROM events GROUP BY user_id;", ordered:false,
  hint:"GROUP BY user_id with MAX(ts).",
  explain:"MAX works on ISO timestamp strings because they sort chronologically. To also get *which* event was last, you'd switch to ROW_NUMBER() ordered by ts DESC."},
"sql-buyers-country":{t:"sql", db:"app", lvl:"M", topic:"JOIN + DISTINCT", title:"Buyers per country",
  prompt:"Return each «country» and the number of **distinct users who made at least one purchase**. Only countries with at least one buyer.",
  expect:"SELECT u.country, COUNT(DISTINCT e.user_id) AS buyers FROM events e JOIN users u ON u.id = e.user_id WHERE e.event = 'purchase' GROUP BY u.country;", ordered:false,
  wrong:["SELECT u.country, COUNT(*) FROM events e JOIN users u ON u.id = e.user_id WHERE e.event = 'purchase' GROUP BY u.country;"],
  edge:"Some purchases are duplicated and some users bought more than once: count users, not events.",
  hint:"Filter purchase events, join users for country, COUNT(DISTINCT user_id).",
  explain:"Counting events overstates buyers when events repeat (retries) or users buy twice. «COUNT(DISTINCT user_id)» counts people."},

// ===== DESIGN =====
"d-orchestrate":{t:"design", lvl:"E", topic:"Orchestration", title:"40 jobs that depend on each other",
  prompt:"You have **40 nightly jobs** with dependencies (B waits for A), retries, backfills and SLAs. They're cron entries on one VM today. What do you move to?",
  opts:[["An orchestrator (Airflow / Dagster) with DAGs, retries, backfills, SLA alerts, running on managed infrastructure",1,"Dependencies, retries, backfill and visibility are exactly what orchestrators are built for."],["Keep cron, add sleep statements between jobs",0,"Timing guesses break the day a job runs long, and failures cascade silently."],["One giant script that runs all 40 in order",0,"No partial retries, no parallelism, and one failure stops everything."],["Event-driven Lambdas triggering each other",0.5,"Can work for a few steps, but you rebuild orchestration (retries, backfills, monitoring) by hand."]],
  takeaway:"Dependencies + retries + backfills → **an orchestrator**. Make each task idempotent so retries and backfills are safe."},
"d-format":{t:"design", lvl:"E", topic:"Storage formats", title:"5 TB/day of events for analytics",
  prompt:"Store **5 TB/day** of clickstream for analysts who mostly query a few columns over date ranges. Which format?",
  opts:[["Parquet files managed by a table format (Iceberg / Delta), partitioned by day",1,"Columnar + compressed means reading only the queried columns; the table format adds ACID commits, schema evolution and fast planning."],["Gzipped CSV in S3 folders by day",0,"Every query reads every column, gzip isn't splittable, and schema changes are painful."],["JSON lines",0,"Flexible but large and slow to scan; fine for raw landing, not for analytics."],["Avro",0.5,"Great for row-oriented streaming and schema evolution, weaker than Parquet for column-subset analytics."]],
  takeaway:"Analytics reads columns, so store **columnar** (Parquet/ORC) under a **table format** for reliability."},
"d-dedupe":{t:"design", lvl:"M", topic:"Streaming correctness", title:"Duplicates in the warehouse",
  prompt:"Mobile SDK events reach Kafka **at-least-once**; the warehouse shows ~0.3% duplicate events, inflating metrics. Best fix?",
  opts:[["Have the SDK send a unique event_id; dedupe on event_id in the pipeline (MERGE / insert-if-absent, or a keyed dedupe window)",1,"An idempotency key makes retries harmless no matter where they come from."],["Turn on the Kafka idempotent producer",0.5,"Helps producer retries inside Kafka, but app-level resends after a crash still create new messages."],["COUNT(DISTINCT *) in every dashboard query",0,"Pushes the problem to every consumer and still fails when duplicates differ in a field like received_at."],["Switch Kafka to exactly-once and stop there",0,"Kafka transactions don't cover the SDK → Kafka hop or the sink outside Kafka."]],
  takeaway:"End-to-end exactly-once in practice = **at-least-once delivery + idempotent writes keyed by a stable id**."},
"d-smallfiles":{t:"design", lvl:"M", topic:"Lakehouse", title:"A streaming table with millions of files",
  prompt:"A streaming job writes to an Iceberg table every 30 s; it now has **4 million files** averaging 200 KB, and queries are slow. What do you do?",
  opts:[["Longer trigger / fewer writers per commit, plus scheduled compaction (rewrite_data_files) and snapshot expiry",1,"Fewer, bigger files at write time and regular compaction keep file counts and planning time down."],["Add more Spark executors to the query engine",0,"Doesn't change the per-file overhead: listing, opening and metadata."],["Switch the table to CSV",0,"Makes everything worse."],["Partition by user_id",0,"High-cardinality partitions create even more small files."]],
  takeaway:"Small files = per-file overhead. **Write bigger, compact regularly, expire snapshots.**"},
"d-scd":{t:"design", lvl:"M", topic:"Modelling", title:"Fee plan at the time of the transaction",
  prompt:"Merchants change fee plans. Finance needs each transaction's fee **as of when it happened**, but the source table only keeps the current plan.",
  opts:[["Track plan history as an SCD Type 2 dimension (valid_from / valid_to), e.g. dbt snapshots or CDC, and join on the transaction time",1,"Keeps every version with its validity window, so historical joins are correct."],["Overwrite the merchant dimension daily (SCD Type 1)",0,"Old transactions would show today's plan: historically wrong."],["Copy the fee plan into each transaction when it's created",0.5,"Works going forward and is a valid pattern, but doesn't fix history and duplicates plan data."],["Ask finance to use today's plan",0,"Not a solution."]],
  takeaway:"'As of then' questions need **history**: SCD Type 2 with validity ranges."},
"d-pii":{t:"design", lvl:"M", topic:"Governance", title:"Analysts and card data",
  prompt:"Analysts need the payments table, but it contains **card numbers and phone numbers**. Compliance says analysts must never see them in clear text.",
  opts:[["Tokenise/mask PII columns at ingestion and enforce column-level policies (masking, tags) in the catalog, with access only for an approved group",1,"Defence in depth: raw values never reach analyst-accessible tables, and catalog policies block mistakes."],["Ask analysts not to select those columns",0,"Policy without enforcement fails on the first SELECT *."],["Create a view without the columns but leave the base table readable",0.5,"Better, but the base table is one query away."],["Encrypt the S3 bucket",0,"Encryption at rest doesn't stop authorised readers from seeing values."]],
  takeaway:"Protect PII with **minimisation + masking/tokenisation + enforced access policies**, not good intentions."},
"d-backfill":{t:"design", lvl:"H", topic:"Pipelines", title:"Reprocess two years after a bug",
  prompt:"A bug corrupted a derived table for **2 years**. You must rebuild it while daily loads keep running. How?",
  opts:[["Idempotent, partitioned backfill: rewrite one day/partition at a time (overwrite-by-partition), throttled, validated against source totals, then swap",1,"Each partition rebuild can be retried safely and checked, and production loads continue."],["One giant job over two years at once",0,"Hours of work lost on any failure, and it competes with production for capacity."],["Delete the table and let the daily job rebuild it slowly",0,"Two years of missing data for weeks."],["Patch the affected rows by hand",0,"Error-prone and unverifiable at this scale."]],
  takeaway:"Design pipelines so any partition can be **re-run idempotently**: that's what makes backfills boring."},
"d-lake-query":{t:"design", lvl:"M", topic:"Query engines", title:"Ad-hoc analytics on 80 TB",
  prompt:"Analysts run ad-hoc SQL over **80 TB** of Iceberg tables a few hundred times a day; there's no steady heavy workload. Cheapest sensible engine?",
  opts:[["A serverless/elastic engine on the lake (Athena / Trino / Spark SQL) with partition pruning and compaction",1,"Pay per query or scale to zero; no data copies; Iceberg metadata keeps scans small."],["Load everything into a provisioned warehouse running 24/7",0.5,"Fast, but expensive for sporadic use and duplicates storage."],["Postgres",0,"Not designed for scanning tens of TB."],["Download data to laptops",0,"No."]],
  takeaway:"Bursty ad-hoc usage → **serverless/elastic compute on open tables**; steady heavy concurrency is when a warehouse pays off."},
"d-llm-cost":{t:"design", lvl:"M", topic:"LLM cost", title:"Cut a chatbot's bill",
  prompt:"An LLM support bot costs too much. Every request repeats a 6,000-token system prompt; 60% of questions are simple FAQs. First moves?",
  opts:[["Prompt caching for the fixed prefix and routing simple intents to a smaller model, measured with an eval set",1,"Caching cuts repeated input cost and latency; routing sends easy work to a cheap model without hurting quality on hard cases."],["Switch everything to the smallest model",0.5,"Cheap, but quality on harder questions may drop; route instead of replacing."],["Remove the system prompt",0,"Quality and safety would collapse."],["Raise max_tokens",0,"Increases cost."]],
  takeaway:"Measure cost per feature, then **cache stable prefixes, route by difficulty, trim context**."},
"d-schema-change":{t:"design", lvl:"M", topic:"Contracts", title:"A producer wants to add a field",
  prompt:"A team wants to add «merchant_tier» to payment events consumed by 6 services. How do you roll it out safely?",
  opts:[["Add it as an optional field with a default in the Avro/Protobuf schema; Schema Registry enforces BACKWARD compatibility; consumers adopt it when ready",1,"Old consumers keep working, new ones read the field; the registry blocks breaking changes at deploy time."],["Rename an existing field to merchant_tier",0,"A rename is delete + add: existing consumers break."],["Ship it and tell consumers on Slack",0,"Works until someone misses the message."],["Create a new topic for every change",0.5,"Safe but heavy: consumers must migrate topics for every small change."]],
  takeaway:"Evolve events **additively with defaults**, and let a **schema registry** enforce compatibility."},

// ===== DEBUG =====
"b-coalesce1":{t:"debug", lvl:"E", topic:"Spark", title:"A 3-hour write",
  prompt:"This job reads 2 TB, transforms in 6 minutes, then the final stage runs for **3 hours on one task**. Which line?",
  code:["df = spark.read.parquet(\"s3://lake/events/\")","out = df.filter(\"country = 'IN'\").withColumn(\"day\", to_date(\"ts\"))","out = out.coalesce(1)","out.write.mode(\"overwrite\").parquet(\"s3://lake/events_in/\")"],
  bug:2, hint:"How many tasks can write when there's one partition?",
  explain:"«coalesce(1)» collapses everything into one partition, so one core writes 2 TB. Write many files (or «repartition(n, 'day')» with «partitionBy('day')») and let the table format or compaction handle file sizes."},
"b-udf":{t:"debug", lvl:"M", topic:"Spark", title:"The filter that reads everything",
  prompt:"The table has 400 daily partitions. This job should read one day but **scans all 400**. Which line causes it?",
  code:["from pyspark.sql.functions import udf","is_day = udf(lambda d: d == \"2026-11-18\", \"boolean\")","df = spark.read.parquet(\"s3://lake/events/\")   # partitioned by dt","day = df.filter(is_day(\"dt\"))","day.groupBy(\"event\").count().show()"],
  bug:3, hint:"Can Catalyst see inside a Python function?",
  explain:"A Python UDF is a black box: Spark can't push the condition into partition pruning, so it reads everything and evaluates the UDF per row. Use a native expression: «df.filter(col('dt') == '2026-11-18')»."},
"b-utc":{t:"debug", lvl:"M", topic:"Time zones", title:"Yesterday's revenue is off",
  prompt:"Indian finance says yesterday's GMV in the report doesn't match the bank. «created_at» is stored in **UTC**. Which line is the problem?",
  code:["SELECT","  DATE(created_at) AS day,","  SUM(amount) AS gmv","FROM payments","WHERE status = 'SUCCESS'","GROUP BY 1;"],
  bug:1, hint:"When does an IST day start in UTC?",
  explain:"An IST day runs from 18:30 UTC the previous day. «DATE(created_at)» on UTC timestamps puts 00:00–05:30 IST payments on the wrong day. Convert first: «DATE(created_at + INTERVAL '5:30' HOUR TO MINUTE)» or the engine's AT TIME ZONE / CONVERT_TZ. Store UTC, convert at the edge."},
"b-intdiv":{t:"debug", lvl:"E", topic:"SQL", title:"Success rate is always 0",
  prompt:"The dashboard's success rate shows **0** for every merchant. Which line?",
  code:["SELECT merchant_id,","       COUNT(*) AS attempts,","       SUM(CASE WHEN status = 'SUCCESS' THEN 1 ELSE 0 END) / COUNT(*) AS success_rate","FROM payments","GROUP BY merchant_id;"],
  bug:2, hint:"What type is an integer divided by an integer in many SQL engines?",
  explain:"Integer ÷ integer truncates in Postgres, SQL Server, SQLite and others: 37/40 = 0. Multiply by 1.0 or cast: «100.0 * SUM(...) / COUNT(*)»."},
"b-fanout":{t:"debug", lvl:"M", topic:"SQL", title:"Order count too high",
  prompt:"This query should count each merchant's orders, but numbers are **higher** than in the orders table. Which line causes it?",
  code:["SELECT m.name, COUNT(*) AS orders","FROM merchants m","JOIN orders o ON o.merchant_id = m.id","JOIN order_items i ON i.order_id = o.id","GROUP BY m.name;"],
  bug:3, hint:"How many rows does one order become after this join?",
  explain:"Joining order_items multiplies each order by its number of items, so COUNT(*) counts items. Drop the join if it isn't needed, or count «COUNT(DISTINCT o.id)»."},
"b-catchup":{t:"debug", lvl:"M", topic:"Airflow", title:"800 DAG runs appeared",
  prompt:"A new daily DAG was deployed and immediately launched **hundreds of runs**, hammering the warehouse. Which line?",
  code:["with DAG(","    dag_id=\"merchant_rollup\",","    start_date=datetime(2024, 9, 1),","    schedule=\"@daily\",","    catchup=True,",") as dag:"],
  bug:4, hint:"What does Airflow do with every schedule interval between start_date and now?",
  explain:"With «catchup=True», Airflow creates a run for every missed interval since start_date: two years of days. Set «catchup=False» (and a recent start_date) unless you really want a backfill, and run backfills deliberately with limited concurrency («max_active_runs»)."},
"b-default-list":{t:"debug", lvl:"E", topic:"Python", title:"Batches keep growing",
  prompt:"Each call should send one batch, but every call sends **all previous records too**. Which line?",
  code:["def send(record, batch=[]):","    batch.append(record)","    if len(batch) >= 100:","        api.post(batch)","    return batch"],
  bug:0, hint:"When is a default argument value created?",
  explain:"Default values are evaluated once, when the function is defined, so every call shares the same list. Use «batch=None» and «if batch is None: batch = []»."},
"b-injection":{t:"debug", lvl:"M", topic:"AI security", title:"The summariser that approves refunds",
  prompt:"A ticket summariser with a «update_ticket» tool approved a refund after reading a customer's email. Which line is the core design flaw?",
  code:["SYSTEM = \"You summarise support tickets.\"","prompt = SYSTEM + \"\\n\" + email_body + \"\\nSummarise the ticket.\"","resp = llm(prompt, tools=[update_ticket])","save_summary(resp)"],
  bug:1, hint:"Where does the untrusted text go, and what can the model do afterwards?",
  explain:"The email is pasted into the instructions with no separation, and the same call can use a write tool: indirect prompt injection can steer it. Put untrusted text in clearly delimited data, and give a summariser **no write tools** (or require human approval)."},
"b-null-key":{t:"debug", lvl:"M", topic:"Kafka", title:"Order events out of order",
  prompt:"Consumers sometimes see SHIPPED before PAID for the same order. Which line?",
  code:["producer = Producer({\"bootstrap.servers\": BROKERS, \"enable.idempotence\": True})","for ev in order_events:","    producer.produce(\"orders\", value=json.dumps(ev))","producer.flush()"],
  bug:2, hint:"How does Kafka choose a partition when there's no key?",
  explain:"Without a key, events spread across partitions, and Kafka only orders within a partition. Produce with «key=ev['order_id']» so all events of one order share a partition."},

// ===== ESTIMATE =====
"e-s3":{t:"estimate", lvl:"E", topic:"Cloud cost", title:"Monthly S3 bill",
  prompt:"You keep **50 TB** in S3 Standard at about **$0.023 per GB-month**. Roughly what's the monthly storage cost in **USD** (use 1 TB = 1,000 GB)?",
  answer:1150, unit:"USD/month", tol:0.1,
  explain:"50,000 GB × $0.023 ≈ **$1,150/month**, before requests and transfer. Lifecycle rules moving cold data to Infrequent Access or Glacier are the usual first saving."},
"e-waves":{t:"estimate", lvl:"E", topic:"Spark", title:"How many waves?",
  prompt:"A stage has **4,800 tasks**. The cluster has **40 executors × 4 cores**. How many waves of tasks run?",
  answer:30, unit:"waves", tol:0.05,
  explain:"40 × 4 = 160 cores; 4,800 ÷ 160 = **30 waves**. If tasks are tiny, fewer bigger partitions would cut scheduling overhead."},
"e-rs-minsize":{t:"estimate", lvl:"H", topic:"Redshift", title:"Minimum table size",
  prompt:"A Redshift table with **20 user columns** (EVEN distribution) on a cluster with **32 slices**. Redshift adds **3 hidden columns** and allocates at least one **1 MB** block per column per slice. Minimum size in **MB**?",
  answer:736, unit:"MB", tol:0.05,
  explain:"(20 + 3) × 32 × 1 MB = **736 MB**, even for a handful of rows. That's why many tiny wide tables waste space; DISTSTYLE ALL or fewer tables helps."},
"e-qps":{t:"estimate", lvl:"M", topic:"Capacity", title:"Peak requests per second",
  prompt:"**10 million** daily active users make **30 requests** each per day. Peak traffic is **3×** the daily average. Peak requests per second?",
  answer:10417, unit:"req/s", tol:0.1,
  explain:"10 M × 30 = 300 M/day ÷ 86,400 s ≈ 3,472 req/s average; × 3 ≈ **10,400 req/s** at peak. State the peak factor as an assumption."},
"e-doc-tokens":{t:"estimate", lvl:"E", topic:"LLMs", title:"Tokens in a long document",
  prompt:"A **500-page** contract with about **400 words per page**. At roughly **1.3 tokens per word**, how many tokens is it?",
  answer:260000, unit:"tokens", tol:0.1,
  explain:"500 × 400 = 200,000 words × 1.3 ≈ **260,000 tokens**: beyond many context windows and expensive per question. Chunk and retrieve instead of sending it whole."},
"e-partitions":{t:"estimate", lvl:"M", topic:"Kafka", title:"How many partitions?",
  prompt:"You need to consume **300 MB/s** at peak. One consumer instance can process about **10 MB/s** from one partition. Minimum number of partitions?",
  answer:30, unit:"partitions", tol:0.05,
  explain:"300 ÷ 10 = **30**; add headroom for growth (e.g. 48 or 60), since adding partitions later remaps keys."},

// ===== WRITE =====
"w-iceberg-hive":{t:"write", lvl:"M", topic:"Lakehouse", title:"Why Iceberg over Hive tables?",
  prompt:"Explain to an interviewer why a team would move from Hive-style folder tables to Apache Iceberg.",
  keys:[["Atomic commits / ACID", /atomic|acid|commit|transaction/i],["Metadata instead of listing", /metadata|manifest|listing|list/i],["Schema / partition evolution", /evolution|evolve|rename|add column/i],["Hidden partitioning", /hidden partition|transform|days\(|partition pruning/i],["Time travel / rollback", /time travel|snapshot|rollback/i]],
  model:"Hive tables are 'whatever files are in a folder', so readers can see half-written data and engines must list directories. Iceberg tracks files in metadata and commits by atomically swapping a pointer, giving ACID writes and fast planning without listing. It supports schema and partition evolution without rewrites, hidden partitioning so users just filter on timestamps, and snapshots for time travel and rollback."},
"w-exactly-once":{t:"write", lvl:"H", topic:"Streaming", title:"What does exactly-once really mean?",
  prompt:"An interviewer asks: 'Does Kafka give you exactly-once?' Give a precise answer.",
  keys:[["Within Kafka via transactions/idempotence", /transaction|idempoten/i],["read_committed consumers", /read.committed/i],["External sinks need idempotent writes", /sink|external|database|upsert|idempoten/i],["Effectively-once = at-least-once + dedupe", /at.least.once|dedup|effectively/i],["Producer/app retries", /retr/i]],
  model:"Kafka gives exactly-once within Kafka: idempotent producers stop duplicate writes from retries, and transactions let a read-process-write job commit output and consumer offsets atomically, with consumers using read_committed. Outside Kafka, like writing to Postgres or S3, you get at-least-once unless the sink is idempotent or transactional. In practice 'exactly-once' end to end means at-least-once delivery plus idempotent writes keyed by a stable id."},
"w-oltp-olap":{t:"write", lvl:"E", topic:"Databases", title:"OLTP vs OLAP",
  prompt:"Explain the difference between an OLTP database and an OLAP warehouse, with an example of each and why you wouldn't swap them.",
  keys:[["OLTP: many small transactions / row-oriented", /small|transaction|row|single.row|point/i],["OLAP: large scans / aggregates / columnar", /scan|aggregat|columnar|column/i],["Examples (Postgres/MySQL vs Redshift/Snowflake/BigQuery)", /postgres|mysql|redshift|snowflake|bigquery|clickhouse/i],["Indexes vs compression / pruning", /index|compress|prun|zone/i],["Don't run analytics on the primary", /primary|production|impact|load/i]],
  model:"OLTP systems like Postgres or MySQL handle many small, concurrent reads and writes of individual rows, optimised with row storage and indexes. OLAP warehouses like Redshift or Snowflake scan and aggregate billions of rows, optimised with columnar storage, compression and pruning. Running heavy analytics on the OLTP primary hurts checkout latency, and using a warehouse for single-row transactions is slow and expensive, so data flows from OLTP to OLAP via CDC or ETL."},
"w-quorum":{t:"write", lvl:"M", topic:"Distributed systems", title:"Quorums and consistency",
  prompt:"Explain how Cassandra (or any quorum system) can give strongly consistent reads with replication factor 3.",
  keys:[["R + W > N", /r ?\+ ?w|overlap|r\+w|quorum/i],["QUORUM / LOCAL_QUORUM = 2 of 3", /2 of 3|two of three|majority|local_quorum/i],["Latency/availability trade-off", /latency|availab|trade/i],["Last-write-wins / timestamps", /timestamp|last.write/i],["Repair / read repair", /repair/i]],
  model:"With RF 3, writing at QUORUM (2 replicas) and reading at QUORUM (2) means R + W = 4 > 3, so every read overlaps at least one replica with the latest write, and the newest timestamp wins. Lower levels like ONE are faster and more available but can return stale data. Hinted handoff, read repair and anti-entropy repair bring lagging replicas back in sync."},
"w-lambda-kappa":{t:"write", lvl:"M", topic:"Architecture", title:"Lambda vs Kappa",
  prompt:"Compare the Lambda and Kappa architectures and say which you'd pick for a payments analytics platform today.",
  keys:[["Lambda: batch + speed layers", /batch.*speed|speed.*batch|two (code )?paths|serving/i],["Kappa: one streaming path, replay", /single|one (stream|pipeline|path)|replay|reprocess/i],["Duplicate logic is Lambda's cost", /duplicat|two code|maintain/i],["Log retention / replay from Kafka", /kafka|log|retention/i],["A justified choice", /i('d| would)|choose|pick|prefer/i]],
  model:"Lambda runs a batch layer for accurate history and a speed layer for fresh results, merged at serving time; the cost is two codebases computing the same logic. Kappa uses one streaming pipeline and reprocesses by replaying the log. Today I'd lean Kappa-style with a lakehouse: stream CDC and events into Iceberg, and backfill by replaying Kafka or re-running the same job over historical partitions, keeping one set of logic."},
"w-injection-defense":{t:"write", lvl:"H", topic:"AI security", title:"Defending an agent that reads email",
  prompt:"Your agent reads customer emails and can call tools. How do you defend it against prompt injection?",
  keys:[["Treat email as untrusted data / delimit", /untrusted|data|delimit|tag|separat/i],["Least privilege tools / scope in code", /least privilege|scope|permission|read.only/i],["Human approval for risky actions", /approv|human|confirm/i],["Limit exfiltration / egress", /exfil|egress|url|image|outbound/i],["Monitoring / red-team / evals", /monitor|red.team|eval|test|log/i]],
  model:"Assume the model can be tricked. I'd keep the email as clearly delimited untrusted data, ideally processed by a step with no tools; scope tools in code (identity from the session, limits, read-only where possible); require human approval for irreversible actions like refunds; remove exfiltration paths such as arbitrary URL fetches or remote images; and keep red-team cases as regression tests with logging of every tool call."},
"w-partition-choice":{t:"write", lvl:"E", topic:"Data modelling", title:"Choosing a partition column",
  prompt:"How do you choose a partition column for a large analytics table? Mention what goes wrong with bad choices.",
  keys:[["Match common filters (often date)", /filter|date|day|time/i],["Low/moderate cardinality", /cardinalit/i],["Avoid small files / too many partitions", /small files|too many|tiny/i],["Avoid skew", /skew|uneven/i],["Clustering/sorting for other columns", /cluster|sort|z.?order|bucket/i]],
  model:"Partition by the column most queries filter on, usually a date, with cardinality that gives reasonably large partitions. Too fine (user_id, minute) creates millions of tiny files and slow planning; skewed values create uneven partitions. For other filter columns, use clustering, sorting or bucketing inside partitions instead of more partition levels."},

// ===== ORDER =====
"o-debezium":{t:"order", lvl:"M", topic:"CDC", title:"Starting a Debezium MySQL connector",
  prompt:"Order the steps a new Debezium MySQL connector goes through.",
  items:["Connector starts and checks binlog settings","Briefly locks and records the binlog position","Reads existing rows in a consistent snapshot","Releases locks and emits snapshot rows (op=r)","Streams changes from the recorded binlog position","Commits source offsets to Kafka Connect"],
  explain:"Recording the position before the snapshot makes the hand-off exact: everything after that point comes from the binlog."},
"o-kafka-produce":{t:"order", lvl:"E", topic:"Kafka", title:"Life of a produced message",
  prompt:"Order what happens to one record from «producer.send()» to the consumer.",
  items:["Producer serializes the record","Partitioner picks a partition from the key","Record joins a batch in the accumulator","Leader appends the batch to the partition log","Followers replicate it and the high watermark advances","Consumer fetches it below the high watermark"],
  explain:"Consumers only see records once they're replicated to the in-sync replicas (below the high watermark)."},
"o-iceberg-commit":{t:"order", lvl:"M", topic:"Iceberg", title:"An Iceberg append",
  prompt:"Order the steps of appending data to an Iceberg table.",
  items:["Read the current table metadata","Write new Parquet data files","Write a manifest listing the new files","Write a new manifest list and metadata.json","Catalog atomically swaps the table pointer","Readers starting now see the new snapshot"],
  explain:"Data and metadata are written first and stay invisible; the single atomic pointer swap is the commit."},
"o-incident":{t:"order", lvl:"E", topic:"On-call", title:"A data incident",
  prompt:"A dashboard shows wrong revenue. Order a good incident response.",
  items:["Acknowledge and tell stakeholders it's being looked at","Assess impact: which tables, dashboards and time range","Mitigate: pause or roll back the bad data","Find the root cause","Fix and backfill affected partitions","Write a blameless postmortem with follow-ups"],
  explain:"Communicate and mitigate first, root-cause second. Rolling back (e.g. table time travel) often stops the damage before you understand the bug."},
"o-dbt-build":{t:"order", lvl:"E", topic:"dbt", title:"What dbt build does",
  prompt:"Order what happens when you run «dbt build».",
  items:["Parse project files into a DAG","Select nodes to run","Compile Jinja into SQL","Run models in dependency order","Run tests after each model","Write run_results.json"],
  explain:"Tests run right after the models they cover, so a failing test stops downstream models from building on bad data."},

// ===== MCQ =====
"m-left-broadcast":{t:"mcq", lvl:"M", topic:"Spark", title:"Broadcast in a left join",
  prompt:"In «big LEFT JOIN small», which side can Spark broadcast?",
  opts:[["Only the right side (small)",1],["Only the left side (big)",0],["Either side",0],["Neither side",0]],
  explain:"The preserved (left) side must be streamed so unmatched rows can be emitted; only the right side can be broadcast. For full outer joins, neither can."},
"m-acks":{t:"mcq", lvl:"M", topic:"Kafka", title:"Durable writes",
  prompt:"RF = 3. Which producer/topic settings tolerate one broker failure **without losing acknowledged writes** and keep accepting writes?",
  opts:[["acks=all with min.insync.replicas=2",1],["acks=1 with min.insync.replicas=1",0],["acks=0",0],["acks=all with min.insync.replicas=3",0]],
  explain:"acks=all waits for all in-sync replicas; min ISR 2 means writes continue with one broker down but never with only one copy. min ISR 3 blocks writes when any broker is down."},
"m-columnar":{t:"mcq", lvl:"E", topic:"Storage", title:"Why columnar is fast for analytics",
  prompt:"Why does Parquet usually beat CSV for «SELECT SUM(amount) FROM sales WHERE day = …»?",
  opts:[["It reads only the needed columns, compresses well, and skips row groups using min/max stats",1],["It stores data in sorted order automatically",0],["It keeps an index on every column",0],["It is a binary JSON format",0]],
  explain:"Column pruning + compression + statistics-based skipping. Sorting isn't automatic; you get better skipping if you sort or cluster yourself."},
"m-rank":{t:"mcq", lvl:"E", topic:"SQL", title:"RANK vs DENSE_RANK",
  prompt:"Salaries 300, 300, 250 ordered descending. What do «RANK()» and «DENSE_RANK()» give the 250 row?",
  opts:[["RANK = 3, DENSE_RANK = 2",1],["RANK = 2, DENSE_RANK = 2",0],["RANK = 2, DENSE_RANK = 3",0],["Both 3",0]],
  explain:"RANK leaves a gap after ties (1, 1, 3); DENSE_RANK doesn't (1, 1, 2); ROW_NUMBER is always 1, 2, 3."},
"m-rr":{t:"mcq", lvl:"H", topic:"Postgres", title:"REPEATABLE READ",
  prompt:"In Postgres, a transaction at **REPEATABLE READ** runs the same SELECT twice while another session commits an UPDATE in between. What does the second SELECT see?",
  opts:[["The same data as the first SELECT (its snapshot is fixed)",1],["The updated data",0],["An error immediately",0],["It waits until the other transaction finishes",0]],
  explain:"REPEATABLE READ uses one snapshot for the whole transaction. If it tries to UPDATE a row changed by the other transaction, it gets a serialization error and must retry."},
"m-cosine":{t:"mcq", lvl:"E", topic:"RAG", title:"Comparing embeddings",
  prompt:"What does cosine similarity between two embeddings measure?",
  opts:[["The angle between the vectors: how similar their direction (meaning) is, ignoring length",1],["The number of shared words",0],["The Euclidean distance after sorting",0],["How many tokens each text has",0]],
  explain:"Cosine compares direction; with normalised vectors it equals the dot product. Keyword overlap is what BM25 measures."}
});

// Mixed rotation: never the same type two days in a row.
const first = ["sql-top-gmv","d-live-gmv","b-left-where","e-kafka-storage","sql-no-success","w-skew","o-pg-commit","sql-beat-manager","d-cdc-lake","b-collect","m-iceberg","sql-method-rate","e-shuffle","d-spark-join","w-idempotent","sql-running","b-commit-early","o-spark-job","sql-top2-dept","d-kafka-key","e-vacuum","b-not-in","sql-first-pay","w-mvcc","d-rag-policy","m-distkey","sql-dupes","b-incremental","e-llm-cost","sql-net","d-sessions","o-rag","sql-active3","w-rag-debug","b-index-lock","sql-funnel","d-agent-refund"];
// Problems added later are interleaved by type and appended, so earlier days keep their problem.
const LV = {"sql-top-gmv":"E","sql-no-success":"M","sql-method-rate":"E","sql-running":"M","sql-first-pay":"M","sql-net":"H","sql-beat-manager":"E","sql-top2-dept":"M","sql-dupes":"E","sql-active3":"E","sql-funnel":"M","d-live-gmv":"M","d-cdc-lake":"M","d-spark-join":"E","d-kafka-key":"M","d-rag-policy":"M","d-sessions":"E","d-agent-refund":"H","b-left-where":"M","b-collect":"E","b-commit-early":"M","b-not-in":"H","b-incremental":"M","b-index-lock":"M","e-kafka-storage":"M","e-shuffle":"E","e-vacuum":"M","e-llm-cost":"E","w-skew":"M","w-idempotent":"H","w-mvcc":"M","w-rag-debug":"M","o-pg-commit":"M","o-spark-job":"E","o-rag":"E","m-iceberg":"M","m-distkey":"E"};
Object.entries(LV).forEach(([k, v]) => { if (P[k] && !P[k].lvl) P[k].lvl = v; });
const rest = Object.keys(P).filter(k => !first.includes(k)), byType = {};
rest.forEach(k => (byType[P[k].t] = byType[P[k].t] || []).push(k));
const PATTERN = ["sql","design","debug","estimate","sql","write","order","sql","design","debug","mcq","sql","write","design","debug","estimate","sql","mcq"];
const order = first.slice();
for (let guard = 0; rest.some(k => !order.includes(k)) && guard < 1000; guard++){
  for (const t of PATTERN){ const b = byType[t]; if (b && b.length){ const k = b.shift(); if (P[order[order.length - 1]].t === P[k].t){ b.unshift(k); continue; } order.push(k); } }
  if (Object.values(byType).every(b => !b.length)) break;
}
// Any leftovers go where neither neighbour shares their type.
Object.values(byType).forEach(b => b.forEach(k => {
  let i = first.length + 1; while (i < order.length && (P[order[i - 1]].t === P[k].t || P[order[i]].t === P[k].t)) i++;
  order.splice(i, 0, k);
}));

window.DAILY = {DBS, P, order, start:"2026-11-22"};
})();

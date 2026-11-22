// Daily interview prep: sample databases and a mixed pool of problems.
// Types: sql (write a query, checked against a reference query), design (pick an approach),
// debug (find the bad line), estimate (back-of-envelope number), write (explain in words),
// order (put steps in order), mcq (single answer). One problem per day, rotating through DAILY.order.
(function(){
// Small seeded PRNG so the sample data is identical for everyone, every day.
function rng(seed){ let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
const q = v => typeof v === "string" ? `'${v.replace(/'/g, "''")}'` : v === null ? "NULL" : v;
const ins = (t, rows) => rows.map(r => `INSERT INTO ${t} VALUES (${r.map(q).join(", ")});`).join("\n");

function payDB(){
  const r = rng(42);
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
  const succ = payments.filter(p => p[4] === "SUCCESS");
  const refunds = [[1, succ[2][0], Math.round(succ[2][3] / 2), "2026-11-04 10:00:00"], [2, succ[5][0], succ[5][3], "2026-11-05 12:30:00"], [3, succ[9][0], 200, "2026-11-06 09:15:00"], [4, succ[9][0], 300, "2026-11-07 16:45:00"], [5, succ[14][0], 150, "2026-11-07 19:10:00"]];
  return `CREATE TABLE merchants (id INTEGER PRIMARY KEY, name TEXT, city TEXT, category TEXT);
CREATE TABLE customers (id INTEGER PRIMARY KEY, name TEXT, city TEXT, signup_date TEXT);
CREATE TABLE payments (id INTEGER PRIMARY KEY, merchant_id INTEGER, customer_id INTEGER, amount INTEGER, status TEXT, method TEXT, created_at TEXT);
CREATE TABLE refunds (id INTEGER PRIMARY KEY, payment_id INTEGER, amount INTEGER, created_at TEXT);
${ins("merchants", merchants)}
${ins("customers", customers)}
${ins("payments", payments)}
${ins("refunds", refunds)}`;
}

function hrDB(){
  const e = [[1,"Anita","Engineering",null,320000,"2018-04-01"],[2,"Ravi","Engineering",1,210000,"2019-07-15"],[3,"Sunil","Engineering",1,240000,"2020-01-10"],[4,"Priya","Engineering",2,250000,"2021-03-22"],[5,"Manoj","Engineering",2,150000,"2023-06-01"],
    [6,"Deepa","Data",null,300000,"2017-09-12"],[7,"Farhan","Data",6,230000,"2020-11-02"],[8,"Lakshmi","Data",6,230000,"2021-05-19"],[9,"Tarun","Data",7,180000,"2022-08-08"],[10,"Zoya","Data",7,195000,"2024-02-14"],
    [11,"Harish","Sales",null,200000,"2016-02-01"],[12,"Bhavna","Sales",11,120000,"2022-10-10"],[13,"Naveen","Sales",11,135000,"2023-01-03"]];
  return `CREATE TABLE employees (id INTEGER PRIMARY KEY, name TEXT, dept TEXT, manager_id INTEGER, salary INTEGER, hired TEXT);
${ins("employees", e)}`;
}

function appDB(){
  const r = rng(7);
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
  return `CREATE TABLE users (id INTEGER PRIMARY KEY, signup_date TEXT, country TEXT, plan TEXT);
CREATE TABLE events (id INTEGER PRIMARY KEY, user_id INTEGER, event TEXT, ts TEXT);
${ins("users", users)}
${ins("events", evs)}`;
}

const DBS = {
  pay:{title:"Payments DB", sql:payDB(), about:"A small payments company: merchants, customers, payments (status SUCCESS / FAILED / PENDING) and refunds. Amounts are in rupees."},
  hr:{title:"HR DB", sql:hrDB(), about:"One employees table with a self-reference: manager_id points to another employee (NULL for department heads)."},
  app:{title:"App events DB", sql:appDB(), about:"Product analytics: users and their events (view → add_to_cart → purchase). Some events were sent twice by a retrying SDK."}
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

// Mixed rotation: never the same type two days in a row.
const order = ["sql-top-gmv","d-live-gmv","b-left-where","e-kafka-storage","sql-no-success","w-skew","o-pg-commit","sql-beat-manager","d-cdc-lake","b-collect","m-iceberg","sql-method-rate","e-shuffle","d-spark-join","w-idempotent","sql-running","b-commit-early","o-spark-job","sql-top2-dept","d-kafka-key","e-vacuum","b-not-in","sql-first-pay","w-mvcc","d-rag-policy","m-distkey","sql-dupes","b-incremental","e-llm-cost","sql-net","d-sessions","o-rag","sql-active3","w-rag-debug","b-index-lock","sql-funnel","d-agent-refund"];

window.DAILY = {DBS, P, order, start:"2026-11-22"};
})();

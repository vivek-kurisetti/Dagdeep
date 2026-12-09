"""Run every Spark Lab puzzle on real PySpark and write spark-lab-data.js.

Usage (needs Java 17+ and `pip install pyspark==3.5.3`):
    python3 tools/spark_lab/build.py            # rebuild spark-lab-data.js
    python3 tools/spark_lab/build.py --check    # fail if the committed file is out of date
"""
import datetime, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
OUT = os.path.join(ROOT, "spark-lab-data.js")
sys.path.insert(0, HERE)
from puzzles import P  # noqa: E402

from pyspark.sql import SparkSession, Window as W, functions as F  # noqa: E402

spark = (SparkSession.builder.master("local[2]").appName("spark-lab-build")
         .config("spark.ui.enabled", "false").config("spark.sql.shuffle.partitions", "4")
         .config("spark.sql.adaptive.enabled", "false").config("spark.sql.session.timeZone", "UTC")
         .getOrCreate())
spark.sparkContext.setLogLevel("ERROR")


def split_ddl(ddl):
    out, depth, cur = [], 0, ""
    for ch in ddl:
        if ch == "<": depth += 1
        if ch == ">": depth -= 1
        if ch == "," and depth == 0:
            out.append(cur.strip()); cur = ""
        else:
            cur += ch
    out.append(cur.strip())
    return [c.split(" ", 1) for c in out]


def make_df(ddl, rows):
    cols = split_ddl(ddl)
    fixed = []
    for r in rows:
        r = list(r)
        for i, (_, t) in enumerate(cols):
            if t.upper() == "DATE" and isinstance(r[i], str):
                r[i] = datetime.date.fromisoformat(r[i])
        fixed.append(tuple(r))
    return spark.createDataFrame(fixed, ddl), [c[0] for c in cols]


def cell(v):
    if v is None: return None
    if isinstance(v, float): return round(v, 2)
    if isinstance(v, (datetime.date, datetime.datetime)): return v.isoformat()
    if isinstance(v, list): return "[" + ", ".join("NULL" if x is None else str(cell(x)) for x in v) + "]"
    return v


def short_err(e):
    m = str(e).strip().split("\n")[0]
    m = re.sub(r"\s*SQLSTATE.*$", "", m)
    m = re.sub(r"\[([A-Z_]+)(\.[A-Z_]+)?\]", r"\1:", m, count=1)
    return (type(e).__name__ + ": " + m)[:160]


def env_for(p):
    env = {"spark": spark, "F": F, "W": W}
    shown = {}
    for name, (ddl, rows) in p["inputs"].items():
        df, cols = make_df(ddl, rows)
        env[name] = df
        shown[name] = {"cols": cols, "rows": [[cell(v) for v in r] for r in rows]}
    return env, shown


def result(code, env, ordered=False):
    try:
        df = eval(code, dict(env))
        rows = [[cell(v) for v in r] for r in df.collect()]
        if not ordered:
            rows.sort(key=lambda r: json.dumps(r, default=str).replace("null", '"\u0000"'))
        return {"cols": df.columns, "rows": rows}
    except Exception as e:  # noqa: BLE001
        return {"err": short_err(e)}


def same(a, b, ordered=False):
    # equal, or equal as a set of rows: either way the player couldn't tell the options apart
    if json.dumps(a, sort_keys=True) == json.dumps(b, sort_keys=True): return True
    if not ordered and "rows" in a and "rows" in b and a["cols"] == b["cols"]:
        k = lambda r: sorted(json.dumps(x, default=str) for x in r["rows"])
        return k(a) == k(b)
    return False


def plan_info(code, env, nobcast, count):
    spark.conf.set("spark.sql.autoBroadcastJoinThreshold", "-1" if nobcast else str(10 * 1024 * 1024))
    df = eval(code, dict(env))
    plan = df._jdf.queryExecution().executedPlan().toString()
    spark.conf.set("spark.sql.autoBroadcastJoinThreshold", str(10 * 1024 * 1024))
    lines = [re.sub(r"#\d+L?", "", l).rstrip() for l in plan.split("\n") if l.strip()]
    lines = [re.sub(r", \[plan_id=\d+\]", "", l) for l in lines]
    lines = [re.sub(r"\[id=#?\d+\]", "", l) for l in lines]
    n = sum(1 for l in lines if re.search(r"(^|[^a-zA-Z])Exchange (hash|range|Round|Single)", l))
    return n, [l[:140] for l in lines]


errors = []
out = []
for p in P:
    env, shown = env_for(p)
    item = {k: p[k] for k in ("id", "kind", "lvl", "topic", "title", "prompt", "explain")}
    item["inputs"] = shown
    if p["kind"] == "plan":
        n, plan = plan_info(p["code"], env, p.get("nobcast"), p.get("count"))
        item.update(code=p["code"], answer=n, plan=plan, nobcast=bool(p.get("nobcast")))
        if n > 3: errors.append(f"{p['id']}: {n} exchanges, options only go to 3")
    elif p["kind"] == "out":
        good = result(p["code"], env, p.get("ordered"))
        opts = [{"res": good, "ok": 1}]
        for code, why in p["wrong"]:
            r = result(code, env, p.get("ordered"))
            if any(same(r, o["res"], p.get("ordered")) for o in opts):
                errors.append(f"{p['id']}: wrong option gives the same output as another option: {code[:70]}")
                continue
            opts.append({"res": r, "ok": 0, "why": why})
        if "err" in good and not p.get("error_ok"): pass
        item.update(code=p["code"], opts=opts, ordered=bool(p.get("ordered")))
        if len(opts) < 3: errors.append(f"{p['id']}: needs 3+ distinct options, has {len(opts)}")
    elif p["kind"] == "code":
        good = result(p["code"], env, p.get("ordered"))
        if "err" in good: errors.append(f"{p['id']}: the correct code errors: {good['err']}")
        opts = [{"code": p["code"], "ok": 1}]
        for code, why in p["wrong"]:
            r = result(code, env, p.get("ordered"))
            if same(r, good, p.get("ordered")): errors.append(f"{p['id']}: a wrong option produces the target: {code[:70]}")
            opts.append({"code": code, "ok": 0, "why": why, "res": r})
        item.update(target=good, opts=opts, ordered=bool(p.get("ordered")))
    out.append(item)
    print(f"ok  {p['id']:28} {p['kind']}", flush=True)

if errors:
    print("\n".join("ERROR " + e for e in errors)); sys.exit(1)

js = ("// Generated by tools/spark_lab/build.py from tools/spark_lab/puzzles.py. Every output was produced by\n"
      "// PySpark " + spark.version + " (ANSI mode off, AQE off for plans). Don't edit by hand: edit puzzles.py and rebuild.\n"
      "window.SPARKLAB = " + json.dumps({"version": spark.version, "P": out}, ensure_ascii=False, separators=(",", ":")) + ";\n")
if "--check" in sys.argv:
    cur = open(OUT, encoding="utf8").read() if os.path.exists(OUT) else ""
    if cur != js: print("spark-lab-data.js is out of date: run python3 tools/spark_lab/build.py"); sys.exit(1)
    print("spark-lab-data.js is up to date")
else:
    open(OUT, "w", encoding="utf8").write(js)
    print(f"wrote {OUT}: {len(out)} puzzles")

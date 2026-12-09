# Publishing Dagdeep on Google Search and Google Play

Everything the code can do is already in the repo. This file lists the steps only you can do (accounts, keys, payments).

---

## Part 1 · Google Search

### What the build already does

The app runs on `#` routes, and Google treats those as one page. So on every deploy, `tools/build-site.sh` also pre-renders plain HTML pages that Google can crawl:

| URL | What it is |
|---|---|
| `/learn/` · `/learn/<topic>/` · `/learn/<topic>/<concept>/` | 26 topics and 358 concepts, each with the in-depth notes, an analogy, a work story, an example and common mistakes |
| `/detective/` · `/detective/<case>/` | The SQL Detective cases (story and clues, no answers) |
| `/spark-lab/` · `/spark-lab/<puzzle>/` | Every Spark Lab puzzle, with the answer behind a "Show" toggle |
| `/flows/<flow>/` | The data-flow walkthroughs as text |
| `/daily/` · `/privacy/` · `/404.html` | Landing page, privacy policy (needed for Play) and a not-found page |
| `/sitemap.xml` · `/robots.txt` | All ~450 URLs, and a robots file that points at the sitemap |

Each page has a title, a meta description, a canonical URL, Open Graph tags and schema.org JSON-LD (LearningResource, Course, BreadcrumbList). Each page also links into the matching part of the game.

### Your steps

1. **(Recommended) Use a custom domain**, such as `dagdeep.dev`. It ranks and shares better than `github.io/Dagdeep`, and Part 2 needs it.
   - Buy the domain.
   - Add a `CNAME` file containing just the domain to the repo root. The build copies it automatically.
   - In GitHub, go to **Settings → Pages → Custom domain**, enter the domain, and turn on **Enforce HTTPS**.
   - At your DNS provider, add the records GitHub shows you.
2. **Add the site to [Google Search Console](https://search.google.com/search-console)**:
   - With a custom domain, choose the **Domain** property and verify it with a DNS TXT record.
   - Without one, choose **URL prefix** and enter `https://vivek-kurisetti.github.io/Dagdeep/`. Verify it in one of two ways:
     - **HTML file:** download Google's file (named like `google1234abcd.html`) and commit it to the repo root. The build copies `google*.html`.
     - **Meta tag:** add a repository variable named `GOOGLE_SITE_VERIFICATION` (**Settings → Secrets and variables → Actions → Variables**) holding only the `content` value. The workflow injects the meta tag.
3. **Submit the sitemap:** in Search Console, go to **Sitemaps** and enter `sitemap.xml`.
4. **Request indexing** for a few key pages using **URL inspection → Request indexing**: `/`, `/learn/`, `/detective/`, `/spark-lab/`.
5. **Wait and watch.** Indexing usually takes days to a few weeks. Check the **Pages** report for errors.

These help it rank:
- Share links to the topic pages (LinkedIn, Reddit r/dataengineering, dev.to).
- Link to the site from your GitHub profile README and your portfolio.

---

## Part 2 · Google Play (Trusted Web Activity)

The Play app is a thin Android wrapper, a **Trusted Web Activity**, that opens the live site full-screen. Every website deploy updates the app instantly. You only rebuild the Android package to change its icon, name or version.

### Before you start

- **A Play Console developer account.** The fee is one-time.
  - If your personal account was created after 13 Nov 2023, Google requires a **closed test with at least 12 testers, opted in for 14 days in a row**, before you can apply for production. Plan about 3 weeks for this.
  - Organization accounts are exempt, but they need a D-U-N-S number.
- **The site at the root of a domain.** Android verifies the app by fetching `https://<host>/.well-known/assetlinks.json`, which has to be at the *domain root*.
  - With a custom domain (Part 1, step 1) this just works: the build publishes `twa/assetlinks.json` to `/.well-known/` once it holds a real fingerprint.
  - On `vivek-kurisetti.github.io/Dagdeep` the file would have to live in a separate repo named `vivek-kurisetti.github.io`. The custom domain is simpler.
- **Tools:** Node 18+, plus JDK 17 and the Android SDK. Bubblewrap offers to install the last two for you.

### Build the Android package

```bash
npm i -g @bubblewrap/cli
cd twa
# 1. Put your domain into the template (replace dagdeep.dev):
sed -i 's/REPLACE_WITH_HOST/dagdeep.dev/g' twa-manifest.json
# 2. Generate the Android project from it, then build a signed App Bundle:
bubblewrap init --manifest https://dagdeep.dev/manifest.webmanifest   # accept the values from twa-manifest.json; it creates android.keystore
bubblewrap build                                                     # → app-release-bundle.aab (+ a test APK)
```

- **Keep `twa/android.keystore` and its passwords safe and private.** They are git-ignored, so back them up somewhere else.
- **If you stay on github.io**, use `/Dagdeep/?source=twa#play` as the `startUrl`.

### Link the app to the site

1. In Play Console, create the app. Upload the `.aab` to the **Closed testing** track; that turns on **Play App Signing**.
2. Go to **Test and release → App integrity → App signing** and copy the **SHA-256 certificate fingerprint** of the *app signing key*.
3. In `twa/assetlinks.json`, replace `REPLACE_WITH_PLAY_APP_SIGNING_SHA256` with that fingerprint. Commit and push.
   - You can add the upload key's fingerprint as a second item in the list, so local test builds also open without the URL bar.
4. Check it: open `https://<host>/.well-known/assetlinks.json`, then install the test APK. It should open with **no browser address bar**. If you see an address bar, the fingerprint or host is wrong.

### Store listing (ready-made)

All graphics are in `store/`. To regenerate them, run `node tools/store-assets.mjs _site`.

| Field | Value |
|---|---|
| App name (≤30) | `Dagdeep: Learn Data & AI Eng` |
| Short description (≤80) | `Solve SQL mysteries, predict PySpark output and prep for data interviews daily.` |
| App icon | `store/icon-512.png` |
| Feature graphic | `store/feature-graphic.png` (1024×500) |
| Phone screenshots | `store/phone-1-home.png` … `phone-6-flow.png` (1080×2160) |
| Tablet screenshots | `store/tablet-*.png` (1920×1200) |
| Category | Education |
| Contact email | your email |
| Privacy policy | `https://<host>/privacy/` |

**Full description:**

> Learn data and AI engineering by playing, not by reading slides.
>
> 🕵️ SQL Detective: solve story cases (midnight refunds, vanishing rows, a coupon fraud ring, a ghost merchant) by writing real SQL against a database that runs right on your phone.
>
> ⚡ Spark Lab: 40+ PySpark puzzles. Predict the output, pick the right code, count the shuffles. Every answer was produced by real Spark, so the NULLs, ties and surprises are real.
>
> 🔥 Daily interview prep: a new problem every morning, and never the same kind twice in a row: SQL with hidden test data, design decisions, bug hunts, estimates and written answers. Keep your streak, hit your daily goals and earn streak freezes.
>
> 📘 26 topics, 358 concepts: Spark, Kafka, Debezium, Iceberg, Redshift, Snowflake, Databricks, dbt, Postgres, MySQL, Cassandra, MongoDB, LLMs, RAG, LangChain, LangGraph, agents, MCP, AI security and fine-tuning. Each concept comes with an in-depth explanation, a real-life analogy, a story from the job, an example and the common mistakes.
>
> 💼 Work simulator: on-call incidents, PR reviews, log hunts, tuning tasks and postmortems.
>
> 🎤 Mock interviews and system-design rounds with model answers.
>
> 🔀 Animated data flows: watch what really happens inside Spark, Postgres, MySQL, Redshift and Iceberg on every read and write.
>
> Free, no ads. Works without an account. Sign in with Google to sync progress across devices.

### Play Console forms

- **Data safety.** These answers match `/privacy/`:
  - *Collected:* name, email address and user IDs (when signing in with Google), used for account management. App activity (progress), used for app functionality. Crash logs, used for diagnostics.
  - *Shared:* none.
  - *Encrypted in transit:* yes.
  - *Users can request deletion:* yes, via the privacy page.
- **Content rating:** questionnaire, category *Reference, news, or educational*. No violence or user-generated content, so it should come out as Everyone or PEGI 3.
- **Target audience:** 18+, or 13+. Not designed for children.
- **Ads:** no.
- **App access:** everything works without signing in. Say so, so reviewers don't need test credentials.

### Releasing

1. **Closed test:**
   - Add at least 12 testers by email or with a Google Group.
   - Send them the opt-in link and ask them to actually open the app over the 14 days.
2. **After 14 days, apply for production access** and answer the questions about your test.
3. **Promote the release to Production.**
4. **For later Android-side changes:** bump `appVersionCode` in `twa/twa-manifest.json`, run `bubblewrap update && bubblewrap build`, and upload the new `.aab`.
   - Content changes never need this: they ship with the website.

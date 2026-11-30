# Dagdeep AI grader (optional)

Grades "✍️ Explain it" daily answers with Claude. Without it, the site uses the keyword check, so nothing breaks if this isn't deployed.

**Needs:** Firebase **Blaze** (pay-as-you-go) plan, the Firebase CLI, and an Anthropic API key.

```bash
npm i -g firebase-tools
cd functions && npm install && npm run sync     # regenerates problems.json from ../daily-data.js
firebase login
firebase use dagdeep
firebase functions:secrets:set ANTHROPIC_API_KEY   # paste the key; it's stored in Secret Manager
firebase deploy --only functions,firestore:rules
```

Then put the printed URL (e.g. `https://asia-south1-dagdeep.cloudfunctions.net/grade`) in `firebase-config.js` as `window.DAGDEEP_GRADER_URL` and push.

Safety: only signed-in users, only known problems (no free-form prompts), 20 gradings per user per day, answers treated as untrusted text, max 3 instances. Set a budget alert in Google Cloud Billing and a spend limit in the Anthropic console.

Run `npm run sync` again whenever you add "write" problems to `daily-data.js`.

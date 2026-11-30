// Copies the "Explain it" problems from ../daily-data.js into problems.json, so the grader only
// grades known questions with their reference answers (clients can't send their own prompts).
import fs from "node:fs";
globalThis.window = {};
new Function(fs.readFileSync(new URL("../daily-data.js", import.meta.url), "utf8"))();
const out = {};
for (const [id, p] of Object.entries(window.DAILY.P)) if (p.t === "write")
  out[id] = {title: p.title, prompt: p.prompt, model: p.model, points: p.keys.map(k => k[0])};
fs.writeFileSync(new URL("./problems.json", import.meta.url), JSON.stringify(out, null, 1));
console.log(`problems.json: ${Object.keys(out).length} write problems`);

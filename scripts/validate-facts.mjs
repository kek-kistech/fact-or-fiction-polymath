// Validates src/data/facts.json (and any extra pack files passed as arguments).
// Usage: node scripts/validate-facts.mjs [path/to/pack.json ...]
import { readFileSync, existsSync } from "node:fs";

const DISCIPLINES = ["Science", "History", "Mathematics", "Geography", "Literature", "Technology", "Philosophy", "Economics", "Art History", "Psychology"];
const files = process.argv.slice(2).length ? process.argv.slice(2) : ["src/data/facts.json"];
let errors = 0;
const ids = new Set();
const statements = new Set();
const fail = (msg) => {
  errors++;
  console.error("✗", msg);
};

for (const file of files) {
  const facts = JSON.parse(readFileSync(file, "utf8"));
  if (!Array.isArray(facts)) fail(`${file}: must be a JSON array`);
  for (const f of facts) {
    const where = `${file} ${f.id ?? "(no id)"}`;
    if (!/^[a-z]{3}-\d{3}$/.test(f.id ?? "")) fail(`${where}: id must look like "sci-001"`);
    if (ids.has(f.id)) fail(`${where}: duplicate id`);
    ids.add(f.id);
    if (!DISCIPLINES.includes(f.discipline)) fail(`${where}: unknown discipline "${f.discipline}"`);
    if (![1, 2, 3].includes(f.difficulty)) fail(`${where}: difficulty must be 1, 2 or 3`);
    if (typeof f.isFact !== "boolean") fail(`${where}: isFact must be true/false`);
    if (typeof f.statement !== "string" || f.statement.length < 15 || f.statement.length > 160) fail(`${where}: statement should be 15–160 chars`);
    if (f.statement?.trim().endsWith("?")) fail(`${where}: statement must be a claim, not a question`);
    if (statements.has(f.statement?.toLowerCase())) fail(`${where}: duplicate statement`);
    statements.add(f.statement?.toLowerCase());
    if (typeof f.explanation !== "string" || f.explanation.length < 30 || f.explanation.length > 320) fail(`${where}: explanation should be 30–320 chars`);
    if (!f.image && !f.motif) fail(`${where}: needs an image or a motif`);
    if (f.image && !existsSync(`public/cards/${f.image}.webp`)) fail(`${where}: missing public/cards/${f.image}.webp`);
  }
  console.log(`${file}: ${facts.length} facts checked`);
}
if (errors) {
  console.error(`\n${errors} problem(s) found`);
  process.exit(1);
}
console.log("All facts valid ✓");

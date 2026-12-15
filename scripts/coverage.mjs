// Acceptance check 1: every icon name IX imports must exist in this library.
// Usage: node scripts/coverage.mjs [--scope product|all]   (exit 1 if anything is missing)
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const manifest = JSON.parse(readFileSync(join(ROOT, "packages/iqons/manifest.json"), "utf8"));
const required = JSON.parse(readFileSync(join(ROOT, "coverage/ix-required.json"), "utf8")).icons;

const scopeArg = process.argv.indexOf("--scope");
const scope = scopeArg > -1 ? process.argv[scopeArg + 1] : "all";
const wanted = required.filter((r) => scope === "all" || r.scope === scope);

// An icon covers its own name and any Phosphor names it declares in "replaces".
const have = new Map();
const renames = [];
for (const i of manifest.icons) {
  have.set(i.name, i);
  for (const r of i.replaces ?? []) { if (r !== i.name) renames.push([r, i.name]); have.set(r, i); }
}
const missing = wanted.filter((r) => !have.has(r.name));
const incomplete = wanted
  .filter((r) => have.has(r.name))
  .filter((r) => !have.get(r.name).uniformWeights && !["fill", "duotone"].every((w) => have.get(r.name).weights.includes(w)));

const covered = wanted.length - missing.length;
console.log(`IX name coverage (${scope}): ${covered}/${wanted.length} (${((covered / wanted.length) * 100).toFixed(0)}%)`);
const usedRenames = renames.filter(([from]) => wanted.some((w) => w.name === from));
if (usedRenames.length) {
  console.log(`
Covered under a different name (needs a codemod in IX) (${usedRenames.length}):`);
  for (const [from, to] of usedRenames) console.log(`  ${from} -> ${to}`);
}
if (incomplete.length) console.log(`\nMissing fill/duotone weight (${incomplete.length}):\n  ${incomplete.map((r) => r.name).join(", ")}`);
if (missing.length) {
  console.log(`\nMissing (${missing.length}), most-used first:`);
  for (const r of missing) console.log(`  ${r.name.padEnd(28)} ${r.uses ? r.uses + " uses" : "lab/demos"}`);
  process.exit(1);
}

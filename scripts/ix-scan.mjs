// Rescans the IX repo for Phosphor icon imports and rewrites coverage/ix-required.json.
// Usage: node scripts/ix-scan.mjs [--ix <path to IX repo>] [--dry]
//   "product" = modules/, packages/, apps/; "lab-and-demos" = lab/ and anything under a demo(s) folder or story file.
// "uses" = identifier occurrences outside import statements (JSX tags, references), summed over product files.
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { ROOT, PHOSPHOR } from "./lib/naming.mjs";

const args = process.argv.slice(2);
const option = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : undefined);
const HOME = process.env.USERPROFILE ?? process.env.HOME ?? "";
const ixRoot = option("--ix") ?? join(HOME, "Projects/ix");
if (!existsSync(ixRoot)) { console.error(`IX repo not found at ${ixRoot}. Pass --ix <path>.`); process.exit(1); }

const SKIP = new Set(["node_modules", ".next", "dist", ".git", ".turbo", "coverage", "build"]);
const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const p = join(dir, name);
    const s = statSync(p);
    if (s.isDirectory()) walk(p);
    else if (/\.(tsx?|jsx?|mdx)$/.test(name) && !name.endsWith(".d.ts")) files.push(p);
  }
})(ixRoot);

const scopeOf = (rel) => (/^lab\//.test(rel) || /(^|\/)demos?\//.test(rel) || /\.stories\./.test(rel) ? "lab-and-demos" : "product");
const IMPORT = /import\s+(?:type\s+)?\{([^}]*)\}\s*from\s*["']@phosphor-icons\/react(?:\/[^"']*)?["']/g;

const found = new Map(); // phosphor name -> { product: n, lab: n, local names }
for (const file of files) {
  const src = readFileSync(file, "utf8");
  if (!src.includes("@phosphor-icons/react")) continue;
  const rel = relative(ixRoot, file).split(sep).join("/");
  const scope = scopeOf(rel);
  const body = src.replace(IMPORT, "");
  for (const m of src.matchAll(IMPORT)) {
    for (const part of m[1].split(",")) {
      const spec = part.trim().replace(/^type\s+/, "");
      if (!spec) continue;
      const [imported, local = imported] = spec.split(/\s+as\s+/).map((s) => s.trim());
      const name = imported.replace(/Icon$/, "");
      if (!PHOSPHOR.has(name + "Icon") && !PHOSPHOR.has(name)) continue;
      const key = name;
      const uses = [...body.matchAll(new RegExp(`\\b${local}\\b`, "g"))].length;
      const e = found.get(key) ?? { product: 0, lab: 0, name };
      e[scope === "product" ? "product" : "lab"] += uses;
      found.set(key, e);
    }
  }
}

const icons = [...found.values()]
  .map((e) => ({
    name: e.name + "Icon",
    phosphor: e.name,
    uses: e.product,
    scope: e.product > 0 ? "product" : "lab-and-demos",
  }))
  .sort((a, b) => b.uses - a.uses || a.name.localeCompare(b.name));

const old = existsSync(join(ROOT, "coverage/ix-required.json")) ? JSON.parse(readFileSync(join(ROOT, "coverage/ix-required.json"), "utf8")).icons : [];
const oldNames = new Set(old.map((i) => i.name));
const newNames = new Set(icons.map((i) => i.name));
const added = icons.filter((i) => !oldNames.has(i.name));
const dropped = old.filter((i) => !newNames.has(i.name));

console.log(`Scanned ${files.length} files in ${ixRoot}`);
console.log(`${icons.length} icons (${icons.filter((i) => i.scope === "product").length} product), was ${old.length} (${old.filter((i) => i.scope === "product").length} product)`);
if (added.length) console.log(`New: ${added.map((i) => `${i.name} (${i.uses})`).join(", ")}`);
if (dropped.length) console.log(`No longer imported: ${dropped.map((i) => i.name).join(", ")}`);

if (args.includes("--dry")) process.exit(0);
const date = new Date().toISOString().slice(0, 10);
writeFileSync(join(ROOT, "coverage/ix-required.json"), JSON.stringify({ source: `scripts/ix-scan.mjs on ${ixRoot} (${date})`, icons }, null, 2) + "\n");
console.log("Wrote coverage/ix-required.json");

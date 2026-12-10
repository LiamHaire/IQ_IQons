// Imports icons exported as <Category>/<IconName>/{Outline,Fill,Duotone}.svg into icons/<Category>/<kebab-name>-<variant>.svg.
// The category folder name is only used to group and search icons in the browser; it never affects icon names or exports.
//
//   npm run import -- "C:\path\to\Layout"            one category folder (category = folder name)
//   npm run import -- "C:\path\to\Icons"             a folder of category folders
//   npm run import -- "C:\path\to\Layout" --category "Layout"   override the category name
//   add --dry-run to preview
//
// Colours are rewritten on import: every fill/stroke becomes currentColor, and duotone backing shapes get fill
// currentColor at 20% opacity (with any stroke currentColor at full opacity).

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { basename, join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { WEIGHT_FILES, normaliseColours } from "./lib/svg.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ICONS_DIR = join(ROOT, "icons");

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const source = args.find((a, i) => !a.startsWith("--") && args[i - 1] !== "--category");
const dryRun = flag("--dry-run");
if (!source) {
  console.error('Usage: npm run import -- "<folder>" [--category Name] [--dry-run]');
  process.exit(1);
}

export const toKebab = (s) =>
  s
    .replace(/(?<=.)Icon$/, "")
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1-$2")
    .replace(/[\s_]+/g, "-")
    .toLowerCase();

const dirs = (p) => readdirSync(p).filter((n) => statSync(join(p, n)).isDirectory());
const svgs = (p) => readdirSync(p).filter((n) => n.toLowerCase().endsWith(".svg"));
const isCategoryDir = (p) => dirs(p).some((d) => svgs(join(p, d)).length > 0);

const root = resolve(source);
if (!existsSync(root)) { console.error(`Not found: ${root}`); process.exit(1); }

const categories = isCategoryDir(root)
  ? [{ name: option("--category") ?? basename(root), dir: root }]
  : dirs(root).filter((d) => isCategoryDir(join(root, d))).map((d) => ({ name: d, dir: join(root, d) }));
if (!categories.length) { console.error(`No icon folders (containing .svg files) found in ${root}`); process.exit(1); }

const errors = [];
let copied = 0;
let stubs = 0;
let recoloured = 0;

for (const { name: category, dir } of categories) {
  const seen = new Map();
  for (const iconDir of dirs(dir).sort()) {
    const id = toKebab(iconDir);
    if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(id)) { errors.push(`${category}/${iconDir}: "${id}" is not a valid kebab-case name`); continue; }
    if (seen.has(id)) { errors.push(`${category}: "${iconDir}" and "${seen.get(id)}" both become "${id}"`); continue; }
    seen.set(id, iconDir);

    const target = join(ICONS_DIR, category);
    const elsewhere = existsSync(ICONS_DIR) && dirs(ICONS_DIR).find((c) => c !== category && existsSync(join(ICONS_DIR, c, `${id}.json`)));
    if (elsewhere) { errors.push(`${category}/${iconDir}: "${id}" already exists in category ${elsewhere}`); continue; }

    const files = svgs(join(dir, iconDir));
    for (const file of files) {
      const variant = file.slice(0, -4).toLowerCase();
      if (!(variant in WEIGHT_FILES)) { console.warn(`  ! ${category}/${iconDir}/${file}: unknown variant "${variant}", skipped`); continue; }
      const { svg, changes } = normaliseColours(readFileSync(join(dir, iconDir, file), "utf8"), variant);
      if (changes.length) recoloured++;
      if (!dryRun) { mkdirSync(target, { recursive: true }); writeFileSync(join(target, `${id}-${variant}.svg`), svg); }
      copied++;
    }
    const sidecar = join(target, `${id}.json`);
    if (!existsSync(sidecar)) {
      const words = id.split("-");
      if (!dryRun) writeFileSync(sidecar, JSON.stringify({ description: "", keywords: words, aliases: [] }, null, 2) + "\n");
      stubs++;
    }
    console.log(`  ${category}/${iconDir} -> ${id}  (${files.map((f) => f.slice(0, -4)).join(", ")})`);
  }
}

if (errors.length) { console.error(`\n${errors.length} error(s):\n` + errors.map((e) => `  ✗ ${e}`).join("\n")); process.exit(1); }
console.log(`\n${dryRun ? "[dry run] Would copy" : "Copied"} ${copied} SVG(s) across ${categories.length} categor${categories.length === 1 ? "y" : "ies"}; ${stubs} new sidecar stub(s); ${recoloured} recoloured to currentColor.`);
if (!dryRun) console.log("Next: add aliases/synonyms to the new <name>.json sidecars, then run npm run generate.");

// Reads icons/<Category>/<name>-<variant>.svg and generates:
//   packages/iqons/src/generated/*.tsx + index.ts   (gitignored)
//   packages/iqons/manifest.json                    (committed)
// and, from animated/<name>/ (svgs + <name>.css), packages/iqons/src/generated/animated/*.tsx for @iq/iqons/animated.
// Exits 1 on errors (bad SVG, missing regular weight, name clashes). Warnings never fail the run.

import { readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { parseIconSvg, serializeNodes, toComponentName, WEIGHT_FILES } from "./lib/svg.mjs";
import { animatedComponentSource, readAnimatedIcons } from "./lib/animated.mjs";
import { differingWeights } from "./lib/weights.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ICONS_DIR = join(ROOT, "icons");
const ANIMATED_DIR = join(ROOT, "animated");
const OUT_DIR = join(ROOT, "packages/iqons/src/generated");
const MANIFEST = join(ROOT, "packages/iqons/manifest.json");

const PHOSPHOR = new Set(JSON.parse(readFileSync(join(ROOT, "coverage/phosphor-names.json"), "utf8")).names);
const errors = [];
const warnings = [];
const err = (file, msg) => errors.push(`${file}: ${msg}`);
const warn = (file, msg) => warnings.push(`${file}: ${msg}`);

const FILE_RE = new RegExp(`^(.+)-(${Object.keys(WEIGHT_FILES).join("|")})\\.svg$`);
const WEIGHT_ORDER = ["thin", "light", "regular", "bold", "fill", "duotone"];

const icons = new Map(); // id -> { id, category, weights: {weight: {nodes, file}}, sidecar }

for (const category of readdirSync(ICONS_DIR).sort()) {
  const catDir = join(ICONS_DIR, category);
  if (!statSync(catDir).isDirectory()) continue;
  for (const file of readdirSync(catDir).sort()) {
    const rel = `icons/${category}/${file}`;
    if (file.endsWith(".json")) continue;
    if (!file.endsWith(".svg")) { warn(rel, "ignored (not an .svg)"); continue; }
    const m = file.match(FILE_RE);
    if (!m) { warn(rel, `ignored: expected <name>-<${Object.keys(WEIGHT_FILES).join("|")}>.svg`); continue; }
    const [, id, variant] = m;
    if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(id)) { err(rel, `name "${id}" must be kebab-case (a-z, 0-9, hyphens)`); continue; }
    const weight = WEIGHT_FILES[variant];

    let entry = icons.get(id);
    if (entry && entry.category !== category) { err(rel, `"${id}" already exists in category ${entry.category}`); continue; }
    if (!entry) {
      entry = { id, category, weights: {}, sidecar: readSidecar(catDir, id, rel) };
      icons.set(id, entry);
    }
    if (entry.weights[weight]) { err(rel, `duplicate ${weight} weight (${variant} and another file map to it)`); continue; }

    const result = parseIconSvg(readFileSync(join(catDir, file), "utf8"));
    result.errors.forEach((e) => err(rel, e));
    result.warnings.forEach((w) => warn(rel, w));
    if (!result.errors.length) entry.weights[weight] = { nodes: result.nodes, duotoneOpacity: result.hasOpacity };
  }
}

function readSidecar(dir, id, rel) {
  const p = join(dir, `${id}.json`);
  if (!existsSync(p)) return {};
  try { return JSON.parse(readFileSync(p, "utf8")); }
  catch (e) { err(rel, `invalid sidecar ${id}.json: ${e.message}`); return {}; }
}

const names = new Map();
for (const entry of icons.values()) {
  entry.name = toComponentName(entry.id);
  if (names.has(entry.name)) err(entry.id, `component name ${entry.name} also produced by ${names.get(entry.name)}`);
  names.set(entry.name, entry.id);
  const label = `${entry.category}/${entry.id}`;
  const replaces = entry.sidecar.replaces ?? [];
  for (const r of replaces) if (!PHOSPHOR.has(r)) err(label, `replaces "${r}", which is not a Phosphor 2.1.10 name`);
  if (!PHOSPHOR.has(entry.name) && !entry.name.startsWith("Iqon") && !replaces.length) {
    warn(label, `${entry.name} is not a Phosphor 2.1.10 name. Add "replaces": ["<PhosphorName>Icon"] to its sidecar if it stands in for a Phosphor icon, or use an Iqon prefix for a new glyph (spec section 4)`);
  }
  if (!entry.weights.regular) err(label, "missing regular weight (add <name>-outline.svg or <name>-regular.svg)");
  entry.uniform = entry.sidecar.uniformWeights === true;
  if (entry.uniform) {
    // Deliberately one drawing at every weight: no missing-weight or duotone warnings, but the claim must be true.
    for (const w of differingWeights(entry.weights)) err(label, `"uniformWeights" is set but the ${w} weight differs from regular; draw it the same or remove the flag`);
  } else {
    if (!entry.weights.fill) warn(label, "no fill weight (falls back to regular)");
    if (!entry.weights.duotone) warn(label, "no duotone weight (falls back to regular)");
    else if (!entry.weights.duotone.duotoneOpacity) warn(label, "duotone has no element with opacity (expected a background layer at opacity 0.2)");
  }
}

const animated = readAnimatedIcons(ANIMATED_DIR);
animated.errors.forEach((e) => errors.push(e));

if (errors.length) {
  console.error(`\n${errors.length} error(s):\n` + errors.map((e) => `  ✗ ${e}`).join("\n"));
  if (warnings.length) console.error(`\n${warnings.length} warning(s):\n` + warnings.map((w) => `  ! ${w}`).join("\n"));
  process.exit(1);
}

rmSync(OUT_DIR, { recursive: true, force: true });
mkdirSync(OUT_DIR, { recursive: true });

// The weights an icon is actually drawn in. A uniform icon is drawn once, as regular: every other weight falls back to
// it (identical by definition), so emitting copies would only add bytes. The manifest flags it with uniformWeights.
const drawnWeights = (icon) => (icon.uniform ? ["regular"] : WEIGHT_ORDER.filter((w) => icon.weights[w]));

const sorted = [...icons.values()].sort((a, b) => a.name.localeCompare(b.name));
const barrel = [];
for (const icon of sorted) {
  const weightBlocks = drawnWeights(icon).map(
    (w) => `  ${w}: (\n    <>\n${serializeNodes(icon.weights[w].nodes, 3)}\n    </>\n  ),`,
  );
  writeFileSync(
    join(OUT_DIR, `${icon.name}.tsx`),
    `// Generated by scripts/generate.mjs from icons/${icon.category}/${icon.id}-*.svg. Do not edit.
import { createIcon } from "../create-icon.js";
import type { Icon } from "../types.js";

export const ${icon.name}: Icon = createIcon("${icon.name}", {
${weightBlocks.join("\n")}
});
`,
  );
  barrel.push(`export { ${icon.name} } from "./${icon.name}.js";`);
}
writeFileSync(join(OUT_DIR, "index.ts"), `// Generated by scripts/generate.mjs. Do not edit.\n${barrel.join("\n")}\n`);

// Animated components live in their own entry point (@iq/iqons/animated) so the static icon exports stay exactly the manifest.
mkdirSync(join(OUT_DIR, "animated"), { recursive: true });
const animatedBarrel = [];
for (const icon of animated.icons) {
  writeFileSync(join(OUT_DIR, "animated", `${icon.name}.tsx`), animatedComponentSource(icon, WEIGHT_ORDER));
  animatedBarrel.push(`export { ${icon.name} } from "./${icon.name}.js";`);
}
writeFileSync(join(OUT_DIR, "animated", "index.ts"), `// Generated by scripts/generate.mjs. Do not edit.\n${animatedBarrel.join("\n") || "export {};"}\n`);

const manifest = {
  count: sorted.length,
  weights: WEIGHT_ORDER,
  icons: sorted.map((i) => ({
    name: i.name,
    id: i.id,
    category: i.category,
    weights: drawnWeights(i),
    ...(i.uniform ? { uniformWeights: true } : {}),
    description: i.sidecar.description ?? "",
    keywords: i.sidecar.keywords ?? [],
    aliases: i.sidecar.aliases ?? [],
    replaces: i.sidecar.replaces ?? [],
  })),
};
writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + "\n");

if (warnings.length) console.warn(`${warnings.length} warning(s):\n` + warnings.map((w) => `  ! ${w}`).join("\n"));
console.log(`Generated ${sorted.length} icon(s) from ${icons.size ? "icons/" : "nothing"}.`);
if (animated.icons.length) console.log(`Generated ${animated.icons.length} animated icon(s) from animated/.`);

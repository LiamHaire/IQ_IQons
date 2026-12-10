// Compares IQons names with Phosphor and with what IQ (IX) imports, and says what to change.
//
//   npm run naming                              every icon
//   npm run naming -- --category "Navigation"   only icons in one category (use after each upload)
//   npm run naming:visual [-- --category "X"]   same comparison as an HTML page with the artwork side by side
//
// Reads packages/iqons/manifest.json (run npm run generate first), coverage/phosphor-names.json and
// coverage/ix-required.json. Read-only: it never edits sidecars.

import { manifest, required, requiredByName, coveredBy, candidates, classify, toPascal, synonymName, CONCEPT_NOTES } from "./lib/naming.mjs";

const args = process.argv.slice(2);
const category = args.includes("--category") ? args[args.indexOf("--category") + 1] : null;

const fmtCand = (c) => {
  const ix = requiredByName.get(c.name);
  const taken = coveredBy.get(c.name);
  const bits = [];
  if (c.why.startsWith("alias") && !ix) bits.push("weak: alias only, IQ does not use it");
  if (ix) bits.push(`IQ uses it ${ix.uses ?? 0}x`);
  if (taken) bits.push(`already covered by ${taken.id}`);
  return `${c.name} (${c.why}${bits.length ? "; " + bits.join(", ") : ""})`;
};

const scoped = manifest.filter((i) => !category || i.category === category);
if (!scoped.length) { console.error(`No icons in category "${category}".`); process.exit(1); }
const { exact, mapped, decide, spelling } = classify(scoped);

const title = category ? `Naming report: ${category}` : "Naming report: all icons";
console.log(`${title}\n${"=".repeat(title.length)}`);
console.log(`${scoped.length} icons: ${exact.length} share a Phosphor name, ${mapped.length} declare "replaces", ${decide.length} need a decision.\n`);

console.log(`1. NEEDS A DECISION (${decide.length}): name is not a Phosphor name and has no "replaces"`);
console.log("   Either add \"replaces\": [\"<PhosphorName>Icon\"] (IQ keeps its import working) or rename to an Iqon-prefixed name.\n");
for (const i of decide) {
  const c = candidates(i);
  const own = requiredByName.get(i.name);
  console.log(`   ${i.name}${own ? `  [IQ already imports this name, ${own.uses ?? 0}x]` : ""}`);
  if (c.length) c.forEach((x, n) => console.log(`     ${n === 0 ? "best guess" : "or        "}: ${fmtCand(x)}`));
  else console.log("     no Phosphor match found: genuinely new glyph? use the Iqon prefix");
}

console.log(`\n2. SHARES A PHOSPHOR NAME (${exact.length}): IQ's import will resolve to this icon, so confirm the concept matches`);
for (const i of exact) {
  const ix = requiredByName.get(i.name);
  console.log(`   ${i.name.padEnd(30)} ${ix ? `IQ uses it ${ix.uses ?? 0}x (${ix.scope})` : "not used by IQ"}  - ${i.description}`);
  if (CONCEPT_NOTES[i.name]) console.log(`     ! ${CONCEPT_NOTES[i.name]}`);
}

console.log(`\n3. ALREADY MAPPED (${mapped.length})`);
for (const i of mapped) console.log(`   ${i.name.padEnd(30)} replaces ${i.replaces.join(", ")}`);

if (spelling.length) {
  console.log(`\n4. SPELLING: Phosphor uses American English (${spelling.length})`);
  for (const [i, us] of spelling) console.log(`   ${i.id}: Phosphor spelling would be "...${us}..." (decide: keep British name + alias, or rename)`);
}

// IQ needs that nothing covers yet, where an icon in this scope matches by alias or synonym swap.
const unmet = required.filter((r) => r.scope === "product" && !coveredBy.has(r.name));
const hints = [];
for (const r of unmet) {
  const match = scoped.find((i) => (i.aliases ?? []).some((a) => toPascal(a) === r.name) || synonymName(i.id) === r.name);
  if (match) hints.push([r, match]);
}
console.log(`\n${spelling.length ? 5 : 4}. IQ NEEDS THAT THIS ${category ? "CATEGORY" : "SET"} MIGHT COVER (${hints.length} of ${unmet.length} uncovered IQ icons)`);
if (!hints.length) console.log("   none");
for (const [r, i] of hints) console.log(`   ${r.name.padEnd(28)} ${String(r.uses ?? 0).padStart(3)}x  <-  ${i.id}`);
console.log(`\nIQ product icons covered so far: ${required.filter((r) => r.scope === "product" && coveredBy.has(r.name)).length}/${required.filter((r) => r.scope === "product").length}`);

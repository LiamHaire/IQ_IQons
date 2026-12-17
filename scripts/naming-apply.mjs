// Applies the choices saved by npm run naming:visual (coverage/naming-decisions.json) to the icon files.
//
//   npm run naming:apply -- --dry-run     show what would change
//   npm run naming:apply                  do it, then run npm run generate
//
// Rules:
//   accept a Phosphor name for an icon with a different name -> rename the icon to that name
//        (files icons/<Cat>/<id>-<weight>.svg and <id>.json). The old id is kept as an alias so search still finds it.
//        Optional "renameTo": "<kebab-id>" in the record picks a different new id; if that id is not a Phosphor name
//        the sidecar gets "replaces": ["<PhosphorName>Icon"] so IQ's existing import keeps resolving.
//   decline on an icon that has "replaces" -> remove the replaces mapping
//   anything else needs no file change (a decline on a "same-name" icon is reported for you to handle by hand)

import { existsSync, readFileSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT, PHOSPHOR, manifest, toKebab, toPascal } from "./lib/naming.mjs";
import { WEIGHT_FILES } from "./lib/svg.mjs";

const dryRun = process.argv.includes("--dry-run");
const FILE = join(ROOT, "coverage/naming-decisions.json");
const store = JSON.parse(readFileSync(FILE, "utf8"));
const byId = new Map(manifest.map((i) => [i.id, i]));
const ids = new Set(byId.keys());

const plan = [];
const notes = [];
const next = { ...store, decisions: { ...store.decisions } };

for (const [id, rec] of Object.entries(store.decisions)) {
  const icon = byId.get(id);
  if (!icon) { notes.push(`${id}: not in the manifest any more, skipped`); continue; }
  const dir = join(ROOT, "icons", icon.category);
  const sidecarPath = (x) => join(dir, `${x}.json`);

  // Accepting a Phosphor name the icon does not already have (and does not already replace) means rename it.
  // A consistency rename with no Phosphor name behind it (e.g. ChatNew -> ChatPlus) is a plain rename.
  if (rec.decision === "accept" && rec.renameTo && !rec.phosphor.length) {
    if (rec.renameTo === id) continue;
    if (ids.has(rec.renameTo)) { notes.push(`${id}: cannot rename to ${rec.renameTo}, that icon already exists`); continue; }
    plan.push({ type: "rename", id, target: rec.renameTo, dir, icon, phosphorName: null, rec });
    continue;
  }
  const phosphorName = rec.phosphor[0];
  const needsRename = rec.decision === "accept" && rec.phosphor.length === 1 && phosphorName !== icon.name && !(icon.replaces ?? []).includes(phosphorName);
  if (needsRename) {
    const target = rec.renameTo ?? toKebab(phosphorName);
    if (target === id) continue;
    if (ids.has(target) && target !== id) { notes.push(`${id}: cannot rename to ${target}, that icon already exists`); continue; }
    plan.push({ type: "rename", id, target, dir, icon, phosphorName, rec });
  } else if (rec.decision === "decline" && rec.kind === "mapped") {
    if ((icon.replaces ?? []).length) plan.push({ type: "unmap", id, sidecar: sidecarPath(id), icon });
    else next.decisions[id] = { ...rec, kind: "decide" };
  } else if (rec.decision === "decline" && rec.kind === "same-name") {
    notes.push(`${id}: declined but shares the Phosphor name ${icon.name}; rename it by hand or pick another name`);
  }
}

for (const p of plan) {
  if (p.type === "unmap") {
    console.log(`unmap   ${p.id}: remove replaces ${JSON.stringify(p.icon.replaces)}`);
    if (!dryRun) {
      const j = JSON.parse(readFileSync(p.sidecar, "utf8"));
      delete j.replaces;
      writeFileSync(p.sidecar, JSON.stringify(j, null, 2) + "\n");
      next.decisions[p.id] = { ...next.decisions[p.id], kind: "decide" };
    }
    continue;
  }
  const { id, target, dir, icon, phosphorName, rec } = p;
  const needsReplaces = !!phosphorName && !PHOSPHOR.has(toPascal(target));
  console.log(`rename  ${id} -> ${target}${needsReplaces ? `  (+ replaces ${phosphorName})` : ""}`);
  if (dryRun) continue;

  for (const w of Object.keys(WEIGHT_FILES)) {
    const from = join(dir, `${id}-${w}.svg`);
    if (existsSync(from)) renameSync(from, join(dir, `${target}-${w}.svg`));
  }
  const j = JSON.parse(readFileSync(join(dir, `${id}.json`), "utf8"));
  j.aliases = [...new Set([...(j.aliases ?? []).filter((a) => a !== target), id])];
  if (needsReplaces) j.replaces = [...new Set([...(j.replaces ?? []), phosphorName])];
  writeFileSync(join(dir, `${target}.json`), JSON.stringify(j, null, 2) + "\n");
  unlinkSync(join(dir, `${id}.json`));
  const { renameTo: _drop, ...kept } = rec;
  if (phosphorName) next.decisions[target] = { ...kept, iqons: toPascal(target), kind: needsReplaces ? "mapped" : "same-name" };
  delete next.decisions[id];
}

if (!dryRun) writeFileSync(FILE, JSON.stringify(next, null, 2) + "\n");
for (const n of notes) console.log(`note    ${n}`);
console.log(`\n${dryRun ? "[dry run] " : ""}${plan.length} change(s)${notes.length ? `, ${notes.length} note(s)` : ""}.${dryRun ? "" : " Now run: npm run generate"}`);

// Shared by scripts/naming.mjs (text report) and scripts/naming-visual.mjs (HTML comparison).
import { existsSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const read = (p) => JSON.parse(readFileSync(join(ROOT, p), "utf8"));

export const manifest = read("packages/iqons/manifest.json").icons;
export const PHOSPHOR = new Set(read("coverage/phosphor-names.json").names);
export const required = read("coverage/ix-required.json").icons;
export const requiredByName = new Map(required.map((r) => [r.name, r]));

// Visual matches found by eye (IQons id -> Phosphor names), offered as candidates on the naming page until accepted or declined.
export const suggestions = existsSync(join(ROOT, "coverage/naming-suggestions.json")) ? read("coverage/naming-suggestions.json").suggestions : {};

export const toKebab = (n) => n.replace(/Icon$/, "").replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
export const toPascal = (id) => id.split(/[\s-]+/).map((s) => s[0]?.toUpperCase() + s.slice(1)).join("") + "Icon";

// Which Phosphor names are already stood in for by an IQons icon (by exact name or "replaces").
export const coveredBy = new Map();
for (const i of manifest) {
  coveredBy.set(i.name, i);
  for (const r of i.replaces ?? []) coveredBy.set(r, i);
}

// IX Phosphor imports with no exact IQons icon, and the IQons icons built under another name that might be the same
// thing. Same matching as apps/browser/lib/coverage-match.ts (id, then alias, then keyword) but returns every match.
const PLAIN_MODIFIERS = new Set(["simple", "blank", "fill", "bold", "light", "thin", "duotone"]);
const slug = (s) => s.trim().toLowerCase().replace(/\s+/g, "-");
export function otherNameMatches(req) {
  if (coveredBy.has(req.name)) return [];
  const full = toKebab(req.name);
  const plain = full.split("-").filter((t) => !PLAIN_MODIFIERS.has(t)).join("-") || full;
  const wanted = new Set([full, plain]);
  const found = [];
  for (const i of manifest) {
    if (wanted.has(i.id)) found.push({ icon: i, via: "id", rank: 0 });
    else if ((i.aliases ?? []).some((a) => wanted.has(slug(a)))) found.push({ icon: i, via: "alias", rank: 1 });
    else if ((i.keywords ?? []).some((k) => wanted.has(slug(k)))) found.push({ icon: i, via: "keyword", rank: 2 });
  }
  return found.sort((a, b) => a.rank - b.rank || a.icon.id.length - b.icon.id.length);
}

// Phosphor words that IQons designers tend to spell differently.
export const SYNONYMS = { chevron: "caret", home: "house", ellipsis: "dots-three", minimise: "minus", minimize: "minus" };
export const AMERICAN = [[/ise$/, "ize"], [/isation$/, "ization"], [/^colour/, "color"], [/^grey/, "gray"], [/^centre/, "center"], [/^favourite/, "favorite"]];

// Phosphor names whose meaning differs from what the name suggests; shown when an IQons icon shares the name.
export const CONCEPT_NOTES = {
  ListIcon: "Phosphor List is the hamburger (three lines); a bulleted list is ListBullets. Check which this icon is.",
  PhoneIcon: "Phosphor Phone is a telephone handset; a smartphone is DeviceMobile. Check which this icon is.",
  ShareIcon: "Phosphor Share is a curved forward arrow; three connected nodes is ShareNetwork.",
  CopyIcon:"Phosphor Copy is two overlapping squares (like IQons duplicate); two stacked documents with lines is Files.",
  SubtractIcon:"Phosphor Subtract is the boolean shape-subtract icon (overlapping shapes); a minus sign is Minus.",
  SubtractSquareIcon: "Phosphor SubtractSquare is the boolean shape-subtract icon (overlapping squares); a minus in a square is MinusSquare.",
};

const tokens = (id) => id.split("-").flatMap((t) => (SYNONYMS[t] ?? t).split("-"));
const jaccard = (a, b) => {
  const A = new Set(a), B = new Set(b);
  const inter = [...A].filter((x) => B.has(x)).length;
  return inter / (A.size + B.size - inter);
};
const phosphorTokens = new Map([...PHOSPHOR].map((n) => [n, toKebab(n).split("-")]));

export const synonymName = (id) => toPascal(id.split("-").map((t) => SYNONYMS[t] ?? t).join("-"));

// Candidate Phosphor names for an IQons icon, strongest signal first.
export function candidates(icon) {
  const out = new Map();
  const add = (name, score, why) => {
    if (!PHOSPHOR.has(name)) return;
    const taken = coveredBy.get(name);
    if (taken && taken.id !== icon.id) return;
    const prev = out.get(name);
    if (!prev || prev.score < score) out.set(name, { name, score, why });
  };
  for (const name of suggestions[icon.id] ?? []) add(name, 110, "looks the same");
  for (const a of icon.aliases ?? []) add(toPascal(a), 100, `alias "${a}"`);
  if (icon.id.split("-").some((t) => SYNONYMS[t])) add(synonymName(icon.id), 90, "synonym swap");
  const mine = tokens(icon.id);
  for (const [name, toks] of phosphorTokens) {
    const s = jaccard(mine, toks);
    if (s >= 0.5) add(name, Math.round(s * 60), "shares words");
  }
  return [...out.values()].sort((a, b) => b.score - a.score).slice(0, 3);
}

export function classify(icons) {
  const exact = [], mapped = [], decide = [], spelling = [];
  for (const i of icons) {
    if (PHOSPHOR.has(i.name)) exact.push(i);
    else if ((i.replaces ?? []).length) mapped.push(i);
    else decide.push(i);
    for (const [re, us] of AMERICAN) if (i.id.split("-").some((t) => re.test(t))) spelling.push([i, us]);
  }
  return { exact, mapped, decide, spelling };
}

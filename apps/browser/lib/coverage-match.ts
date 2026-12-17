import type { ManifestIcon, RequiredIcon } from "./types";

// Words Phosphor adds to tell near-identical glyphs apart; IQons usually has just the plain name ("DownloadSimple" -> "download").
const MODIFIERS = new Set(["simple", "blank", "fill", "bold", "light", "thin", "duotone"]);

const kebab = (name: string) => name.replace(/Icon$/, "").replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
const slug = (s: string) => s.trim().toLowerCase().replace(/\s+/g, "-");

export type Match = { icon: ManifestIcon; via: "name" | "replaces" | "id" | "alias" | "keyword" };

/**
 * How an IX icon is covered: exactly (same name or declared `replaces`), or by an IQons icon under another name
 * whose id, alias or keyword equals the Phosphor name. The second kind is a suggestion to check by eye, not a mapping.
 */
export function matchRequired(required: RequiredIcon, manifest: ManifestIcon[]): { exact: Match | null; suggested: Match[] } {
  for (const i of manifest) {
    if (i.name === required.name) return { exact: { icon: i, via: "name" }, suggested: [] };
  }
  for (const i of manifest) {
    if (i.replaces.includes(required.name)) return { exact: { icon: i, via: "replaces" }, suggested: [] };
  }

  const full = kebab(required.name);
  const plain = full.split("-").filter((t) => !MODIFIERS.has(t)).join("-") || full;
  const wanted = new Set([full, plain]);

  const found: (Match & { rank: number })[] = [];
  for (const i of manifest) {
    if (wanted.has(i.id)) found.push({ icon: i, via: "id", rank: 0 });
    else if (i.aliases.some((a) => wanted.has(slug(a)))) found.push({ icon: i, via: "alias", rank: 1 });
    else if (i.keywords.some((k) => wanted.has(slug(k)))) found.push({ icon: i, via: "keyword", rank: 2 });
  }
  found.sort((a, b) => a.rank - b.rank || a.icon.id.length - b.icon.id.length);
  return { exact: null, suggested: found.slice(0, 2).map(({ icon, via }) => ({ icon, via })) };
}

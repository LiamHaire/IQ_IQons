import type { ManifestIcon } from "./types";

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();

// Score one query token against an icon. 0 means no match.
function scoreToken(icon: ManifestIcon, token: string): number {
  const name = norm(icon.name.replace(/Icon$/, "").replace(/([a-z0-9])([A-Z])/g, "$1 $2"));
  const nameWords = name.split(" ");
  const aliases = icon.aliases.map(norm);
  const keywords = icon.keywords.map(norm);
  const category = norm(icon.category);

  let best = 0;
  const hit = (score: number) => { if (score > best) best = score; };

  if (name.replace(/ /g, "") === token.replace(/ /g, "") || name === token) hit(100);
  if (nameWords.includes(token)) hit(60);
  if (name.replace(/ /g, "").includes(token)) hit(50);
  if (aliases.some((a) => a === token)) hit(45);
  if (aliases.some((a) => a.includes(token))) hit(35);
  if (keywords.some((k) => k === token)) hit(30);
  if (category === token) hit(25);
  if (keywords.some((k) => k.includes(token))) hit(20);
  if (category.includes(token)) hit(15);
  if (norm(icon.description).includes(token)) hit(5);
  return best;
}

// Every word in the query must match the icon's name, aliases, keywords, category or description.
// Results are ranked: name matches first, then aliases, keywords, category.
export function searchIcons(icons: ManifestIcon[], query: string, category: string | null = null): ManifestIcon[] {
  // "AlignLeftIcon" should find the same icon as "align left"
  const tokens = norm(query).split(" ").filter(Boolean).map((t) => (t.length > 4 && t.endsWith("icon") ? t.slice(0, -4) : t));
  const pool = category ? icons.filter((i) => i.category === category) : icons;
  if (!tokens.length) return pool;

  return pool
    .map((icon) => {
      const scores = tokens.map((t) => scoreToken(icon, t));
      return { icon, score: scores.every((s) => s > 0) ? scores.reduce((a, b) => a + b, 0) : 0 };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || a.icon.name.localeCompare(b.icon.name))
    .map((r) => r.icon);
}

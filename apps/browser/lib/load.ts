import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import type { AnimatedIcon, ManifestIcon, RequiredIcon } from "./types";

const repoRoot = join(process.cwd(), "../..");

export function loadManifest(): ManifestIcon[] {
  return JSON.parse(readFileSync(join(repoRoot, "packages/iqons/manifest.json"), "utf8")).icons;
}

// Names marked "None of these" on the IX pick page (scripts/naming-visual.mjs --pick): no IQons icon stands in for them, so they count as Missing.
function loadNoMatch(): Set<string> {
  const file = join(repoRoot, "coverage/ix-picks.json");
  if (!existsSync(file)) return new Set();
  const picks: Record<string, { decision: string }> = JSON.parse(readFileSync(file, "utf8")).picks;
  return new Set(Object.entries(picks).filter(([, p]) => p.decision === "none").map(([name]) => name));
}

export function loadRequired(): RequiredIcon[] {
  const noMatch = loadNoMatch();
  const icons: RequiredIcon[] = JSON.parse(readFileSync(join(repoRoot, "coverage/ix-required.json"), "utf8")).icons;
  return icons.map((r) => (noMatch.has(r.name) ? { ...r, noMatch: true } : r));
}

// Animated icons live in animated/<id>/, outside the flat icon pipeline. This reads only the <id>.json metadata;
// the artwork and animation come from the generated <Name>Animation components in @iq/iqons/animated.
export function loadAnimated(): AnimatedIcon[] {
  const dir = join(repoRoot, "animated");
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((n) => statSync(join(dir, n)).isDirectory())
    .sort()
    .map((id) => {
      const side = JSON.parse(readFileSync(join(dir, id, `${id}.json`), "utf8"));
      return { id, base: side.base ?? "", category: side.category ?? "Uncategorised", description: side.description ?? "", keywords: side.keywords ?? [], aliases: side.aliases ?? [], loop: side.loop === true };
    });
}

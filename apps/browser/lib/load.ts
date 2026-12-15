import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import type { AnimatedIcon, ManifestIcon, RequiredIcon } from "./types";

const repoRoot = join(process.cwd(), "../..");

export function loadManifest(): ManifestIcon[] {
  return JSON.parse(readFileSync(join(repoRoot, "packages/iqons/manifest.json"), "utf8")).icons;
}

export function loadRequired(): RequiredIcon[] {
  return JSON.parse(readFileSync(join(repoRoot, "coverage/ix-required.json"), "utf8")).icons;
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

import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ManifestIcon, RequiredIcon } from "./types";

const repoRoot = join(process.cwd(), "../..");

export function loadManifest(): ManifestIcon[] {
  return JSON.parse(readFileSync(join(repoRoot, "packages/iqons/manifest.json"), "utf8")).icons;
}

export function loadRequired(): RequiredIcon[] {
  return JSON.parse(readFileSync(join(repoRoot, "coverage/ix-required.json"), "utf8")).icons;
}

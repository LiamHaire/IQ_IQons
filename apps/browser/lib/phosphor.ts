import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { PhosphorArt, RequiredIcon } from "./types";

const WEIGHTS = ["regular", "duotone", "fill"] as const;

// Phosphor is IX's icon set, not ours: its artwork is rendered on demand from an installed @phosphor-icons/react and never written into this repo.
// React is loaded from the same node_modules so the server render has one React instance (the Next bundler never sees these requires).
function findPhosphorModules(): string | null {
  const home = process.env.USERPROFILE ?? process.env.HOME ?? "";
  const candidates = [process.env.PHOSPHOR_NODE_MODULES, join(process.cwd(), "../../node_modules"), join(home, "ix-clone/node_modules"), join(home, "Projects/ix/node_modules")];
  return candidates.find((d): d is string => !!d && existsSync(join(d, "@phosphor-icons/react/package.json"))) ?? null;
}

let cache: { key: string; art: PhosphorArt | null } | null = null;

export async function loadPhosphor(required: RequiredIcon[]): Promise<PhosphorArt | null> {
  const key = required.map((r) => r.phosphor).join("|");
  if (cache?.key === key) return cache.art;

  const nm = findPhosphorModules();
  let art: PhosphorArt | null = null;
  if (nm) {
    try {
      const load = createRequire(join(nm, "noop.js"));
      const React = load("react");
      const { renderToStaticMarkup } = load("react-dom/server");
      const phosphor = await import(/* turbopackIgnore: true */ /* webpackIgnore: true */ pathToFileURL(join(nm, "@phosphor-icons/react/dist/index.es.js")).href);
      art = { version: load("@phosphor-icons/react/package.json").version, icons: {} };
      for (const { phosphor: name } of required) {
        const Cmp = phosphor[name];
        if (!Cmp || art.icons[name]) continue;
        art.icons[name] = Object.fromEntries(WEIGHTS.map((w) => [w, renderToStaticMarkup(React.createElement(Cmp, { weight: w, size: "100%", color: "currentColor" }))]));
      }
    } catch (e) {
      console.warn("Could not render Phosphor artwork:", e);
      art = null;
    }
  }
  cache = { key, art };
  return art;
}

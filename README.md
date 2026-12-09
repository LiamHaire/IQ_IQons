# IQ_IQons

Icon library for IQ. Built to replace `@phosphor-icons/react` in IX with an import-path change only. The contract and acceptance checks come from `docs/icon-library-spec.md` (written from the IX repo, 2026-12-09).

```
icons/                  SVG source: icons/<Category>/<name>-<variant>.svg (+ optional <name>.json)
scripts/generate.mjs    SVG -> React components + manifest
scripts/coverage.mjs    Checks every Phosphor name IX imports exists here
coverage/               ix-required.json: the 262 names IX imports (212 product, 50 lab/demos)
packages/iqons/         @iq/iqons: the npm package (React peer dependency)
apps/browser/           Next.js icon browser (search, weights, 14-20px legibility, IX coverage tab)
releases/               Versioned tarballs (npm run pack)
```

## Commands

| Command | What it does |
|---|---|
| `npm install` | Install everything |
| `npm run dev` | Generate, build the package, start the browser on http://localhost:3000 |
| `npm run check` | Generate, typecheck, run contract and generator tests |
| `npm run check:coverage` | Report IX names still missing (exits 1 until all are built) |
| `npm run build` | Generate and build `packages/iqons/dist` |
| `npm run pack` | Build and write `releases/iq-iqons-<version>.tgz` |

## Adding icons

**From a Figma-style export** (`<Category>/<IconName>/{Outline,Fill,Duotone}.svg`):

```
npm run import -- "C:path	oLayout"      # one category; category = folder name
npm run import -- "C:path	oIcons"       # a folder of category folders
```

The importer converts names to kebab-case (`AlignLeftIcon` becomes `align-left`), copies the SVGs into `icons/<Category>/`, and creates a starter `<name>.json` sidecar. Then add synonyms to the sidecar and run `npm run generate`.

The category is **only used to group and search icons in the browser**. It never affects icon names or exports.

**Or by hand:**

1. Drop SVGs in `icons/<Category>/` named `<name>-<variant>.svg`.
   - `name` is kebab-case and **should be the Phosphor name** for any icon that replaces one: `check-circle` becomes `CheckCircleIcon`.
   - `variant` is `outline` (becomes the `regular` weight), `fill` or `duotone`. `thin`, `light` and `bold` are also accepted if you ever draw them.
2. Add `<name>.json` with `description`, `keywords` (related words) and `aliases` (other names for the same thing, including the Phosphor name if it differs). The browser searches name, aliases, keywords, category and description; every word in the query must match, and name matches rank first.
3. `npm run generate` (or `npm run dev`). Errors fail the run; warnings are printed.

What the generator does to each SVG: strips colours so shapes inherit `currentColor`, drops a full-canvas clip-path (Figma exports), flattens empty groups, converts attributes to JSX, and rescales non-256 viewBoxes onto the 256 grid with a `scale()` wrapper. It rejects gradients, masks, text, images and partial clips. It warns about strokes, multiple colours, a duotone with no `opacity` layer, and missing fill/duotone weights.

For leaner output and to match the spec, export on a **256 x 256 grid** as outlined shapes with the duotone background at `opacity="0.2"`.

## Using the package

```tsx
import { CheckCircleIcon } from "@iq/iqons";
import type { Icon, IconProps } from "@iq/iqons";

<CheckCircleIcon weight="duotone" className="size-icon" aria-hidden />
```

Props, defaults and fallbacks match Phosphor 2.1.10 (`size` 1em, `color` currentColor, `weight`, `mirrored`, `alt`). Weights with no artwork (`thin`, `light`, `bold`, or a missing `fill`/`duotone`) fall back to `regular` instead of rendering blank. Per-icon imports are available as `@iq/iqons/icons/CheckCircleIcon`. `@iq/iqons/manifest.json` lists every icon.

### Installing in IX for the trial

```
npm run pack
# then in IX
pnpm add ../IQ_IQons/releases/iq-iqons-0.1.0.tgz
```

or alias `@phosphor-icons/react` to `@iq/iqons` in one app's bundler config (spec section 6, check 5).

## Status

- Pipeline, package, tests and browser work end to end.
- `icons/Samples/` holds three **placeholder** icons (`circle`, `check-circle`, `caret-down`) used to exercise the pipeline. Delete the folder once the real set is in.
- Not built yet: the real SVG set, Phosphor re-export for gradual migration, CI, publishing to a registry.
- The package scope `@iq/iqons` is a placeholder. Change `name` in `packages/iqons/package.json` and the imports in `apps/browser`.

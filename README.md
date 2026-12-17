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
| `npm run dev` | Generate, build the package, start the browser on http://localhost:3001 |
| `npm run check` | Generate, typecheck, run contract and generator tests |
| `npm run check:coverage` | Report IX names still missing (exits 1 until all are built) |
| `npm run build` | Generate and build `packages/iqons/dist` |
| `npm run pack` | Build and write `releases/iq-iqons-<version>.tgz` |

## Adding icons

**From a Figma-style export** (`<Category>/<IconName>/{Outline,Fill,Duotone}.svg`):

```
npm run import -- "C:\path\to\Layout"      # one category; category = folder name
npm run import -- "C:\path\to\Icons"       # a folder of category folders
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

**Icons that are deliberately the same at every weight** (minus, menu, check, ...): add `"uniformWeights": true` to the sidecar. The generator then skips the missing-weight and duotone warnings, emits the drawing once (every weight falls back to it), and lists the icon in the manifest as `weights: ["regular"]` with `uniformWeights: true`. The browser and `npm run check:coverage` treat it as having every weight. The flag is checked, not just trusted: if a fill or duotone file you added differs from the outline one, `npm run generate` fails and tells you which weight.

## Using the package

```tsx
import { CheckCircleIcon } from "@iq/iqons";
import type { Icon, IconProps } from "@iq/iqons";

<CheckCircleIcon weight="duotone" className="size-icon" aria-hidden />
```

Props, defaults and fallbacks match Phosphor 2.1.10 (`size` 1em, `color` currentColor, `weight`, `mirrored`, `alt`). Weights with no artwork (`thin`, `light`, `bold`, or a missing `fill`/`duotone`) fall back to `regular` instead of rendering blank. Per-icon imports are available as `@iq/iqons/icons/CheckCircleIcon`. `@iq/iqons/manifest.json` lists every icon.

### Animated icons

Animated icons are separate components on their own entry point, so the static exports stay exactly the manifest:

```tsx
import { BellAnimation } from "@iq/iqons/animated";

const [ringing, setRinging] = useState(false);
<BellAnimation playing={ringing} onAnimationEnd={() => setRinging(false)} />
```

They take the same props as static icons (`size`, `color`, `weight`, `mirrored`, `alt`) plus `playing`. **`playing` defaults to `false`: nothing animates on its own, and hover is not built in.** The animation runs once when `playing` becomes true (about 1.5s). Set it back to false, for example from `onAnimationEnd`, so the next change to true replays it. To play on hover, the consuming app wires that itself (`onMouseEnter={() => setRinging(true)}`). Reduced-motion users get no animation. The CSS ships inside the svg, so no stylesheet import is needed.

**Naming.** An animation takes the id of the flat icon it is drawn from, in kebab-case: the folder `animated/bell/` generates `BellAnimation` and is based on `BellIcon`, and `animated/chat-plus/` generates `ChatPlusAnimation` from `ChatPlusIcon`. Rename the animation whenever its flat icon is renamed, and keep the sidecar's `base` (`Category/id`) pointing at it. Static icons are `<Subject>Icon`, so the `Animation` suffix tells the two apart and they can never clash. Loaders that are not drawn from a flat icon (`bouncing-dots`, `twinkling-dots`, `equaliser-bars`, `speech`) keep a descriptive name and have no `base`.

To add one, create `animated/<flat-icon-id>/` with `<name>-outline.svg` (plus `-fill` / `-duotone`), `<name>.css` and `<name>.json`, then `npm run generate`. SVGs must be on the 24 grid, use only paths, shapes and groups, and name the groups the CSS animates with `data-part="..."`. Scope the CSS to `svg[data-iqon-animated="<name>"]` and gate every animation on `[data-playing="true"]`. Keep every animation the same duration so `animationend` fires once, together.

**Loaders (looping animations).** `TwinklingDotsAnimation`, `BouncingDotsAnimation`, `EqualiserBarsAnimation` and `SpeechAnimation` loop: each runs for as long as `playing` is true and stops (back to its resting drawing) when you set it to false. Loaders keep to the same 18x18 content square inside the 24x24 frame (3px padding all round).

```tsx
import { TwinklingDotsAnimation } from "@iq/iqons/animated";

<TwinklingDotsAnimation playing={isLoading} />
```

`animationend` never fires for a loop, so do not use `onAnimationEnd` to stop it; the app owns the flag. To make a looping animation, give its CSS `animation-iteration-count: infinite` and set `"loop": true` in its sidecar so the browser plays it while hovered (and offers Play / Stop) instead of expecting it to end. Its one-time fade-in does emit an `animationend`, which the browser ignores for loops. A loop with the same resting and starting state is seamless; make every dot's keyframes end on the value they start on.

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

# Icon library spec

Requirements for a custom icon library that replaces `@phosphor-icons/react` in IX with no change to
how icons are used. Written from the IX repo as of 2026-12-09 (Phosphor 2.1.10). Use it as the brief
for anyone drawing or building icons here.

The rule behind everything below: **from the outside the library must be indistinguishable from
Phosphor.** If it is, migrating is an import-path change.

## 1. How IX uses icons today

- **Where:** 763 files across `apps/`, `packages/`, `modules/` and `lab/` import from
  `@phosphor-icons/react`. Each package lists it as a dependency from a pnpm catalog (`catalog:ix` or
  `catalog:maverick`, both pinned to 2.1.10).
- **Named imports from the package root** (one barrel). Names end in `Icon`, e.g. `CheckCircleIcon`.
  Some are renamed on import (`CaretDown as ChevronDownIcon`).
- **Icons are passed around as components.** Props and config are typed `icon: Icon` (24 places) and
  `icon?: Icon`. So `Icon` and `IconProps` must be exported as types.
- **Shell lookup by string.** `module.json` files name icons as strings (`"icon": "FeatherIcon"`).
  `packages/app-shell/src/components/icons.tsx` maps ~46 of these names to components, wrapping each
  with `weight="duotone"`, plus 7 custom icons ("Iqons"). An unknown name throws.
- **Props actually passed to icons:** `aria-hidden` (481), `data-icon` (90, values `inline-start` and
  `inline-end`, which buttons use to adjust padding), `size` (26), `weight` (19), `style` (1). Sizing is
  almost always by `className`.
- **Weights used:** `fill` 54, `duotone` 10, `bold` 7, everything else `regular` (the default).
- **Sizing:** icons are 14, 16, 18 (default), 20 or 28 px, set with tokens `size-icon-xs`, `-sm`, plain,
  `-lg`, `-xl`. Components size their child icons with `[&_svg:not([class*='size-'])]:size-icon`. Any
  `size-*` class on the icon wins.
- **Colour:** icons inherit text colour (`currentColor`). Colour comes from `text-*` tokens.
- **Not used:** `IconContext`, `mirrored`, `alt`, `color`.
- **shadcn:** several `components.json` files set `"iconLibrary": "phosphor"`.

## 2. Component contract (must match exactly)

Verified against Phosphor 2.1.10's types and renderer.

```ts
type IconWeight = "thin" | "light" | "regular" | "bold" | "fill" | "duotone";

interface IconProps extends React.ComponentPropsWithoutRef<"svg">, React.RefAttributes<SVGSVGElement> {
  alt?: string;
  color?: string;
  size?: string | number;
  weight?: IconWeight;
  mirrored?: boolean;
}

type Icon = React.ForwardRefExoticComponent<IconProps>;
```

Every icon must:

1. Be a `forwardRef` component with the ref on the `<svg>`.
2. Render `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width={size} height={size} fill={color}>`.
3. Default `size` to `"1em"` and `color` to `"currentColor"`. Never hardcode pixel sizes or colours.
   A class like `size-icon` must be able to override size, so don't set sizing via inline `style`.
4. Spread all remaining props onto the `<svg>` (`className`, `style`, `aria-*`, `data-*`, handlers,
   `ref`). `data-icon` and `aria-hidden` are relied on.
5. Not add `aria-hidden`, `role` or `focusable` itself. IX sets these deliberately (see
   `DESIGN.md` Icons).
6. If `alt` is given, render `<title>{alt}</title>` as the first child.
7. If `mirrored` is true, set `transform="scale(-1, 1)"`.
8. Accept `weight` and **never render blank or throw for a weight that has no artwork.** Fall back to
   `regular`. (Phosphor renders nothing for a missing weight, so this is stricter on purpose.)
9. Have a stable `displayName`.

`Icon`, `IconProps` and `IconWeight` are exported as types from the package root.

## 3. Artwork requirements

- **Grid:** 256 x 256 viewBox. Keep the drawing inside roughly 24 to 232 on both axes, as Phosphor does.
- **Outlined shapes, not strokes.** Phosphor icons are filled paths, so they scale cleanly and take
  `currentColor` through `fill`. Convert strokes to outlines before export.
- **Stroke weights on the 256 grid** (taken from Phosphor's `Check`): thin 8, light 12, regular 16,
  bold 24. A glyph's weights must be the same drawing at different stroke widths, not different icons.
- **Fill:** solid shape with the interior detail cut out.
- **Duotone:** the regular glyph plus a background shape at `opacity="0.2"`. Both layers use
  `currentColor`, so it tints with text colour.
- **Required weights:** `regular`, `bold`, `fill`, `duotone`. `thin` and `light` are optional and fall
  back to `regular`.
- **Legibility:** test every icon at 14, 16, 18 and 20 px. At 14 px a regular stroke is under 1 px.
  Keep gaps and counters open enough to survive that.
- **Alignment:** optical centre on the grid, consistent corner radii, and the same visual weight across
  the set.

## 4. Naming

- PascalCase with an `Icon` suffix: `CheckCircleIcon`.
- **Reuse the Phosphor name for any glyph that replaces a Phosphor one.** The 46 names in the shell's
  lookup table and every name in `module.json` files must keep working.
- New glyphs with no Phosphor equivalent get a distinct prefix (IX's existing custom icons use
  `Iqon`).
- Don't ship the deprecated suffix-less names (`Check`). IX uses the `Icon` suffix.
- Keep a machine-readable manifest of names so coverage can be checked (section 6).

## 5. Package requirements

- Scoped package, e.g. `@yourorg/icons`, ESM with generated `.d.ts` types.
- `"sideEffects": false`, an `exports` map, one module per icon plus a root barrel, so unused icons are
  tree-shaken.
- `react` (and `react-dom`) as **peer** dependencies only, matching Phosphor (`>= 16.8`). Never bundle React.
  IX modules share one React instance.
- Generated from SVG source files (SVGR or similar), not hand-written components.
- Optional: re-export Phosphor for anything not yet redrawn (`export * from "@phosphor-icons/react"`,
  then export your own names, which take precedence). Lets migration be gradual.
- Versioned and published so IX can add it to a pnpm catalog and every package takes one version.

## 6. Acceptance checks

1. **Name coverage.** Generate the list of every icon name IX imports and fail if any is missing. Ask
   Claude in the IX repo to produce it.
2. **Type compatibility.** Every export satisfies `Icon`. Swapping the import in a scratch IX module
   typechecks with no other change.
3. **Render contract.** Tests for default size `1em`, `currentColor`, ref forwarding, prop spread
   (`data-icon`, `aria-hidden`), `alt`, `mirrored`, and weight fallback.
4. **Visual check.** Every icon at every weight, light and dark theme, at 14, 16, 18 and 20 px.
5. **Trial in IX.** Alias `@phosphor-icons/react` to the new package in one app's bundler config and
   run the app. Nothing should break.

## 7. IX-side changes when switching (platform team)

Modules must not edit `packages/*`, so these go through the IX team.

1. Add the package to the pnpm catalogs.
2. Replace the import path across the repo (codemod) or alias it. Update `packages/app-shell`'s icon
   lookup table.
3. Decide what happens to `components.json` `"iconLibrary": "phosphor"` and how shadcn registry
   installs get their icons. Not yet investigated.
4. Update the "Icons use `@phosphor-icons/react`" rule in `CLAUDE.md` and `DESIGN.md`.
5. Remove `@phosphor-icons/react` from the catalogs once nothing imports it.

## 8. Open decisions

- Which weights does the custom set actually draw, and do the 54 `fill` uses keep their look?
- Does the library replace all of Phosphor, or only add to it?
- Do the 7 existing Iqons move into the new library?
- Which team owns publishing and versioning?

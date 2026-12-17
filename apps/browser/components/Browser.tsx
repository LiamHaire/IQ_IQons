"use client";

import { useMemo, useState } from "react";
import { WEIGHT_LABELS, hasWeight } from "../lib/types";
import type { AnimatedIcon, DisplayWeight, ManifestIcon, PhosphorArt, RequiredIcon } from "../lib/types";
import { AnimatedBrowser } from "./AnimatedBrowser";
import { ANIMATED_BUTTON_COUNT, ButtonsPanel } from "./ButtonsBrowser";
import { IconDetail } from "./IconDetail";
import { Coverage } from "./Coverage";
import { ZeroState } from "./ZeroState";
import { Chip } from "./Chip";
import { CategoryGrid } from "./CategoryGrid";
import type { CategoryInfo } from "./CategoryGrid";
import { Logo } from "./Logo";
import { icons } from "../lib/icons";
import { useTheme } from "../lib/theme";
import { searchIcons } from "../lib/search";
import { displayName } from "../lib/display-name";

const SIZE_STEPS = [14, 16, 18, 20, 24, 28, 32, 40, 48, 56];
const WEIGHTS: DisplayWeight[] = ["regular", "duotone", "fill"];

export type BrowserTab = "icons" | "animated" | "buttons" | "coverage";

export function Browser({ icons: manifest, required, phosphor = null, animated = [], initialTab = "icons" }: { icons: ManifestIcon[]; required: RequiredIcon[]; phosphor?: PhosphorArt | null; animated?: AnimatedIcon[]; initialTab?: BrowserTab }) {
  const [tab, setTab] = useState<BrowserTab>(initialTab);
  const [query, setQuery] = useState("");
  const [weight, setWeight] = useState<DisplayWeight>("regular");
  const [category, setCategory] = useState<string | null>(null);
  const [sizeIndex, setSizeIndex] = useState(6);
  const { dark, toggle: toggleTheme } = useTheme();
  const [selected, setSelected] = useState<ManifestIcon | null>(null);
  const size = SIZE_STEPS[sizeIndex];

  const categories = useMemo<CategoryInfo[]>(() => {
    const byName = new Map<string, ManifestIcon[]>();
    for (const i of manifest) byName.set(i.category, [...(byName.get(i.category) ?? []), i]);
    return [...byName.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([name, list]) => ({ name, count: list.length, icons: list }));
  }, [manifest]);

  const filtered = useMemo(() => searchIcons(manifest, query, category), [manifest, query, category]);
  const showOverview = category === null && !query.trim();

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <header className="flex items-center justify-between shrink-0" style={{ height: 72 }}>
        <div className="flex items-center gap-6">
          <Logo dark={dark} />
          <nav className="flex gap-1.5">
            <Chip active={tab === "icons"} onClick={() => setTab("icons")}>Flat icons ({manifest.length})</Chip>
            <Chip active={tab === "animated"} onClick={() => setTab("animated")}>Animated icons ({animated.length})</Chip>
            <Chip active={tab === "buttons"} onClick={() => setTab("buttons")}>Animated buttons ({ANIMATED_BUTTON_COUNT})</Chip>
            <Chip active={tab === "coverage"} onClick={() => setTab("coverage")}>IX coverage</Chip>
          </nav>
        </div>
        <button
          onClick={toggleTheme}
          className="px-3 rounded-lg text-sm"
          style={{ height: 32, border: "1px solid var(--border-default)", color: "var(--text-secondary)", background: "transparent", cursor: "pointer" }}
        >
          {dark ? "Light" : "Dark"} mode
        </button>
      </header>
      <hr style={{ border: "none", borderTop: "1px solid var(--border-default)", margin: 0 }} />

      {tab === "coverage" ? (
        <Coverage manifest={manifest} required={required} phosphor={phosphor} />
      ) : tab === "buttons" ? (
        <ButtonsPanel />
      ) : tab === "animated" ? (
        <AnimatedBrowser
          icons={animated}
          weight={weight}
          onWeightChange={setWeight}
          sizeSteps={SIZE_STEPS}
          sizeIndex={sizeIndex}
          onSizeIndexChange={setSizeIndex}
          dark={dark}
          onToggleTheme={toggleTheme}
        />
      ) : (
        <div className="flex flex-1 min-h-0">
          <IconDetail icon={selected} initialWeight={weight} dark={dark} onToggleTheme={toggleTheme} onClose={() => setSelected(null)} />

          <div className="flex flex-col flex-1 min-w-0 min-h-0" style={{ paddingTop: 24 }}>
            <div className="flex items-center gap-3 shrink-0 mb-4" style={{ height: 32 }}>
              {category !== null && (
                <button
                  onClick={() => { setCategory(null); setQuery(""); }}
                  aria-label="Back to all icons"
                  title="Back to all icons"
                  className="flex items-center justify-center rounded-lg"
                  style={{ width: 32, height: 32, border: "1px solid var(--border-default)", background: "transparent", color: "var(--text-secondary)", cursor: "pointer" }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = "var(--surface-hover)")}
                  onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d="M13 8H3M7.5 3.5 3 8l4.5 4.5" />
                  </svg>
                </button>
              )}
              <h1 className="text-xl font-semibold truncate" style={{ color: "var(--text-primary)" }}>
                {category ?? "All icons"}
                <span className="ml-3 text-sm font-normal tabular-nums" style={{ color: "var(--text-muted)" }}>
                  {showOverview ? `${categories.length} categories` : `${filtered.length} ${filtered.length === 1 ? "icon" : "icons"}`}
                </span>
              </h1>
            </div>

            <div
              className="flex items-center px-4 shrink-0"
              style={{ height: 48, border: "1px solid var(--border-default)", borderRadius: 12, background: "var(--surface)" }}
            >
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by name, synonym or category (e.g. zoom, health)…"
                className="flex-1 text-base bg-transparent"
                style={{ color: "var(--text-primary)", outline: "none", border: "none" }}
                autoFocus
              />
              <span className="text-xs tabular-nums" style={{ color: "var(--text-muted)" }}>
                {filtered.length} / {manifest.length}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0 mt-4" style={{ paddingBottom: 16, borderBottom: "1px solid var(--border-default)" }}>
              <div className="flex items-center gap-1.5 flex-1 min-w-0">
                {WEIGHTS.map((w) => (
                  <Chip key={w} active={weight === w} onClick={() => setWeight(w)}>
                    {WEIGHT_LABELS[w]}
                  </Chip>
                ))}
              </div>
              <div className="flex items-center gap-2.5">
                <span className="text-xs font-medium" style={{ color: "var(--text-muted)" }}>Size</span>
                <input
                  type="range"
                  min={0}
                  max={SIZE_STEPS.length - 1}
                  step={1}
                  value={sizeIndex}
                  onChange={(e) => setSizeIndex(Number(e.target.value))}
                  className="w-24"
                />
                <span className="text-xs tabular-nums" style={{ color: "var(--text-muted)", minWidth: 24 }}>{size}</span>
              </div>
            </div>

            <div className="custom-scroll page-scroll flex-1 overflow-y-auto pb-8 pt-4">
              {showOverview ? (
                <CategoryGrid categories={categories} weight={weight} onSelect={setCategory} />
              ) : filtered.length === 0 ? (
                manifest.length === 0 ? (
                  <p className="text-sm py-16 text-center" style={{ color: "var(--text-muted)" }}>
                    No icons yet. Add SVGs to icons/ and run npm run generate.
                  </p>
                ) : (
                  <ZeroState query={query} onHome={() => { setQuery(""); setCategory(null); }} />
                )
              ) : (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(132px, 1fr))", gap: 6 }}>
                  {filtered.map((i) => (
                    <IconCard key={i.name} icon={i} weight={weight} size={size} onClick={() => setSelected(i)} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function IconCard({ icon, weight, size, onClick }: { icon: ManifestIcon; weight: DisplayWeight; size: number; onClick: () => void }) {
  const Cmp = icons[icon.name];
  const fallback = !hasWeight(icon, weight);
  return (
    <button
      onClick={onClick}
      className="flex flex-col items-center justify-center gap-3 rounded-xl"
      style={{ height: 120, border: "1px solid transparent", background: "transparent", cursor: "pointer", color: "var(--icon-fill)" }}
      onMouseEnter={(e) => (e.currentTarget.style.background = "var(--surface-hover)")}
      onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
      title={fallback ? `${displayName(icon.name)} has no ${weight} artwork, showing regular` : displayName(icon.name)}
    >
      <span className="flex items-center justify-center" style={{ height: 56, opacity: fallback ? 0.45 : 1 }}>
        <Cmp weight={weight} size={size} aria-hidden />
      </span>
      <span className="text-xs truncate max-w-full px-2" style={{ color: "var(--text-secondary)" }}>
        {displayName(icon.name)}
      </span>
    </button>
  );
}

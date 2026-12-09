"use client";

import { useMemo, useState } from "react";
import { WEIGHT_LABELS } from "../lib/types";
import type { DisplayWeight, ManifestIcon, RequiredIcon } from "../lib/types";
import { IconDetail } from "./IconDetail";
import { Coverage } from "./Coverage";
import { Chip } from "./Chip";
import { icons } from "../lib/icons";
import { searchIcons } from "../lib/search";

const ALL = "all";
const SIZE_STEPS = [14, 16, 18, 20, 24, 28, 32, 40, 48, 56];
const WEIGHTS: DisplayWeight[] = ["regular", "duotone", "fill"];

export function Browser({ icons: manifest, required }: { icons: ManifestIcon[]; required: RequiredIcon[] }) {
  const [tab, setTab] = useState<"icons" | "coverage">("icons");
  const [query, setQuery] = useState("");
  const [weight, setWeight] = useState<DisplayWeight>("regular");
  const [category, setCategory] = useState(ALL);
  const [sizeIndex, setSizeIndex] = useState(6);
  const [dark, setDark] = useState(false);
  const [selected, setSelected] = useState<ManifestIcon | null>(null);
  const size = SIZE_STEPS[sizeIndex];

  const categories = useMemo(() => [...new Set(manifest.map((i) => i.category))].sort(), [manifest]);

  const filtered = useMemo(() => searchIcons(manifest, query, category === ALL ? null : category), [manifest, query, category]);

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
  }

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <header className="flex items-center justify-between shrink-0" style={{ height: 72 }}>
        <div className="flex items-center gap-6">
          <span className="text-lg font-semibold" style={{ color: "var(--text-primary)" }}>
            IQ <span style={{ color: "var(--brand-primary)" }}>IQons</span>
          </span>
          <nav className="flex gap-1.5">
            <Chip active={tab === "icons"} onClick={() => setTab("icons")}>Icons ({manifest.length})</Chip>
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
        <Coverage manifest={manifest} required={required} />
      ) : (
        <div className="flex flex-1 min-h-0">
          <IconDetail icon={selected} initialWeight={weight} onClose={() => setSelected(null)} />

          <aside
            className="flex flex-col shrink-0 overflow-y-auto custom-scroll"
            style={{ width: 220, borderRight: "1px solid var(--border-default)", paddingTop: 24, paddingBottom: 32, paddingRight: 16 }}
          >
            <p className="text-xs font-semibold uppercase tracking-widest px-3 mb-3" style={{ color: "var(--text-muted)" }}>
              Category
            </p>
            <div className="flex flex-col gap-0.5">
              {[ALL, ...categories].map((c) => (
                <button
                  key={c}
                  onClick={() => setCategory(c)}
                  className="px-3 rounded-lg text-sm text-left"
                  style={{
                    height: 34,
                    background: category === c ? "var(--surface-active)" : "transparent",
                    color: category === c ? "var(--text-primary)" : "var(--text-secondary)",
                    fontWeight: category === c ? 500 : 400,
                    border: "none",
                    cursor: "pointer",
                  }}
                >
                  {c === ALL ? "All" : c}
                  <span className="ml-2 text-xs tabular-nums" style={{ color: "var(--text-muted)" }}>
                    {c === ALL ? manifest.length : manifest.filter((i) => i.category === c).length}
                  </span>
                </button>
              ))}
            </div>
          </aside>

          <div className="flex flex-col flex-1 min-w-0 min-h-0" style={{ paddingLeft: 32, paddingTop: 24 }}>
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

            <div className="flex items-center gap-2 shrink-0 mt-5" style={{ paddingBottom: 16, borderBottom: "1px solid var(--border-default)" }}>
              <div className="flex items-center gap-1.5 flex-1">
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

            <div className="custom-scroll flex-1 overflow-y-auto pb-8 pt-4" style={{ scrollbarGutter: "stable", paddingRight: 12 }}>
              {filtered.length === 0 ? (
                <p className="text-sm py-16 text-center" style={{ color: "var(--text-muted)" }}>
                  {manifest.length === 0 ? "No icons yet. Add SVGs to icons/ and run npm run generate." : `No icons match “${query}”.`}
                </p>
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
  const fallback = !icon.weights.includes(weight);
  return (
    <button
      onClick={onClick}
      className="flex flex-col items-center justify-center gap-3 rounded-xl"
      style={{ height: 120, border: "1px solid transparent", background: "transparent", cursor: "pointer", color: "var(--icon-fill)" }}
      onMouseEnter={(e) => (e.currentTarget.style.background = "var(--surface-hover)")}
      onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
      title={fallback ? `${icon.name} has no ${weight} artwork, showing regular` : icon.name}
    >
      <span className="flex items-center justify-center" style={{ height: 56, opacity: fallback ? 0.45 : 1 }}>
        <Cmp weight={weight} size={size} aria-hidden />
      </span>
      <span className="text-xs truncate max-w-full px-2" style={{ color: "var(--text-secondary)" }}>
        {icon.name}
      </span>
    </button>
  );
}

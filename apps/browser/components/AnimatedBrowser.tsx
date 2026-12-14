"use client";

import { useMemo, useState } from "react";
import { WEIGHT_LABELS } from "../lib/types";
import type { AnimatedIcon, DisplayWeight } from "../lib/types";
import { Chip } from "./Chip";
import { searchIcons } from "../lib/search";

const WEIGHTS: DisplayWeight[] = ["regular", "duotone", "fill"];

type Props = {
  icons: AnimatedIcon[];
  weight: DisplayWeight;
  onWeightChange: (w: DisplayWeight) => void;
  sizeSteps: number[];
  sizeIndex: number;
  onSizeIndexChange: (i: number) => void;
};

export function AnimatedBrowser({ icons, weight, onWeightChange, sizeSteps, sizeIndex, onSizeIndexChange }: Props) {
  const size = sizeSteps[sizeIndex];
  const [query, setQuery] = useState("");

  const visible = useMemo(() => {
    const searchable = icons.map((i) => ({
      name: i.id.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join("") + "Icon",
      id: i.id,
      category: i.category,
      weights: Object.keys(i.svgs),
      description: i.description,
      keywords: i.keywords,
      aliases: i.aliases,
      replaces: [],
    }));
    const ids = new Set(searchIcons(searchable, query).map((r) => r.id));
    return icons.filter((i) => ids.has(i.id));
  }, [icons, query]);

  return (
    <div className="flex flex-col flex-1 min-w-0 min-h-0" style={{ paddingTop: 24 }}>
      <div className="flex items-center shrink-0 mb-4" style={{ height: 32 }}>
        <h1 className="text-xl font-semibold truncate" style={{ color: "var(--text-primary)" }}>
          Animated icons
          <span className="ml-3 text-sm font-normal tabular-nums" style={{ color: "var(--text-muted)" }}>
            {visible.length} {visible.length === 1 ? "icon" : "icons"}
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
          placeholder="Search by name, synonym or category (e.g. bell, alert)…"
          className="flex-1 text-base bg-transparent"
          style={{ color: "var(--text-primary)", outline: "none", border: "none" }}
        />
        <span className="text-xs tabular-nums" style={{ color: "var(--text-muted)" }}>
          {visible.length} / {icons.length}
        </span>
      </div>

      <div className="flex items-center gap-2 shrink-0 mt-4" style={{ paddingBottom: 16, borderBottom: "1px solid var(--border-default)" }}>
        <div className="flex items-center gap-1.5 flex-1 min-w-0">
          {WEIGHTS.map((w) => (
            <Chip key={w} active={weight === w} onClick={() => onWeightChange(w)}>{WEIGHT_LABELS[w]}</Chip>
          ))}
        </div>
        <div className="flex items-center gap-2.5">
          <span className="text-xs font-medium" style={{ color: "var(--text-muted)" }}>Size</span>
          <input type="range" min={0} max={sizeSteps.length - 1} step={1} value={sizeIndex} onChange={(e) => onSizeIndexChange(Number(e.target.value))} className="w-24" />
          <span className="text-xs tabular-nums" style={{ color: "var(--text-muted)", minWidth: 24 }}>{size}</span>
        </div>
      </div>

      <div className="custom-scroll page-scroll flex-1 overflow-y-auto pb-8 pt-4">
        {icons.length === 0 ? (
          <p className="text-sm py-16 text-center" style={{ color: "var(--text-muted)" }}>No animated icons yet.</p>
        ) : visible.length === 0 ? (
          <p className="text-sm py-16 text-center" style={{ color: "var(--text-muted)" }}>No icons match “{query}”.</p>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(132px, 1fr))", gap: 6 }}>
            {visible.map((i) => (
              <IconCard key={i.id} icon={i} weight={weight} size={size} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

const label = (id: string) => id.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");

function AnimatedSvg({ icon, weight, size, playing, onFinished }: { icon: AnimatedIcon; weight: DisplayWeight; size: number; playing: boolean; onFinished?: () => void }) {
  const svg = (icon.svgs[weight] ?? icon.svgs.regular ?? "").replace('width="24" height="24"', `width="${size}" height="${size}"`);
  // A new {__html} object each render makes React reset the markup, which would restart the animation on every re-render.
  const html = useMemo(() => ({ __html: svg }), [svg]);
  return (
    <span
      className="iq-anim flex items-center justify-center"
      data-icon={icon.id}
      data-playing={playing ? "true" : "false"}
      onAnimationEnd={onFinished}
      dangerouslySetInnerHTML={html}
    />
  );
}

function IconCard({ icon, weight, size }: { icon: AnimatedIcon; weight: DisplayWeight; size: number }) {
  const [hovered, setHovered] = useState(false);
  const [playing, setPlaying] = useState(false);
  return (
    <div
      className="flex flex-col items-center justify-center gap-3 rounded-xl"
      style={{ height: 120, color: "var(--icon-fill)", background: hovered ? "var(--surface-hover)" : "transparent" }}
      title={icon.description}
      data-testid={`animated-card-${icon.id}`}
      onMouseEnter={() => {
        setHovered(true);
        if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPlaying(true);
      }}
      onMouseLeave={() => setHovered(false)}
    >
      <span className="flex items-center justify-center" style={{ height: 56 }}>
        <AnimatedSvg icon={icon} weight={weight} size={size} playing={playing} onFinished={() => setPlaying(false)} />
      </span>
      <span className="text-xs truncate max-w-full px-2" style={{ color: "var(--text-secondary)" }}>{label(icon.id)}</span>
    </div>
  );
}

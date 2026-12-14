"use client";

import type { DisplayWeight, ManifestIcon } from "../lib/types";
import { icons } from "../lib/icons";

export type CategoryInfo = { name: string; count: number; icons: ManifestIcon[] };

const PREVIEW_COUNT = 8;

export function CategoryGrid({ categories, weight, onSelect }: { categories: CategoryInfo[]; weight: DisplayWeight; onSelect: (category: string) => void }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 12 }}>
      {categories.map((c) => (
        <button
          key={c.name}
          onClick={() => onSelect(c.name)}
          className="flex flex-col text-left"
          style={{ borderRadius: 12, border: "1px solid var(--border-default)", background: "var(--surface)", cursor: "pointer", padding: 16, gap: 16 }}
          onMouseEnter={(e) => (e.currentTarget.style.background = "var(--surface-hover)")}
          onMouseLeave={(e) => (e.currentTarget.style.background = "var(--surface)")}
        >
          <div className="grid grid-cols-4 gap-y-4 justify-items-center items-center" style={{ color: "var(--icon-fill)", minHeight: 72 }}>
            {c.icons.slice(0, PREVIEW_COUNT).map((i) => {
              const Cmp = icons[i.name];
              return <Cmp key={i.name} weight={weight} size={24} aria-hidden />;
            })}
          </div>
          <div>
            <div className="text-sm font-medium truncate" style={{ color: "var(--text-primary)" }}>{c.name}</div>
            <div className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
              {c.count} {c.count === 1 ? "icon" : "icons"}
            </div>
          </div>
        </button>
      ))}
    </div>
  );
}

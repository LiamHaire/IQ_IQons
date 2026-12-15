"use client";

import { useMemo, useState } from "react";
import type { ManifestIcon, RequiredIcon } from "../lib/types";
import { Chip } from "./Chip";

type Filter = "all" | "missing" | "built";

export function Coverage({ manifest, required }: { manifest: ManifestIcon[]; required: RequiredIcon[] }) {
  const [filter, setFilter] = useState<Filter>("missing");
  const [productOnly, setProductOnly] = useState(true);

  const rows = useMemo(() => {
    const have = new Map<string, { icon: ManifestIcon; asName: string }>();
    for (const i of manifest) {
      have.set(i.name, { icon: i, asName: i.name });
      for (const r of i.replaces) have.set(r, { icon: i, asName: i.name });
    }
    return required
      .filter((r) => !productOnly || r.scope === "product")
      .map((r) => {
        const hit = have.get(r.name);
        return { ...r, built: !!hit, weights: hit?.icon.uniformWeights ? ["same at every weight"] : hit?.icon.weights ?? [], builtAs: hit && hit.asName !== r.name ? hit.asName : null };
      });
  }, [manifest, required, productOnly]);

  const built = rows.filter((r) => r.built).length;
  const shown = rows.filter((r) => filter === "all" || (filter === "built") === r.built);
  const pct = rows.length ? Math.round((built / rows.length) * 100) : 0;

  return (
    <div className="flex flex-col flex-1 min-h-0 pt-6">
      <div className="flex items-center gap-6 shrink-0">
        <div>
          <p className="text-2xl font-semibold tabular-nums" style={{ color: "var(--text-primary)" }}>
            {built} / {rows.length} <span className="text-base font-normal" style={{ color: "var(--text-muted)" }}>({pct}%)</span>
          </p>
          <p className="text-sm" style={{ color: "var(--text-secondary)" }}>Phosphor names IX imports that this library provides</p>
        </div>
        <div className="flex-1 rounded-full overflow-hidden" style={{ height: 6, background: "var(--surface-active)" }}>
          <div style={{ width: `${pct}%`, height: "100%", background: "var(--brand-primary)" }} />
        </div>
      </div>

      <div className="flex items-center gap-1.5 mt-5 pb-4 shrink-0" style={{ borderBottom: "1px solid var(--border-default)" }}>
        {(["missing", "built", "all"] as Filter[]).map((f) => (
          <Chip key={f} active={filter === f} onClick={() => setFilter(f)}>
            {f[0].toUpperCase() + f.slice(1)}
          </Chip>
        ))}
        <span className="flex-1" />
        <Chip active={productOnly} onClick={() => setProductOnly(!productOnly)}>
          {productOnly ? "Product only" : "Including lab and demos"}
        </Chip>
      </div>

      <div className="custom-scroll page-scroll flex-1 overflow-y-auto pb-8">
        {shown.map((r) => (
          <div key={r.name} className="flex items-center gap-4 text-sm" style={{ height: 38, borderBottom: "1px solid var(--border-subtle)" }}>
            <span className="inline-block rounded-full" style={{ width: 8, height: 8, background: r.built ? "var(--success)" : "var(--border-strong)" }} />
            <span className="flex-1 truncate" style={{ color: "var(--text-primary)", fontFamily: "var(--font-geist-mono), monospace" }}>{r.name}</span>
            <span className="tabular-nums text-xs" style={{ color: "var(--text-muted)", width: 80 }}>{r.uses ? `${r.uses} uses` : "lab/demos"}</span>
            <span className="text-xs" style={{ color: "var(--text-secondary)", width: 220 }}>
              {r.built ? (r.builtAs ? `as ${r.builtAs}` : r.weights.join(" · ")) : "not built"}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

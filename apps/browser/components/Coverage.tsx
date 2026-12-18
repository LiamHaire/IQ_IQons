"use client";

import { useMemo, useState } from "react";
import { WEIGHT_LABELS, hasWeight } from "../lib/types";
import type { DisplayWeight, ManifestIcon, PhosphorArt, RequiredIcon } from "../lib/types";
import { icons } from "../lib/icons";
import { matchRequired } from "../lib/coverage-match";
import { Chip } from "./Chip";

type Filter = "all" | "suggested" | "missing" | "built";
const FILTER_LABELS: Record<Filter, string> = { suggested: "Other name", missing: "Missing", built: "Built", all: "All" };

const WEIGHTS: DisplayWeight[] = ["regular", "duotone", "fill"];
const SIZES = [24, 32, 48, 64];
const PHOSPHOR_CELL = 96;

function PhosphorGlyph({ svg, size }: { svg?: string; size: number }) {
  if (!svg) return <span className="text-xs" style={{ color: "var(--text-muted)" }}>&mdash;</span>;
  return <span aria-hidden style={{ width: size, height: size, display: "inline-flex" }} dangerouslySetInnerHTML={{ __html: svg }} />;
}

function IqonsGlyph({ icon, weight, size }: { icon: ManifestIcon | null; weight: DisplayWeight; size: number }) {
  const Cmp = icon ? icons[icon.name] : null;
  if (!icon || !Cmp) return <span className="text-xs" style={{ color: "var(--text-muted)" }}>&mdash;</span>;
  return (
    <span style={{ opacity: hasWeight(icon, weight) ? 1 : 0.45 }} title={hasWeight(icon, weight) ? undefined : `No ${weight} artwork, showing regular`}>
      <Cmp weight={weight} size={size} aria-hidden />
    </span>
  );
}

export function Coverage({ manifest, required, phosphor = null }: { manifest: ManifestIcon[]; required: RequiredIcon[]; phosphor?: PhosphorArt | null }) {
  const [filter, setFilter] = useState<Filter>("suggested");
  const [productOnly, setProductOnly] = useState(true);
  const [weight, setWeight] = useState<DisplayWeight>("regular");
  const [size, setSize] = useState(32);

  const rows = useMemo(
    () =>
      required
        .filter((r) => !productOnly || r.scope === "product")
        .map((r) => {
          const match = matchRequired(r, manifest);
          const exact = match.exact;
          const suggested = r.noMatch ? [] : match.suggested;
          const status: "built" | "suggested" | "missing" = exact ? "built" : suggested.length ? "suggested" : "missing";
          const shownIcons = exact ? [exact.icon] : suggested.map((m) => m.icon);
          const builtAs = exact && exact.icon.name !== r.name ? exact.icon.name : null;
          const weights = exact ? (exact.icon.uniformWeights ? ["same at every weight"] : exact.icon.weights) : [];
          return { ...r, status, shownIcons, builtAs, weights, suggested };
        }),
    [manifest, required, productOnly],
  );

  const count = (s: string) => rows.filter((r) => r.status === s).length;
  const built = count("built");
  const suggested = count("suggested");
  const shown = rows.filter((r) => filter === "all" || filter === r.status);
  const pct = rows.length ? Math.round((built / rows.length) * 100) : 0;
  const iqonsCell = Math.max(PHOSPHOR_CELL, size * 2 + 12);

  return (
    <div className="flex flex-col flex-1 min-h-0 pt-6">
      <div className="flex items-center gap-6 shrink-0">
        <div>
          <p className="text-2xl font-semibold tabular-nums" style={{ color: "var(--text-primary)" }}>
            {built} / {rows.length} <span className="text-base font-normal" style={{ color: "var(--text-muted)" }}>({pct}%)</span>
          </p>
          <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
            Phosphor names IX imports that this library provides{suggested ? `, plus ${suggested} that look built under another name` : ""}
          </p>
        </div>
        <div className="flex-1 rounded-full overflow-hidden" style={{ height: 6, background: "var(--surface-active)" }}>
          <div style={{ width: `${pct}%`, height: "100%", background: "var(--brand-primary)" }} />
        </div>
      </div>

      <div className="flex items-center gap-1.5 mt-5 pb-4 shrink-0" style={{ borderBottom: "1px solid var(--border-default)" }}>
        {(["suggested", "missing", "built", "all"] as Filter[]).map((f) => (
          <Chip key={f} active={filter === f} onClick={() => setFilter(f)}>
            {FILTER_LABELS[f]}{f === "all" ? "" : ` (${count(f)})`}
          </Chip>
        ))}
        <span className="mx-2" style={{ width: 1, height: 20, background: "var(--border-default)" }} />
        {WEIGHTS.map((w) => (
          <Chip key={w} active={weight === w} onClick={() => setWeight(w)}>
            {WEIGHT_LABELS[w]}
          </Chip>
        ))}
        <span className="mx-2" style={{ width: 1, height: 20, background: "var(--border-default)" }} />
        {SIZES.map((s) => (
          <Chip key={s} active={size === s} onClick={() => setSize(s)}>
            {s}
          </Chip>
        ))}
        <span className="flex-1" />
        <Chip active={productOnly} onClick={() => setProductOnly(!productOnly)}>
          {productOnly ? "Product only" : "Including lab and demos"}
        </Chip>
      </div>

      <div className="custom-scroll page-scroll flex-1 overflow-y-auto pb-8">
        <div className="flex items-center gap-4 text-xs pt-3 pb-2" style={{ color: "var(--text-muted)" }}>
          <span style={{ width: 8 }} />
          <span className="text-center" style={{ width: PHOSPHOR_CELL }}>Phosphor{phosphor ? ` ${phosphor.version}` : ""}</span>
          <span className="text-center" style={{ width: iqonsCell }}>IQons</span>
          {!phosphor && <span>Phosphor artwork not found: install @phosphor-icons/react in this repo, ~/ix-clone or ~/Projects/ix, or set PHOSPHOR_NODE_MODULES.</span>}
        </div>
        {shown.map((r) => (
          <div key={r.name} className="flex items-center gap-4 text-sm" style={{ height: size + 24, borderBottom: "1px solid var(--border-subtle)" }}>
            <span className="inline-block rounded-full" style={{ width: 8, height: 8, background: r.status === "built" ? "var(--success)" : r.status === "suggested" ? "var(--warning, #d97706)" : "var(--border-strong)" }} />
            <span className="flex items-center justify-center" style={{ width: PHOSPHOR_CELL, height: size, color: "var(--icon-fill)" }}>
              <PhosphorGlyph svg={phosphor?.icons[r.phosphor]?.[weight]} size={size} />
            </span>
            <span className="flex items-center justify-center gap-3" style={{ width: iqonsCell, height: size, color: "var(--icon-fill)" }}>
              {r.shownIcons.length ? r.shownIcons.map((i) => <IqonsGlyph key={i.name} icon={i} weight={weight} size={size} />) : <IqonsGlyph icon={null} weight={weight} size={size} />}
            </span>
            <span className="flex-1 truncate" style={{ color: "var(--text-primary)", fontFamily: "var(--font-geist-mono), monospace" }}>{r.name}</span>
            <span className="tabular-nums text-xs" style={{ color: "var(--text-muted)", width: 80 }}>{r.uses ? `${r.uses} uses` : "lab/demos"}</span>
            <span className="text-xs" style={{ color: "var(--text-secondary)", width: 260 }}>
              {r.status === "built"
                ? r.builtAs ? `as ${r.builtAs}` : r.weights.join(" · ")
                : r.status === "suggested"
                  ? r.suggested.map((m) => `${m.icon.name} (${m.via})`).join(" · ")
                  : "not built"}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

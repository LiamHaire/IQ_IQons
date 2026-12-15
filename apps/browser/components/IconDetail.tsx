"use client";

import { useEffect, useRef, useState } from "react";
import { WEIGHT_LABELS, hasWeight } from "../lib/types";
import type { DisplayWeight, ManifestIcon } from "../lib/types";
import { Chip } from "./Chip";
import { CodeTabs } from "./CodeTabs";
import { PACKAGE, installTabs } from "../lib/snippets";
import { icons } from "../lib/icons";
import { displayName } from "../lib/display-name";

const WEIGHTS: DisplayWeight[] = ["regular", "duotone", "fill"];
const LEGIBILITY_SIZES = [14, 16, 18, 20];

type Props = { icon: ManifestIcon | null; initialWeight: DisplayWeight; dark: boolean; onToggleTheme: () => void; onClose: () => void };

export function IconDetail({ icon, initialWeight, dark, onToggleTheme, onClose }: Props) {
  const [weight, setWeight] = useState<DisplayWeight>(initialWeight);
  const [svg, setSvg] = useState("");
  const previewRef = useRef<SVGSVGElement>(null);

  useEffect(() => setWeight(initialWeight), [icon, initialWeight]);
  useEffect(() => {
    if (previewRef.current) {
      setSvg(previewRef.current.outerHTML.replace(' width="128" height="128"', ' width="24" height="24"').replace(' aria-hidden="true"', ""));
    }
  }, [icon, weight]);
  useEffect(() => {
    if (!icon) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [icon, onClose]);

  if (!icon) return null;
  const Cmp = icons[icon.name];
  const usage = `<${icon.name}${weight === "regular" ? "" : ` weight="${weight}"`} size={20} />`;
  const synonyms = [...new Set([...icon.aliases, ...icon.keywords].map((s) => s.trim()).filter(Boolean))];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: "rgba(0,0,0,0.4)" }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label={displayName(icon.name)}
        className="custom-scroll overflow-y-auto"
        style={{ width: 640, maxHeight: "90vh", background: "var(--surface-raised)", border: "1px solid var(--border-default)", borderRadius: 16, padding: 28, boxShadow: "var(--shadow-lg)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-lg font-semibold" style={{ color: "var(--text-primary)" }}>{displayName(icon.name)}</h2>
            <p className="text-sm mt-0.5" style={{ color: "var(--text-secondary)" }}>
              {icon.category} · {icon.id}
              {icon.description ? ` · ${icon.description}` : ""}
            </p>
          </div>
          <button onClick={onClose} aria-label="Close" className="text-sm" style={{ color: "var(--text-muted)", background: "none", border: "none", cursor: "pointer" }}>
            Esc
          </button>
        </div>

        <div className="flex items-center justify-between gap-3 mt-5">
          <div className="flex items-center gap-1.5">
            {WEIGHTS.map((w) => (
              <Chip key={w} active={weight === w} onClick={() => setWeight(w)}>
                {WEIGHT_LABELS[w]}
                {!hasWeight(icon, w) ? " (fallback)" : ""}
              </Chip>
            ))}
          </div>
          <button
            onClick={onToggleTheme}
            className="px-3 rounded-lg text-sm shrink-0"
            style={{ height: 32, border: "1px solid var(--border-default)", color: "var(--text-secondary)", background: "transparent", cursor: "pointer" }}
          >
            {dark ? "Light" : "Dark"} mode
          </button>
        </div>

        <div className="flex items-center justify-center mt-4 rounded-xl" style={{ height: 180, background: "var(--surface)", border: "1px solid var(--border-default)", color: "var(--icon-fill)" }}>
          <Cmp ref={previewRef} weight={weight} size={128} aria-hidden />
        </div>

        {synonyms.length > 0 && (
          <>
            <p className="text-xs font-semibold uppercase tracking-widest mt-5 mb-2" style={{ color: "var(--text-muted)" }}>
              Synonyms
            </p>
            <div className="flex flex-wrap gap-1.5">
              {synonyms.map((s) => (
                <span
                  key={s}
                  className="px-2.5 text-xs rounded-full inline-flex items-center"
                  style={{ height: 24, border: "1px solid var(--border-default)", color: "var(--text-secondary)", background: "var(--surface)" }}
                >
                  {s}
                </span>
              ))}
            </div>
          </>
        )}

        <p className="text-xs font-semibold uppercase tracking-widest mt-5 mb-2" style={{ color: "var(--text-muted)" }}>
          Legibility
        </p>
        <div className="flex items-end gap-6 px-4 py-3 rounded-xl" style={{ background: "var(--surface)", border: "1px solid var(--border-default)", color: "var(--icon-fill)" }}>
          {LEGIBILITY_SIZES.map((s) => (
            <div key={s} className="flex flex-col items-center gap-1.5">
              <Cmp weight={weight} size={s} aria-hidden />
              <span className="text-xs tabular-nums" style={{ color: "var(--text-muted)" }}>{s}</span>
            </div>
          ))}
        </div>

        <CodeTabs
          label="Use"
          tabs={[
            { id: "react", label: "React", code: `import { ${icon.name} } from "${PACKAGE}";\n\n${usage}`, accent: icon.name },
            ...installTabs(),
            { id: "svg", label: "SVG", code: svg, scroll: true },
          ]}
        />
      </div>
    </div>
  );
}


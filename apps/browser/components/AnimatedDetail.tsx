"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { WEIGHT_LABELS } from "../lib/types";
import type { AnimatedIcon, DisplayWeight } from "../lib/types";
import { prefersReducedMotion } from "../lib/motion";
import { Chip } from "./Chip";
import { CodeTabs } from "./CodeTabs";
import { PACKAGE, installTabs } from "../lib/snippets";
import { AnimatedGlyph, componentName, iconLabel } from "./AnimatedGlyph";

const WEIGHTS: DisplayWeight[] = ["regular", "duotone", "fill"];
const LEGIBILITY_SIZES = [14, 16, 18, 20];

type Props = { icon: AnimatedIcon | null; initialWeight: DisplayWeight; dark: boolean; onToggleTheme: () => void; onClose: () => void };

const Label = ({ children }: { children: ReactNode }) => (
  <p className="text-xs font-semibold uppercase tracking-widest mt-5 mb-2" style={{ color: "var(--text-muted)" }}>{children}</p>
);

const Tags = ({ items }: { items: string[] }) => (
  <div className="flex flex-wrap gap-1.5">
    {items.map((s) => (
      <span
        key={s}
        className="px-2.5 text-xs rounded-full inline-flex items-center"
        style={{ height: 24, border: "1px solid var(--border-default)", color: "var(--text-secondary)", background: "var(--surface)" }}
      >
        {s}
      </span>
    ))}
  </div>
);

export function AnimatedDetail({ icon, initialWeight, dark, onToggleTheme, onClose }: Props) {
  const [weight, setWeight] = useState<DisplayWeight>(initialWeight);
  const [playing, setPlaying] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => setWeight(initialWeight), [icon, initialWeight]);
  // Plays once on open, unless the user asked their system for reduced motion.
  useEffect(() => {
    if (!icon) return;
    const r = prefersReducedMotion();
    setReduced(r);
    setPlaying(!r);
    return () => setPlaying(false);
  }, [icon]);
  useEffect(() => {
    if (!icon) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [icon, onClose]);

  if (!icon) return null;
  const name = componentName(icon.id);
  const weightProp = weight === "regular" ? "" : ` weight="${weight}"`;
  const importLine = `import { ${name} } from "${PACKAGE}/animated";`;
  const aliases = [...new Set(icon.aliases.map((s) => s.trim()).filter(Boolean))];
  const tags = [...new Set(icon.keywords.map((s) => s.trim()).filter(Boolean))];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: "rgba(0,0,0,0.4)" }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label={iconLabel(icon.id)}
        className="custom-scroll overflow-y-auto"
        style={{ width: 640, maxHeight: "90vh", background: "var(--surface-raised)", border: "1px solid var(--border-default)", borderRadius: 16, padding: 28, boxShadow: "var(--shadow-lg)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between">
          <h2 className="text-lg font-semibold" style={{ color: "var(--text-primary)" }}>{iconLabel(icon.id)}</h2>
          <button onClick={onClose} aria-label="Close" className="text-sm" style={{ color: "var(--text-muted)", background: "none", border: "none", cursor: "pointer" }}>
            Esc
          </button>
        </div>

        <div className="flex items-center justify-between gap-3 mt-5">
          <div className="flex items-center gap-1.5">
            {WEIGHTS.map((w) => (
              <Chip key={w} active={weight === w} onClick={() => setWeight(w)}>{WEIGHT_LABELS[w]}</Chip>
            ))}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setPlaying(icon.loop ? !playing : true)}
              disabled={(!icon.loop && playing) || reduced}
              className="px-3 rounded-lg text-sm"
              style={{ height: 32, border: "1px solid var(--border-default)", color: "var(--text-secondary)", background: "transparent", cursor: (!icon.loop && playing) || reduced ? "default" : "pointer", opacity: (!icon.loop && playing) || reduced ? 0.5 : 1 }}
            >
              {icon.loop && playing ? "Stop" : "Play"}
            </button>
            <button
              onClick={onToggleTheme}
              className="px-3 rounded-lg text-sm"
              style={{ height: 32, border: "1px solid var(--border-default)", color: "var(--text-secondary)", background: "transparent", cursor: "pointer" }}
            >
              {dark ? "Light" : "Dark"} mode
            </button>
          </div>
        </div>

        <div
          className="flex items-center justify-center mt-4 rounded-xl"
          style={{ height: 200, background: "var(--surface)", border: "1px solid var(--border-default)", color: "var(--icon-fill)" }}
          data-testid="animated-detail-preview"
          onMouseEnter={() => !reduced && setPlaying(true)}
        >
          <AnimatedGlyph icon={icon} weight={weight} size={128} playing={playing} onFinished={icon.loop ? undefined : () => setPlaying(false)} />
        </div>
        {reduced && (
          <p className="text-xs mt-2" style={{ color: "var(--text-muted)" }}>
            Reduced motion is on in your system settings, so the animation is disabled.
          </p>
        )}

        {aliases.length > 0 && (
          <>
            <Label>Aliases</Label>
            <Tags items={aliases} />
          </>
        )}
        {tags.length > 0 && (
          <>
            <Label>Tags</Label>
            <Tags items={tags} />
          </>
        )}

        <Label>Animation</Label>
        <ul className="text-sm flex flex-col gap-1.5" style={{ color: "var(--text-secondary)", listStyle: "disc", paddingLeft: 18 }}>
          {icon.loop ? (
            <>
              <li>Nothing plays by default. Set <code>playing</code> to true to start it, for example while something is loading.</li>
              <li>It loops for as long as <code>playing</code> is true. Set it back to false to stop it. <code>onAnimationEnd</code> never fires for a loop.</li>
            </>
          ) : (
            <>
              <li>Nothing plays by default. Set <code>playing</code> to true when the animation should run.</li>
              <li>It plays once each time <code>playing</code> becomes true. Set it back to false in <code>onAnimationEnd</code> so it can replay.</li>
              <li>Play on hover (or any other event) by wiring it in your app, as in the On hover tab below.</li>
            </>
          )}
        </ul>

        <Label>Legibility</Label>
        <div className="flex items-end gap-6 px-4 py-3 rounded-xl" style={{ background: "var(--surface)", border: "1px solid var(--border-default)", color: "var(--icon-fill)" }}>
          {LEGIBILITY_SIZES.map((s) => (
            <div key={s} className="flex flex-col items-center gap-1.5">
              <AnimatedGlyph icon={icon} weight={weight} size={s} playing={false} />
              <span className="text-xs tabular-nums" style={{ color: "var(--text-muted)" }}>{s}</span>
            </div>
          ))}
        </div>

        <CodeTabs
          label="Use"
          tabs={
            icon.loop
              ? [
                  { id: "react", label: "React", code: `${importLine}\n\n<${name}${weightProp}\n  size={24}\n  playing={isLoading}\n/>`, accent: name },
                  ...installTabs(),
                ]
              : [
                  {
                    id: "react",
                    label: "React",
                    code: `${importLine}\n\nconst [playing, setPlaying] = useState(false);\n\n<${name}${weightProp}\n  size={24}\n  playing={playing}\n  onAnimationEnd={() => setPlaying(false)}\n/>\n\n// e.g. when a notification arrives:\nsetPlaying(true);`,
                    accent: name,
                  },
                  {
                    id: "hover",
                    label: "On hover",
                    code: `${importLine}\n\nconst [playing, setPlaying] = useState(false);\n\n<${name}${weightProp}\n  size={24}\n  playing={playing}\n  onMouseEnter={() => setPlaying(true)}\n  onAnimationEnd={() => setPlaying(false)}\n/>`,
                    accent: name,
                  },
                  ...installTabs(),
                ]
          }
        />
      </div>
    </div>
  );
}

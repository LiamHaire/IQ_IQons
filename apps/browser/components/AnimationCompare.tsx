"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { WEIGHT_LABELS } from "../lib/types";
import type { AnimatedIcon, DisplayWeight } from "../lib/types";
import { prefersReducedMotion } from "../lib/motion";
import { useTheme } from "../lib/theme";
import { Chip } from "./Chip";
import { Logo } from "./Logo";
import { AnimatedGlyph, iconLabel } from "./AnimatedGlyph";

const WEIGHTS: DisplayWeight[] = ["regular", "duotone", "fill"];
const PREVIEW_SIZE = 288;

export function AnimationCompare({ icons }: { icons: AnimatedIcon[] }) {
  const { dark, toggle } = useTheme();
  const [weight, setWeight] = useState<DisplayWeight>("regular");
  const [playing, setPlaying] = useState<Record<string, boolean>>({});
  const [reduced, setReduced] = useState(false);
  useEffect(() => setReduced(prefersReducedMotion()), []);

  // Each animation has its own length, so each one clears its own flag when it finishes; a shared flag would be reset
  // by whichever finishes first and cut the others short.
  const anyPlaying = icons.some((i) => playing[i.id]);
  const playAll = () => setPlaying(Object.fromEntries(icons.map((i) => [i.id, true])));
  const playOne = (id: string) => setPlaying((p) => ({ ...p, [id]: true }));
  const toggleOne = (id: string) => setPlaying((p) => ({ ...p, [id]: !p[id] }));
  const finished = (id: string) => setPlaying((p) => ({ ...p, [id]: false }));

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <header className="flex items-center justify-between shrink-0" style={{ height: 72 }}>
        <div className="flex items-center gap-6">
          <Logo dark={dark} />
          <Link href="/animated" className="text-sm" style={{ color: "var(--text-link)" }}>← Animated icons</Link>
        </div>
        <button
          onClick={toggle}
          className="px-3 rounded-lg text-sm"
          style={{ height: 32, border: "1px solid var(--border-default)", color: "var(--text-secondary)", background: "transparent", cursor: "pointer" }}
        >
          {dark ? "Light" : "Dark"} mode
        </button>
      </header>
      <hr style={{ border: "none", borderTop: "1px solid var(--border-default)", margin: 0 }} />

      <div className="flex items-center justify-between shrink-0" style={{ paddingTop: 24 }}>
        <h1 className="text-xl font-semibold" style={{ color: "var(--text-primary)" }}>
          Compare animations
          <span className="ml-3 text-sm font-normal tabular-nums" style={{ color: "var(--text-muted)" }}>{icons.length} side by side</span>
        </h1>
        <div className="flex items-center gap-1.5">
          {WEIGHTS.map((w) => (
            <Chip key={w} active={weight === w} onClick={() => setWeight(w)}>{WEIGHT_LABELS[w]}</Chip>
          ))}
        </div>
      </div>

      <div className="custom-scroll flex-1 overflow-y-auto flex flex-col items-center" style={{ paddingTop: 24, paddingBottom: 32 }}>
        <button
          onClick={playAll}
          disabled={anyPlaying || reduced}
          className="rounded-xl text-base font-medium"
          style={{
            height: 44,
            padding: "0 32px",
            background: "var(--text-primary)",
            color: "var(--text-inverse)",
            border: "none",
            cursor: anyPlaying || reduced ? "default" : "pointer",
            opacity: anyPlaying || reduced ? 0.5 : 1,
          }}
        >
          Play all
        </button>
        {reduced && (
          <p className="text-xs mt-3" style={{ color: "var(--text-muted)" }}>
            Reduced motion is on in your system settings, so the animations are disabled.
          </p>
        )}

        <div className="w-full grid gap-5" style={{ marginTop: 24, gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))" }}>
          {icons.map((icon) => (
            <section
              key={icon.id}
              data-testid={`compare-panel-${icon.id}`}
              className="flex flex-col items-center gap-4 rounded-2xl"
              style={{ padding: 24, background: "var(--surface)", border: "1px solid var(--border-default)", color: "var(--icon-fill)" }}
            >
              {/* The dashed box is the 24x24 frame: the flight is clipped by it, so this is where it enters and exits. */}
              <div style={{ width: PREVIEW_SIZE, height: PREVIEW_SIZE, outline: "1px dashed var(--border-default)" }}>
                <AnimatedGlyph icon={icon} weight={weight} size={PREVIEW_SIZE} playing={!!playing[icon.id]} onFinished={icon.loop ? undefined : () => finished(icon.id)} />
              </div>
              {/* A looping animation never finishes by itself, so its button switches between Play and Stop. */}
              <button
                onClick={() => (icon.loop ? toggleOne(icon.id) : playOne(icon.id))}
                disabled={(!icon.loop && !!playing[icon.id]) || reduced}
                aria-label={`${icon.loop && playing[icon.id] ? "Stop" : "Play"} ${iconLabel(icon.id)}`}
                className="px-5 rounded-lg text-sm"
                style={{
                  height: 36,
                  border: "1px solid var(--border-default)",
                  color: "var(--text-primary)",
                  background: "var(--surface-raised)",
                  cursor: (!icon.loop && playing[icon.id]) || reduced ? "default" : "pointer",
                  opacity: (!icon.loop && playing[icon.id]) || reduced ? 0.5 : 1,
                }}
              >
                {icon.loop && playing[icon.id] ? "Stop" : "Play"}
              </button>
              <div className="text-center">
                <h2 className="text-base font-semibold" style={{ color: "var(--text-primary)" }}>{iconLabel(icon.id)}</h2>
                <p className="text-xs mt-1" style={{ color: "var(--text-secondary)" }}>{icon.description}</p>
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}

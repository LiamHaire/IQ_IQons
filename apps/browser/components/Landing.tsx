"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { ElementType, ReactNode } from "react";
import type { AnimatedIcon, ManifestIcon } from "../lib/types";
import { icons } from "../lib/icons";
import { prefersReducedMotion } from "../lib/motion";
import { useTheme } from "../lib/theme";
import { ApproveButton, DownloadButton, SendButton } from "@iq/iqons/buttons";
import { AnimatedGlyph } from "./AnimatedGlyph";
import { ANIMATED_BUTTON_COUNT } from "./ButtonsBrowser";
import { DemoButtonLook } from "./DemoButton";

const FLAT_PREVIEW = 12;
const PREVIEW_IDS = ["magnifying-glass", "bell", "calendar", "user", "gear", "lock", "chart-bar", "folder", "wallet", "shield", "envelope", "scales"];

const SHOWCASE_IDS = ["bell", "paper-plane", "bouncing-dots", "task"];
const REPLAY_GAP = 900;

function ShowcaseIcon({ icon, delay }: { icon: AnimatedIcon; delay: number }) {
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const t = setTimeout(() => setPlaying(true), delay);
    return () => clearTimeout(t);
  }, [delay]);

  // One-shot animations replay after a short rest; loaders just keep going.
  useEffect(() => {
    if (playing || icon.loop || prefersReducedMotion()) return;
    const t = setTimeout(() => setPlaying(true), REPLAY_GAP);
    return () => clearTimeout(t);
  }, [playing, icon.loop]);

  return <AnimatedGlyph icon={icon} weight="regular" size={56} playing={playing} onFinished={icon.loop ? undefined : () => setPlaying(false)} />;
}

// The tile is a link, so the buttons in it are only look-alikes (spans, not buttons). Each plays its whole sequence on its own, over and over, the three
// a little apart: idle for a while, then working, then done.
interface ShowcaseSpec {
  Button: ElementType;
  label: string;
  stages: [string, string, string];
  /** How long it stays in each stage before the next. */
  waits: [number, number, number];
  /** Where it starts in the cycle, so the three do not move together. */
  offset: number;
}

const SHOWCASE_BUTTONS: ShowcaseSpec[] = [
  { Button: SendButton, label: "Send", stages: ["idle", "sending", "sent"], waits: [1500, 600, 2000], offset: 0 },
  { Button: DownloadButton, label: "Download", stages: ["idle", "downloading", "downloaded"], waits: [1500, 1800, 2000], offset: 500 },
  { Button: ApproveButton, label: "Approve", stages: ["idle", "approving", "approved"], waits: [1500, 500, 2000], offset: 1000 },
];

function ShowcaseButton({ spec }: { spec: ShowcaseSpec }) {
  const [stage, setStage] = useState(0);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const t = setTimeout(() => setStarted(true), spec.offset);
    return () => clearTimeout(t);
  }, [spec.offset]);

  useEffect(() => {
    if (!started) return;
    const t = setTimeout(() => setStage((stage + 1) % 3), spec.waits[stage]);
    return () => clearTimeout(t);
  }, [started, stage, spec.waits]);

  const Button = spec.Button;
  return (
    <Button button={DemoButtonLook} status={spec.stages[stage]} className="w-40">
      {spec.label}
    </Button>
  );
}

function ButtonShowcase() {
  return (
    <div aria-hidden className="flex flex-col items-center gap-5">
      {SHOWCASE_BUTTONS.map((spec) => (
        <ShowcaseButton key={spec.label} spec={spec} />
      ))}
    </div>
  );
}

export function Landing({ manifest, animated }: { manifest: ManifestIcon[]; animated: AnimatedIcon[] }) {
  const { dark, toggle } = useTheme();
  const categories = new Set(manifest.map((i) => i.category));
  const weights = new Set(manifest.flatMap((i) => i.weights));
  const styleCount = ["regular", "duotone", "fill"].filter((w) => weights.has(w)).length;

  const find = (id: string) => manifest.find((i) => i.id === id);
  const preview = PREVIEW_IDS.map(find).filter((i): i is ManifestIcon => !!i).slice(0, FLAT_PREVIEW);
  const showcase = SHOWCASE_IDS.map((id) => animated.find((i) => i.id === id)).filter((i): i is AnimatedIcon => !!i);

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <header className="flex items-center justify-end shrink-0" style={{ height: 72 }}>
        <button
          onClick={toggle}
          className="px-3 rounded-lg text-sm"
          style={{ height: 32, border: "1px solid var(--border-default)", color: "var(--text-secondary)", background: "transparent", cursor: "pointer" }}
        >
          {dark ? "Light" : "Dark"} mode
        </button>
      </header>

      <main className="custom-scroll page-scroll flex-1 overflow-y-auto pb-12 flex flex-col">
        <div className="mx-auto my-auto w-full" style={{ maxWidth: 1280 }}>
          <div className="flex flex-col items-center text-center mb-12">
            <h1>
              <img
                src="/iqons-logo.svg"
                alt="IQONS"
                width={216}
                height={48}
                style={{ height: 48, width: "auto", filter: dark ? "invert(1) hue-rotate(180deg)" : undefined }}
              />
            </h1>
            <p className="mt-4 text-base" style={{ color: "var(--text-secondary)" }}>
              A carefully considered library of icons for IQ
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", gap: 16 }}>
            <Tile
              href="/icons"
              badge={`${manifest.length} icons`}
              title="Flat icons"
              description="Outline, duo-tone and fill artwork on a shared grid, searchable by name, synonym and category."
              stats={[
                { value: manifest.length, label: "Icons" },
                { value: categories.size, label: "Categories" },
                { value: styleCount, label: "Styles" },
              ]}
            >
              <div className="grid grid-cols-4 gap-x-10 gap-y-8 justify-items-center" style={{ color: "var(--icon-fill)" }}>
                {preview.map((i) => {
                  const Cmp = icons[i.name];
                  return <Cmp key={i.name} size={32} aria-hidden />;
                })}
              </div>
            </Tile>

            <Tile
              href="/animated"
              badge={`${animated.length} icons`}
              title="Animated icons"
              description="Loading animations in place of spinners, plus interaction states such as a ringing notification bell."
              stats={[
                { value: animated.filter((i) => i.loop).length, label: "Loaders" },
                { value: animated.filter((i) => !i.loop).length, label: "Interactions" },
                { value: 3, label: "Styles" },
              ]}
            >
              <div className="flex items-center gap-12" style={{ color: "var(--icon-fill)" }}>
                {showcase.map((i, n) => (
                  <ShowcaseIcon key={i.id} icon={i} delay={n * 350} />
                ))}
              </div>
            </Tile>

            <Tile
              href="/buttons"
              badge={`${ANIMATED_BUTTON_COUNT} buttons`}
              title="Animated buttons"
              description="Design system buttons with the motion built in: send, download and approve, each confirming with a check in a circle."
              stats={[
                { value: ANIMATED_BUTTON_COUNT, label: "Buttons" },
                { value: 3, label: "States each" },
                { value: "CSS", label: "No runtime cost" },
              ]}
            >
              <ButtonShowcase />
            </Tile>
          </div>
        </div>
      </main>
    </div>
  );
}

type Stat = { value: number | string; label: string };

function Tile({ href, badge, title, description, stats, children }: { href: string; badge: string; title: string; description: string; stats: Stat[]; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="flex flex-col items-center text-center rounded-2xl"
      style={{ minHeight: 520, padding: 24, border: "1px solid var(--border-default)", background: "var(--surface)", color: "inherit", textDecoration: "none", transition: "background var(--duration-fast) var(--ease-default)" }}
      onMouseEnter={(e) => (e.currentTarget.style.background = "var(--surface-hover)")}
      onMouseLeave={(e) => (e.currentTarget.style.background = "var(--surface)")}
    >
      <span className="text-xs font-medium px-3 rounded-full inline-flex items-center" style={{ height: 28, background: "var(--surface-active)", color: "var(--text-primary)" }}>
        {badge}
      </span>

      <div className="flex flex-1 items-center justify-center py-8">{children}</div>

      <div className="flex items-center justify-center gap-2 text-lg font-semibold" style={{ color: "var(--text-primary)" }}>
        {title}
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M4.5 11.5 11.5 4.5M5.5 4.5h6v6" />
        </svg>
      </div>
      <p className="text-sm mt-1.5" style={{ color: "var(--text-secondary)" }}>{description}</p>

      <div className="grid grid-cols-3 gap-4 mt-5 pt-5 w-full" style={{ borderTop: "1px solid var(--border-default)" }}>
        {stats.map((s) => (
          <div key={s.label}>
            <div className="text-lg font-semibold tabular-nums" style={{ color: "var(--text-primary)" }}>{s.value}</div>
            <div className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>{s.label}</div>
          </div>
        ))}
      </div>
    </Link>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import type { CodeTab } from "../lib/snippets";
import { icons } from "../lib/icons";

const MONO = "var(--font-geist-mono), monospace";
const LINE_HEIGHT = 18;
const PAD_Y = 12;
const SCROLL_LINES = 5;

// Tabs for the different ways of getting an icon into a project, attached to a code panel with a copy button.
export function CodeTabs({ label, tabs }: { label: string; tabs: CodeTab[] }) {
  const [activeId, setActiveId] = useState(tabs[0].id);
  const [copied, setCopied] = useState(false);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const active = tabs.find((t) => t.id === activeId) ?? tabs[0];
  const CopyIcon = icons.CopyIcon;
  const CheckIcon = icons.CheckIcon;
  const parts = active.accent && active.code.includes(active.accent) ? active.code.split(active.accent) : [active.code];
  // One height for every tab, so switching tabs never resizes the dialog: the tallest tab (a scroll tab counts as 5 lines),
  // plus the panel's 1px borders.
  const lines = Math.max(...tabs.map((t) => (t.scroll ? SCROLL_LINES : t.code.split("\n").length)));
  const panelHeight = lines * LINE_HEIGHT + PAD_Y * 2 + 2;

  const select = (id: string) => {
    setActiveId(id);
    setCopied(false);
  };
  const onKeyDown = (e: KeyboardEvent, index: number) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = tabs[(index + step + tabs.length) % tabs.length];
    select(next.id);
    tabRefs.current[next.id]?.focus();
  };
  const copy = async () => {
    await navigator.clipboard.writeText(active.code);
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1200);
  };

  return (
    <div className="mt-5">
      <p className="text-xs font-semibold uppercase tracking-widest mb-2" style={{ color: "var(--text-muted)" }}>{label}</p>
      <div role="tablist" aria-label={label} className="flex gap-1">
        {tabs.map((t, i) => {
          const selected = t.id === active.id;
          return (
            <button
              key={t.id}
              ref={(el) => { tabRefs.current[t.id] = el; }}
              role="tab"
              type="button"
              id={`code-tab-${t.id}`}
              aria-selected={selected}
              aria-controls="code-tabpanel"
              tabIndex={selected ? 0 : -1}
              onClick={() => select(t.id)}
              onKeyDown={(e) => onKeyDown(e, i)}
              className="px-3.5 text-xs"
              style={{
                height: 30,
                fontFamily: MONO,
                cursor: "pointer",
                borderRadius: "8px 8px 0 0",
                borderStyle: "solid",
                borderWidth: "1px 1px 0",
                borderColor: selected ? "var(--text-primary)" : "var(--border-default)",
                background: selected ? "var(--text-primary)" : "var(--surface-raised)",
                color: selected ? "var(--text-inverse)" : "var(--text-secondary)",
              }}
            >
              {t.label}
            </button>
          );
        })}
      </div>
      <div
        role="tabpanel"
        id="code-tabpanel"
        aria-labelledby={`code-tab-${active.id}`}
        className="relative"
        style={{ height: panelHeight, background: "var(--surface)", border: "1px solid var(--border-default)", borderRadius: "0 8px 8px 8px" }}
      >
        <pre
          className="custom-scroll overflow-auto"
          style={{
            height: "100%",
            margin: 0,
            paddingTop: PAD_Y,
            paddingBottom: PAD_Y,
            paddingLeft: 14,
            paddingRight: 48,
            fontSize: 12,
            lineHeight: `${LINE_HEIGHT}px`,
            color: "var(--text-primary)",
            fontFamily: MONO,
            // Code keeps its line breaks and scrolls sideways (so the line count is exact); long raw data wraps and scrolls down.
            whiteSpace: active.scroll ? "pre-wrap" : "pre",
            wordBreak: active.scroll ? "break-all" : "normal",
          }}
        >
          {parts.map((part, i) => (
            <span key={i}>
              {i > 0 && <span style={{ color: "var(--text-link)" }}>{active.accent}</span>}
              {part}
            </span>
          ))}
        </pre>
        <button
          type="button"
          onClick={copy}
          aria-label={copied ? "Copied" : "Copy code"}
          title={copied ? "Copied" : "Copy code"}
          className="absolute flex items-center justify-center rounded-lg"
          style={{ top: 8, right: 8, width: 28, height: 28, border: "none", background: "transparent", color: "var(--text-secondary)", cursor: "pointer" }}
          onMouseEnter={(e) => (e.currentTarget.style.background = "var(--surface-hover)")}
          onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
        >
          {copied ? <CheckIcon size={16} aria-hidden /> : <CopyIcon size={16} aria-hidden />}
        </button>
      </div>
    </div>
  );
}

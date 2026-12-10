"use client";

import { useEffect, useRef, useState } from "react";

export const ALL_CATEGORIES = "all";

export function CategorySelect({
  value,
  categories,
  counts,
  total,
  onChange,
}: {
  value: string;
  categories: string[];
  counts: Record<string, number>;
  total: number;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const active = value !== ALL_CATEGORIES;

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function pick(next: string) {
    onChange(next);
    setOpen(false);
  }

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="pl-3.5 pr-3 gap-1.5 text-sm rounded-full inline-flex items-center"
        style={{
          height: 32,
          background: active ? "var(--text-primary)" : "transparent",
          color: active ? "var(--text-inverse)" : "var(--text-secondary)",
          border: active ? "1.5px solid var(--text-primary)" : "1px solid var(--border-default)",
          cursor: "pointer",
          fontWeight: active ? 500 : 400,
        }}
      >
        Category: {active ? value : "All"}
        <svg
          width="12"
          height="12"
          viewBox="0 0 12 12"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
          style={{ transform: open ? "rotate(180deg)" : undefined, transition: "transform 150ms ease-out" }}
        >
          <path d="M2.5 4.5 6 8l3.5-3.5" />
        </svg>
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Category"
          className="custom-scroll absolute overflow-y-auto"
          style={{
            top: 38,
            left: 0,
            zIndex: 20,
            minWidth: 220,
            maxHeight: 360,
            padding: 6,
            background: "var(--surface)",
            border: "1px solid var(--border-default)",
            borderRadius: 12,
            boxShadow: "0 8px 24px rgba(0, 0, 0, 0.12)",
          }}
        >
          {[ALL_CATEGORIES, ...categories].map((c) => {
            const selected = c === value;
            return (
              <button
                key={c}
                role="option"
                aria-selected={selected}
                onClick={() => pick(c)}
                className="flex items-center justify-between w-full px-3 rounded-lg text-sm text-left"
                style={{
                  height: 34,
                  background: selected ? "var(--surface-active)" : "transparent",
                  color: selected ? "var(--text-primary)" : "var(--text-secondary)",
                  fontWeight: selected ? 500 : 400,
                  border: "none",
                  cursor: "pointer",
                }}
                onMouseEnter={(e) => {
                  if (!selected) e.currentTarget.style.background = "var(--surface-hover)";
                }}
                onMouseLeave={(e) => {
                  if (!selected) e.currentTarget.style.background = "transparent";
                }}
              >
                {c === ALL_CATEGORIES ? "All" : c}
                <span className="ml-4 text-xs tabular-nums" style={{ color: "var(--text-muted)" }}>
                  {c === ALL_CATEGORIES ? total : counts[c]}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

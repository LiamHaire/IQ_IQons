"use client";

import type { ReactNode } from "react";

export function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      onClick={onClick}
      className="px-3.5 text-sm rounded-full inline-flex items-center"
      style={{
        height: 32,
        background: active ? "var(--text-primary)" : "transparent",
        color: active ? "var(--text-inverse)" : "var(--text-secondary)",
        border: active ? "1.5px solid var(--text-primary)" : "1px solid var(--border-default)",
        cursor: "pointer",
        fontWeight: active ? 500 : 400,
      }}
    >
      {children}
    </button>
  );
}

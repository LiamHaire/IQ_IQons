import type { ButtonHTMLAttributes } from "react";

// A stand-in for the design system's ShadCN Button, only so the demos have something to wrap. It carries the same class recipe as the
// ShadCN button (inline-flex, gap-2, size-4 svg icons, h-9 px-4 and has-[>svg]:px-3, ring on focus) with this app's tokens.
const base =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-all disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:ring-[3px] focus-visible:ring-foreground/30 h-9 px-4 py-2 has-[>svg]:px-3 cursor-pointer";

const variants = {
  default: "bg-foreground text-foreground-inverse hover:bg-foreground/90",
  outline: "border border-border bg-surface-raised text-foreground hover:bg-surface-hover",
} as const;

export type DemoButtonVariant = keyof typeof variants;

export function DemoButton({ variant = "default", className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: DemoButtonVariant }) {
  return <button data-slot="button" className={`${base} ${variants[variant]} ${className}`} {...props} />;
}

// The same look as a span, for the landing tile: that tile is a link, and a button inside a link is not valid HTML.
export function DemoButtonLook({ variant = "default", className = "", type: _type, onClick: _onClick, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: DemoButtonVariant }) {
  return <span data-slot="button" className={`${base} ${variants[variant]} ${className}`} {...(props as object)} />;
}

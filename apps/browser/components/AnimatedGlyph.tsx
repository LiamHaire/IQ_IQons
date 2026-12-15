"use client";

import type { AnimatedIcon, DisplayWeight } from "../lib/types";
import { animatedIcons } from "../lib/icons";

export const iconLabel = (id: string) => id.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");

export const componentName = (id: string) => iconLabel(id).replace(/ /g, "") + "Animation";

export function AnimatedGlyph({ icon, weight, size, playing, onFinished }: { icon: AnimatedIcon; weight: DisplayWeight; size: number; playing: boolean; onFinished?: () => void }) {
  const Glyph = animatedIcons[componentName(icon.id)];
  if (!Glyph) return null;
  return <Glyph weight={weight} size={size} playing={playing} onAnimationEnd={onFinished} aria-hidden />;
}

export type ManifestIcon = {
  name: string;
  id: string;
  category: string;
  weights: string[];
  /** Deliberately one drawing at every weight (e.g. minus, menu), so no weight is a fallback. */
  uniformWeights?: boolean;
  description: string;
  keywords: string[];
  aliases: string[];
  replaces: string[];
};

export const hasWeight = (icon: Pick<ManifestIcon, "weights" | "uniformWeights">, weight: string) =>
  icon.uniformWeights === true || icon.weights.includes(weight);

export type RequiredIcon = { name: string; phosphor: string; uses: number; scope: string; noMatch?: boolean };

/** Phosphor artwork rendered as SVG markup, keyed by Phosphor component name then weight. */
export type PhosphorArt = { version: string; icons: Record<string, Record<string, string>> };

export type DisplayWeight = "regular" | "duotone" | "fill";

export const WEIGHT_LABELS: Record<DisplayWeight, string> = {
  regular: "Outline",
  duotone: "Duo-tone",
  fill: "Fill",
};

export type AnimatedIcon = {
  id: string;
  base: string;
  category: string;
  description: string;
  keywords: string[];
  aliases: string[];
  /** A loader: it runs for as long as it is playing and never ends on its own, so the app has to stop it. */
  loop?: boolean;
};

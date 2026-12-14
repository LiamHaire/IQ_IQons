export type ManifestIcon = {
  name: string;
  id: string;
  category: string;
  weights: string[];
  description: string;
  keywords: string[];
  aliases: string[];
  replaces: string[];
};

export type RequiredIcon = { name: string; phosphor: string; uses: number; scope: string };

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
  svgs: Partial<Record<DisplayWeight, string>>;
};

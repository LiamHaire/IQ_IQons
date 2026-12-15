import { describe, expect, it } from "vitest";
import { hasWeight } from "../lib/types";

describe("hasWeight", () => {
  it("is true only for the weights an icon is drawn in", () => {
    const icon = { weights: ["regular", "fill"] };
    expect(hasWeight(icon, "regular")).toBe(true);
    expect(hasWeight(icon, "fill")).toBe(true);
    expect(hasWeight(icon, "duotone")).toBe(false);
  });

  it("is true for every weight when the icon is deliberately the same at all of them", () => {
    const icon = { weights: ["regular"], uniformWeights: true };
    for (const w of ["regular", "fill", "duotone"]) expect(hasWeight(icon, w)).toBe(true);
  });
});

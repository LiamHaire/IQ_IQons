import { describe, expect, it } from "vitest";
import { differingWeights } from "../lib/weights.mjs";

const nodes = (d) => [{ tag: "path", attrs: { d }, children: [] }];

describe("differingWeights", () => {
  it("returns nothing when every weight is the same drawing", () => {
    expect(differingWeights({ regular: { nodes: nodes("M0 0") }, fill: { nodes: nodes("M0 0") }, duotone: { nodes: nodes("M0 0") } })).toEqual([]);
  });

  it("names each weight whose artwork differs from regular", () => {
    const w = { regular: { nodes: nodes("M0 0") }, fill: { nodes: nodes("M1 1") }, duotone: { nodes: nodes("M0 0") }, bold: { nodes: nodes("M2 2") } };
    expect(differingWeights(w)).toEqual(["fill", "bold"]);
  });

  it("is fine with an icon that only has regular", () => {
    expect(differingWeights({ regular: { nodes: nodes("M0 0") } })).toEqual([]);
  });
});

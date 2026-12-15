import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { TwinklingDotsAnimation } from "../src/animated.js";

const svg = (props: Parameters<typeof TwinklingDotsAnimation>[0] = {}) => render(<TwinklingDotsAnimation {...props} />).container.querySelector("svg")!;
const css = () => svg().querySelector("style")!.textContent!;
const dots = () => [...svg().querySelectorAll("circle")];

describe("twinkling dots animation", () => {
  it("is the Figma nine-dot grid: r=2 at 5, 12 and 19, so 3px padding and an 18x18 content box on the 24x24 frame", () => {
    const geo = dots().map((c) => [Number(c.getAttribute("cx")), Number(c.getAttribute("cy")), Number(c.getAttribute("r"))]);
    expect(geo).toHaveLength(9);
    expect(new Set(geo.map((g) => g[2]))).toEqual(new Set([2]));
    expect([...new Set(geo.map((g) => g[0]))].sort((a, b) => a - b)).toEqual([5, 12, 19]);
    expect([...new Set(geo.map((g) => g[1]))].sort((a, b) => a - b)).toEqual([5, 12, 19]);
    const edges = geo.flatMap(([x, y, r]) => [x - r, x + r, y - r, y + r]);
    expect([Math.min(...edges), Math.max(...edges)]).toEqual([3, 21]);
    expect(svg().getAttribute("viewBox")).toBe("0 0 24 24");
  });

  it("numbers the dots column by column like the playground, each its own animatable part", () => {
    expect(dots().map((c) => c.getAttribute("data-part"))).toEqual(Array.from({ length: 9 }, (_, i) => `dot-${i}`));
    expect(dots().map((c) => [c.getAttribute("cx"), c.getAttribute("cy")].join(","))[3]).toBe("12,5");
  });

  it("shows all nine dots at rest and follows the text colour", () => {
    expect(dots().every((c) => c.getAttribute("fill") === "currentColor" && !c.hasAttribute("opacity"))).toBe(true);
    expect(svg().getAttribute("data-playing")).toBe("false");
    expect(svg({ playing: true }).getAttribute("data-playing")).toBe("true");
  });

  it("only animates while playing, and loops forever (nine looping animations)", () => {
    const sheet = css();
    expect(sheet.match(/\[data-playing="true"\][^{]*\{animation:/g)).toHaveLength(9);
    expect(sheet.match(/infinite/g)).toHaveLength(9);
    const ungated = sheet.replace(/\[data-playing="true"\][^{]*\{animation:/g, "").replace(/@media.*$/, "");
    expect(ungated).not.toContain("animation:");
  });

  it("fades the six non-diagonal dots out first, so the loop starts on dots 0, 4 and 8", () => {
    const sheet = css();
    for (const d of [1, 2, 3, 5, 6, 7]) expect(sheet).toContain(`[data-part="dot-${d}"]{animation: iqon-twinkling-dots-intro`);
    for (const d of [0, 4, 8]) expect(sheet).toContain(`[data-part="dot-${d}"]{animation: iqon-twinkling-dots-d${d} `);
  });

  it("has no seam: every dot's keyframes end on the opacity they start on", () => {
    const sheet = css();
    for (let d = 0; d < 9; d++) {
      const block = sheet.match(new RegExp(`@keyframes iqon-twinkling-dots-d${d}\\{(.*?)\\}\\}`))?.[1] ?? "";
      const values = [...block.matchAll(/opacity: ([01]);/g)].map((m) => m[1]);
      expect(values.length).toBeGreaterThan(2);
      expect(values[0]).toBe(values[values.length - 1]);
      expect(block.startsWith("0%{")).toBe(true);
    }
  });

  it("respects reduced motion", () => {
    expect(css()).toMatch(/@media \(prefers-reduced-motion: reduce\)\{[^}]*\[data-part\]\{animation: none !important;/);
  });
});

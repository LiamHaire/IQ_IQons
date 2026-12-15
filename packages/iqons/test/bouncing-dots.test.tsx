import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { BouncingDotsAnimation } from "../src/animated.js";

const svg = (props: Parameters<typeof BouncingDotsAnimation>[0] = {}) => render(<BouncingDotsAnimation {...props} />).container.querySelector("svg")!;
const css = () => svg().querySelector("style")!.textContent!;
const dots = () => [...svg().querySelectorAll("circle")];
const keyframes = (name: string) => css().match(new RegExp(`@keyframes ${name}\\{(.*?)\\}\\}`))?.[1] ?? "";

describe("bouncing dots animation", () => {
  it("is a row of three r=2 dots on the Figma grid positions (x 5, 12, 19), inside the 3px padding of the 24x24 frame", () => {
    const geo = dots().map((c) => [Number(c.getAttribute("cx")), Number(c.getAttribute("cy")), Number(c.getAttribute("r"))]);
    expect(geo).toEqual([[5, 14, 2], [12, 14, 2], [19, 14, 2]]);
    expect(dots().map((c) => c.getAttribute("data-part"))).toEqual(["dot-a", "dot-b", "dot-c"]);
    expect(svg().getAttribute("viewBox")).toBe("0 0 24 24");
    expect(Math.min(...geo.map(([x, , r]) => x - r))).toBe(3);
    expect(Math.max(...geo.map(([x, , r]) => x + r))).toBe(21);
  });

  it("shows the resting row, follows the text colour, and only plays when asked", () => {
    expect(dots().every((c) => c.getAttribute("fill") === "currentColor")).toBe(true);
    expect(svg().getAttribute("data-playing")).toBe("false");
    expect(svg({ playing: true }).getAttribute("data-playing")).toBe("true");
  });

  it("loops forever, only while playing: two animations (x and y) for each of the three dots", () => {
    const sheet = css();
    expect(sheet.match(/\[data-playing="true"\][^{]*\{animation:/g)).toHaveLength(3);
    expect(sheet.match(/infinite/g)).toHaveLength(6);
    const ungated = sheet.replace(/\[data-playing="true"\][^{]*\{animation:/g, "").replace(/@media.*$/, "");
    expect(ungated).not.toContain("animation:");
  });

  it("never lifts a dot higher than the top padding: the highest leap is 9 above a row at y=14, so its top is at y=3", () => {
    const lifts = [...css().matchAll(/translateY\(-([\d.]+)px\)/g)].map((m) => Number(m[1]));
    expect(Math.max(...lifts)).toBe(9);
    expect(14 - Math.max(...lifts) - 2).toBe(3);
    expect(new Set(lifts)).toEqual(new Set([2.77, 9]));
  });

  it("has no seam: every dot's sideways and vertical keyframes end where they start", () => {
    for (const d of ["a", "b", "c"]) {
      const x = keyframes(`iqon-bouncing-dots-${d}-x`);
      expect(x.startsWith("0%{translate: 0 0;")).toBe(true);
      expect(x.endsWith("100%{translate: 0 0;")).toBe(true);
      const y = keyframes(`iqon-bouncing-dots-${d}-y`);
      expect(y.startsWith("0%{transform: translateY(0);")).toBe(true);
      expect(y).toContain("100%{transform: translateY(0);");
    }
  });

  it("gives each dot one high leap and two low hops per cycle, in a different hop for each dot", () => {
    const highHop = (d: string) => [...keyframes(`iqon-bouncing-dots-${d}-y`).matchAll(/([\d.]+)%\{transform: translateY\(-9px\)/g)].map((m) => Number(m[1]));
    expect(highHop("a")).toEqual([83.333]);
    expect(highHop("b")).toEqual([50]);
    expect(highHop("c")).toEqual([16.667]);
    for (const d of ["a", "b", "c"]) expect([...keyframes(`iqon-bouncing-dots-${d}-y`).matchAll(/translateY\(-2\.77px\)/g)]).toHaveLength(2);
  });

  it("respects reduced motion", () => {
    expect(css()).toMatch(/@media \(prefers-reduced-motion: reduce\)\{[^}]*\[data-part\]\{animation: none !important;/);
  });
});

import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { EqualiserBarsAnimation } from "../src/animated.js";

const svg = (props: Parameters<typeof EqualiserBarsAnimation>[0] = {}) => render(<EqualiserBarsAnimation {...props} />).container.querySelector("svg")!;
const css = () => svg().querySelector("style")!.textContent!;
const bars = () => [...svg().querySelectorAll("line")];
const keyframes = (name: string) => css().match(new RegExp(`@keyframes ${name}\\{(.*?)\\}\\}`))?.[1] ?? "";
// Each height keyframe is a dash (length, offset); the bar is the dash plus a 1-unit round cap at each end.
const dashes = (bar: number) => [...keyframes(`iqon-equaliser-bars-${bar}-h`).matchAll(/([\d.]+)%\{stroke-dasharray: ([\d.]+) 100;stroke-dashoffset: (-?[\d.]+);/g)].map((m) => ({ at: Number(m[1]), d: Number(m[2]), offset: Number(m[3]) }));

describe("equaliser bars animation", () => {
  it("is five round-ended bars on the playground grid, filling exactly the 18x18 content square of the 24x24 frame (3px padding)", () => {
    const b = bars();
    expect(b.map((l) => Number(l.getAttribute("x1")))).toEqual([4, 8, 12, 16, 20]);
    expect(b.every((l) => l.getAttribute("x1") === l.getAttribute("x2") && l.getAttribute("y1") === "4" && l.getAttribute("y2") === "20")).toBe(true);
    expect(b.every((l) => l.getAttribute("stroke-width") === "2" && l.getAttribute("stroke-linecap") === "round")).toBe(true);
    expect(b.every((l) => l.getAttribute("stroke") === "currentColor")).toBe(true);
    expect(svg().getAttribute("viewBox")).toBe("0 0 24 24");
    // x spans 4-1 .. 20+1 = 3..21; the tallest bar's line plus both caps is y 3..21
    expect(Math.min(...b.map((l) => Number(l.getAttribute("x1")) - 1))).toBe(3);
    expect(Math.max(...b.map((l) => Number(l.getAttribute("x1")) + 1))).toBe(21);
    expect(b.map((l) => l.getAttribute("data-part"))).toEqual(["bar-0", "bar-1", "bar-2", "bar-3", "bar-4"]);
  });

  it("keeps every bar centred on y=12 and within 2.5 to 18 high in every keyframe, so it cannot leave the padding", () => {
    for (let i = 0; i < 5; i++) {
      const k = dashes(i);
      expect(k.length).toBeGreaterThan(4);
      for (const { d, offset } of k) {
        expect(d + 2).toBeLessThanOrEqual(18);
        expect(d + 2).toBeGreaterThanOrEqual(2.5);
        // the dash starts (8 - d/2) along a line that starts at y=4, so its centre is y = 4 + 8 = 12
        expect(-offset).toBeCloseTo(8 - d / 2, 2);
        expect(4 - offset + d / 2).toBeCloseTo(12, 2);
      }
    }
  });

  it("rests on the playground's opening frame: heights 3, 9, 18, 13, 3 with the tallest at full opacity and the shortest at 25%", () => {
    const heights = bars().map((l) => Number(l.getAttribute("stroke-dasharray")!.split(" ")[0]) + 2);
    expect(heights).toEqual([3, 9, 18, 13, 3]);
    expect(bars().map((l) => Number(l.getAttribute("opacity")))).toEqual([0.25, 0.55, 1, 0.75, 0.25]);
    expect(svg().getAttribute("data-playing")).toBe("false");
    expect(svg({ playing: true }).getAttribute("data-playing")).toBe("true");
  });

  it("loops forever, only while playing, on a 4s cycle: a height and an opacity animation for each bar", () => {
    const sheet = css();
    expect(sheet.match(/\[data-playing="true"\][^{]*\{animation:/g)).toHaveLength(5);
    expect(sheet.match(/infinite/g)).toHaveLength(10);
    expect(sheet.match(/ 4000ms /g)).toHaveLength(10);
    const ungated = sheet.replace(/\[data-playing="true"\][^{]*\{animation:/g, "").replace(/@media.*$/, "");
    expect(ungated).not.toContain("animation:");
  });

  it("has no seam: every bar ends its cycle on its resting height and opacity", () => {
    const rest = [3, 9, 18, 13, 3];
    for (let i = 0; i < 5; i++) {
      const k = dashes(i);
      expect(k[0].at).toBe(0);
      expect(k[k.length - 1].at).toBe(100);
      expect(k[0].d + 2).toBeCloseTo(rest[i], 2);
      expect(k[k.length - 1].d + 2).toBeCloseTo(rest[i], 2);
      const o = [...keyframes(`iqon-equaliser-bars-${i}-o`).matchAll(/([\d.]+)%\{opacity: ([\d.]+)/g)];
      expect(o[0][1]).toBe("0");
      expect(o[o.length - 1][1]).toBe("100");
      expect(Number(o[0][2])).toBeCloseTo(Number(o[o.length - 1][2]), 3);
    }
  });

  it("respects reduced motion", () => {
    expect(css()).toMatch(/@media \(prefers-reduced-motion: reduce\)\{[^}]*\[data-part\]\{animation: none !important;/);
  });
});

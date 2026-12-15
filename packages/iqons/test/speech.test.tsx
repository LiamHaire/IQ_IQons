import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { SpeechAnimation } from "../src/animated.js";

const svg = (props: Parameters<typeof SpeechAnimation>[0] = {}) => render(<SpeechAnimation {...props} />).container.querySelector("svg")!;
const css = () => svg().querySelector("style")!.textContent!;
const bars = () => [...svg().querySelectorAll("line")];
const keyframes = (name: string) => css().match(new RegExp(`@keyframes ${name}\\{(.*?)\\}\\}`))?.[1] ?? "";
const dashes = (bar: number) => [...keyframes(`iqon-speech-${bar}-h`).matchAll(/([\d.]+)%\{stroke-dasharray: ([\d.]+) 100;stroke-dashoffset: (-?[\d.]+);/g)].map((m) => ({ at: Number(m[1]), h: Number(m[2]) + 2, offset: Number(m[3]), d: Number(m[2]) }));

describe("speech animation", () => {
  it("is the same five round-ended bars as the equaliser bars, filling exactly the 18x18 content square of the 24x24 frame (3px padding)", () => {
    const b = bars();
    expect(b.map((l) => Number(l.getAttribute("x1")))).toEqual([4, 8, 12, 16, 20]);
    expect(b.every((l) => l.getAttribute("y1") === "4" && l.getAttribute("y2") === "20" && l.getAttribute("stroke-width") === "2" && l.getAttribute("stroke-linecap") === "round" && l.getAttribute("stroke") === "currentColor")).toBe(true);
    expect(svg().getAttribute("viewBox")).toBe("0 0 24 24");
    expect(b.map((l) => l.getAttribute("data-part"))).toEqual(["bar-0", "bar-1", "bar-2", "bar-3", "bar-4"]);
  });

  it("keeps every bar centred on y=12 and between 3.5 and 18 high in every keyframe, so it cannot leave the padding", () => {
    for (let i = 0; i < 5; i++) {
      const k = dashes(i);
      expect(k.length).toBeGreaterThan(15);
      for (const { d, h, offset } of k) {
        expect(h).toBeLessThanOrEqual(18);
        expect(h).toBeGreaterThanOrEqual(3.5);
        expect(-offset).toBeCloseTo(8 - d / 2, 2);
      }
    }
  });

  it("rests as a hill: the centre bar tallest, the outer bars shortest, mirrored, with the same brightness rule as the equaliser bars", () => {
    const h = bars().map((l) => Number(l.getAttribute("stroke-dasharray")!.split(" ")[0]) + 2);
    expect(h[2]).toBeGreaterThan(h[1]);
    expect(h[1]).toBeGreaterThan(h[0]);
    expect(h[0]).toBe(h[4]);
    expect(h[1]).toBe(h[3]);
    const op = bars().map((l) => Number(l.getAttribute("opacity")));
    expect(op[2]).toBe(1);
    expect(Math.min(...op)).toBe(0.25);
    expect(svg().getAttribute("data-playing")).toBe("false");
    expect(svg({ playing: true }).getAttribute("data-playing")).toBe("true");
  });

  it("speaks in bursts: the centre bar rises and falls ten times a cycle, with long pauses between words", () => {
    // keyframes alternate peak, trough, peak, ...: the first and last peak are the same syllable (the loop point), so 10 syllables
    const k = dashes(2);
    const peaks = k.filter((_, i) => i % 2 === 0);
    const troughs = k.filter((_, i) => i % 2 === 1);
    expect(peaks).toHaveLength(11);
    expect(troughs).toHaveLength(10);
    troughs.forEach((t, i) => expect(t.h).toBeLessThan(Math.min(peaks[i].h, peaks[i + 1].h)));
    // long pauses between words: at least three gaps of 0.4s or more from a peak to the next burst's start
    const gaps = troughs.map((t, i) => t.at - peaks[i].at);
    expect(gaps.filter((g) => g >= 10).length).toBeGreaterThanOrEqual(3);
    // between words the bars settle to a quiet, near flat row; the loudest syllable fills the box
    expect(Math.min(...troughs.map((t) => t.h))).toBeLessThan(6);
    expect(Math.max(...k.map((p) => p.h))).toBeGreaterThan(16);
  });

  it("makes the centre bar the loudest and the outer bars the quietest on every syllable", () => {
    const peakOf = (i: number) => Math.max(...dashes(i).map((p) => p.h));
    expect(peakOf(2)).toBeGreaterThan(peakOf(1));
    expect(peakOf(1)).toBeGreaterThan(peakOf(0));
    expect(peakOf(0)).toBeLessThan(11);
  });

  it("loops forever, only while playing, on a 4s cycle: a height and an opacity animation for each bar", () => {
    const sheet = css();
    expect(sheet.match(/\[data-playing="true"\][^{]*\{animation:/g)).toHaveLength(5);
    expect(sheet.match(/infinite/g)).toHaveLength(10);
    expect(sheet.match(/ 4000ms /g)).toHaveLength(10);
    const ungated = sheet.replace(/\[data-playing="true"\][^{]*\{animation:/g, "").replace(/@media.*$/, "");
    expect(ungated).not.toContain("animation:");
  });

  it("has no seam: every bar's keyframes start and end on its resting height and opacity", () => {
    const rest = bars().map((l) => Number(l.getAttribute("stroke-dasharray")!.split(" ")[0]) + 2);
    for (let i = 0; i < 5; i++) {
      const k = dashes(i);
      expect(k[0].at).toBe(0);
      expect(k[k.length - 1].at).toBe(100);
      expect(k[0].h).toBeCloseTo(rest[i], 1);
      expect(k[k.length - 1].h).toBeCloseTo(rest[i], 1);
      const o = [...keyframes(`iqon-speech-${i}-o`).matchAll(/([\d.]+)%\{opacity: ([\d.]+)/g)];
      expect(o[0][1]).toBe("0");
      expect(o[o.length - 1][1]).toBe("100");
      expect(Number(o[0][2])).toBeCloseTo(Number(o[o.length - 1][2]), 2);
    }
  });

  it("respects reduced motion", () => {
    expect(css()).toMatch(/@media \(prefers-reduced-motion: reduce\)\{[^}]*\[data-part\]\{animation: none !important;/);
  });
});

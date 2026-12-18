import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { SlidersVerticalAnimation } from "../src/animated.js";

type Props = Parameters<typeof SlidersVerticalAnimation>[0];
const svg = (props: Props = {}) => render(<SlidersVerticalAnimation {...props} />).container.querySelector("svg")!;
const css = () => svg().querySelector("style")!.textContent!;
const lines = (props: Props = {}) => [...svg(props).querySelectorAll("line")];
const knobs = (props: Props = {}) => [...svg(props).querySelectorAll('[data-part^="knob-"]')];
const keyframes = (name: string) => css().match(new RegExp(`@keyframes ${name}\\{(.*?)\\}\\}`))?.[1] ?? "";

const REST = [13, 7, 16];
const knobMoves = (i: number) => [...keyframes(`iqon-sliders-vertical-${i}-knob`).matchAll(/([\d.]+)%\{translate: 0 (-?[\d.]+)px;/g)].map((m) => ({ at: Number(m[1]), dy: Number(m[2]) }));
const lineDashes = (i: number) => [...keyframes(`iqon-sliders-vertical-${i}-line`).matchAll(/([\d.]+)%\{stroke-dasharray: ([\d.]+) 4\.5 ([\d.]+) 100;/g)].map((m) => ({ at: Number(m[1]), a: Number(m[2]), b: Number(m[3]) }));

describe("customise sliding animation", () => {
  it("is the three sliders of the Customise icon: lines at x 5.5, 12, 18.5 spanning y 2.5 to 21.5, ring knobs resting at y 13, 7, 16", () => {
    const l = lines();
    expect(l.map((e) => Number(e.getAttribute("x1")))).toEqual([5.5, 12, 18.5]);
    expect(l.every((e) => e.getAttribute("y1") === "3.25" && e.getAttribute("y2") === "20.75" && e.getAttribute("stroke-width") === "1.5" && e.getAttribute("stroke-linecap") === "round" && e.getAttribute("stroke") === "currentColor")).toBe(true);
    const rings = knobs().map((k) => k.querySelector("circle")!);
    expect(rings.map((c) => [c.getAttribute("cx"), c.getAttribute("cy"), c.getAttribute("r"), c.getAttribute("stroke-width"), c.getAttribute("fill")])).toEqual([
      ["5.5", "13", "2.25", "1.5", "none"], ["12", "7", "2.25", "1.5", "none"], ["18.5", "16", "2.25", "1.5", "none"],
    ]);
    expect(svg().getAttribute("viewBox")).toBe("0 0 24 24");
  });

  it("draws each line as dashes with a 4.5 gap centred on the knob, so the ring's hole stays empty: a = y - 5.5, b = 18.5 - y", () => {
    expect(lines().map((e) => e.getAttribute("stroke-dasharray"))).toEqual(["7.5 4.5 5.5 100", "1.5 4.5 11.5 100", "10.5 4.5 2.5 100"]);
  });

  it("has fill and duotone weights: a solid knob, or a ring over a 20% disc, on the same lines", () => {
    const fill = knobs({ weight: "fill" }).map((k) => [...k.querySelectorAll("circle")].map((c) => [c.getAttribute("r"), c.getAttribute("fill"), c.getAttribute("fill-opacity")]));
    expect(fill).toEqual([[["3", "currentColor", null]], [["3", "currentColor", null]], [["3", "currentColor", null]]]);
    const duo = knobs({ weight: "duotone" }).map((k) => [...k.querySelectorAll("circle")].map((c) => [c.getAttribute("r"), c.getAttribute("fill-opacity")]));
    expect(duo).toEqual([[["3", "0.2"], ["2.25", null]], [["3", "0.2"], ["2.25", null]], [["3", "0.2"], ["2.25", null]]]);
    expect(lines({ weight: "fill" }).map((e) => e.getAttribute("stroke-dasharray"))).toEqual(lines().map((e) => e.getAttribute("stroke-dasharray")));
  });

  it("keeps every knob between y 6 and 18 (the ring then spans y 3 to 21, inside the 19x19 content square), with the line gap following it exactly", () => {
    for (let i = 0; i < 3; i++) {
      const m = knobMoves(i), d = lineDashes(i);
      expect(m.length).toBeGreaterThanOrEqual(4);
      expect(d.map((p) => p.at)).toEqual(m.map((p) => p.at));
      m.forEach((p, k) => {
        const y = REST[i] + p.dy;
        expect(y).toBeGreaterThanOrEqual(6 - 0.001);
        expect(y).toBeLessThanOrEqual(18 + 0.001);
        expect(d[k].a).toBeCloseTo(y - 5.5, 2);
        expect(d[k].b).toBeCloseTo(18.5 - y, 2);
      });
    }
  });

  it("slides the left knob up, the middle knob down and the right knob up, each out and back to its resting place", () => {
    const farthest = (i: number) => {
      const ys = knobMoves(i).map((p) => REST[i] + p.dy);
      expect(ys[0]).toBe(REST[i]);
      expect(ys[ys.length - 1]).toBe(REST[i]);
      return ys.reduce((far, y) => (Math.abs(y - REST[i]) > Math.abs(far - REST[i]) ? y : far), REST[i]) - REST[i];
    };
    const [left, middle, right] = [0, 1, 2].map(farthest);
    expect(left).toBeLessThan(0);
    expect(middle).toBeGreaterThan(0);
    expect(right).toBeLessThan(0);
    // the right knob goes up, but not as far as the left
    expect(Math.abs(right)).toBeLessThan(Math.abs(left));
    expect(left).toBeCloseTo(-7, 2);
    expect(middle).toBeCloseTo(11, 2);
    expect(right).toBeCloseTo(-4, 2);
  });

  // For each knob: when it starts moving out, when it arrives, when it starts back, when it is home again.
  const phases = (i: number) => {
    const m = knobMoves(i);
    const farthest = m.reduce((a, p) => (Math.abs(p.dy) > Math.abs(a.dy) ? p : a), m[0]);
    const arrive = m.find((p) => p.dy === farthest.dy)!.at;
    const leave = [...m].reverse().find((p) => p.dy === farthest.dy)!.at;
    const out = [...m].slice(0, m.findIndex((p) => p.at === arrive)).reverse().find((p) => p.dy === 0)!.at;
    const home = m.find((p) => p.at > leave && p.dy === 0)!.at;
    return { out, arrive, leave, home };
  };

  it("plays out left, middle, right, then back right, middle, left", () => {
    const [l, m, r] = [0, 1, 2].map(phases);
    // out: left starts first and arrives first, then the middle, then the right
    expect(l.out).toBeLessThan(m.out);
    expect(m.out).toBeLessThan(r.out);
    expect(l.arrive).toBeLessThan(m.arrive);
    expect(m.arrive).toBeLessThan(r.arrive);
    // back: the right leaves first and gets home first, then the middle, then the left
    expect(r.leave).toBeLessThan(m.leave);
    expect(m.leave).toBeLessThan(l.leave);
    expect(r.home).toBeLessThan(m.home);
    expect(m.home).toBeLessThan(l.home);
    expect(l.home).toBe(100);
  });

  it("holds all three knobs at their destinations together for a beat before the first heads back", () => {
    const [l, m, r] = [0, 1, 2].map(phases);
    expect(Math.max(l.arrive, m.arrive, r.arrive)).toBeLessThan(Math.min(l.leave, m.leave, r.leave));
    // a knob waits where it is until its turn: the left sits at the top from arriving until it leaves
    expect(l.leave - l.arrive).toBeGreaterThan(30);
  });

  it("goes one at a time, with only a slight overlap at each hand-off", () => {
    const [l, m, r] = [0, 1, 2].map(phases);
    expect(l.arrive - m.out).toBeLessThan(8);
    expect(m.arrive - r.out).toBeLessThan(8);
    expect(r.home - m.leave).toBeLessThan(8);
    expect(m.home - l.leave).toBeLessThan(8);
  });

  it("plays once, only while playing: six animations of the same 2.32s, none repeating, so animationend fires together", () => {
    const sheet = css();
    expect(sheet.match(/\[data-playing="true"\][^{]*\{animation:/g)).toHaveLength(6);
    expect(sheet.match(/ 2320ms /g)).toHaveLength(6);
    expect(sheet).not.toContain("infinite");
    const ungated = sheet.replace(/\[data-playing="true"\][^{]*\{animation:/g, "").replace(/@media.*$/, "");
    expect(ungated).not.toContain("animation:");
    expect(svg().getAttribute("data-playing")).toBe("false");
    expect(svg({ playing: true }).getAttribute("data-playing")).toBe("true");
  });

  it("respects reduced motion", () => {
    expect(css()).toMatch(/@media \(prefers-reduced-motion: reduce\)\{[^}]*\[data-part\]\{animation: none !important;/);
  });
});

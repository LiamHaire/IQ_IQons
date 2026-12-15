import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { ChartBarAnimation } from "../src/animated.js";

type Props = Parameters<typeof ChartBarAnimation>[0];
const svg = (props: Props = {}) => render(<ChartBarAnimation {...props} />).container.querySelector("svg")!;
const css = () => svg().querySelector("style")!.textContent!;
const parts = (weight: Props["weight"] = "regular") => [...svg({ weight }).querySelectorAll("[data-part]")].map((e) => e.getAttribute("data-part"));
const keyframes = (name: string) => css().match(new RegExp(`@keyframes ${name}\\{(.*?)\\}\\}`))?.[1] ?? "";
const slide = (bar: string) => [...keyframes(`iqon-chart-bar-${bar}-cap`).matchAll(/([\d.]+)%\{translate: 0 (-?[\d.]+)px;/g)].map((m) => ({ at: Number(m[1]), dy: Number(m[2]) }));
const WALL_H = (rest: number) => 19.75 - (rest + 1.65);
const stretch = (name: string) => [...keyframes(`iqon-chart-bar-${name}`).matchAll(/([\d.]+)%\{scale: 1 ([\d.]+);/g)].map((m) => ({ at: Number(m[1]), s: Number(m[2]) }));
const attr = (selector: string, name: string, weight: Props["weight"] = "regular") => Number(svg({ weight }).querySelector(selector)!.getAttribute(name));

const REST_TOP = { left: 10.5, mid: 3, right: 7.5 };

describe("chart bar animation", () => {
  it("is built from a baseline, a cap for each bar and four walls: an outer wall for each side bar and two walls shared between neighbours", () => {
    const names = parts();
    expect(names.filter((n) => n === "baseline")).toHaveLength(1);
    expect(names.filter((n) => n!.endsWith("-cap")).sort()).toEqual(["left-cap", "mid-cap", "right-cap"]);
    expect(names.filter((n) => n!.includes("wall")).sort()).toEqual(["left-wall", "right-wall", "wall-lm", "wall-mr"]);
    expect(names.some((n) => n!.startsWith("tint"))).toBe(false);
    expect(parts("fill")).toEqual(names);                // the fill weight is the same drawing as the outline
    expect(parts("duotone").filter((n) => n!.startsWith("tint")).sort()).toEqual(["tint-body", "tint-cap"]);
    expect(svg().getAttribute("viewBox")).toBe("0 0 24 24");
  });

  it("rests as the Chart Bar icon: walls reach from just inside each cap down into the baseline, nothing is transformed or animated", () => {
    expect(svg().getAttribute("data-playing")).toBe("false");
    expect(svg({ playing: true }).getAttribute("data-playing")).toBe("true");
    expect(css()).not.toMatch(/\[data-part="[a-z-]+"\]\{(?:[^}]*)(?:translate|scale):/); // no transform is applied at rest
    const wallTops = { "left-wall": 10.5, "wall-lm": 3, "wall-mr": 3, "right-wall": 7.5 }; // the shared walls start at the taller bar
    for (const [part, top] of Object.entries(wallTops)) {
      const wall = `[data-part="${part}"]`;
      expect(attr(wall, "y")).toBeCloseTo(top + 1.65, 3);
      expect(attr(wall, "y") + attr(wall, "height")).toBeCloseTo(19.75, 3);
    }
    expect(attr('[data-part="tint-body"]', "y", "duotone") + attr('[data-part="tint-body"]', "height", "duotone")).toBeCloseTo(20.25, 3);
  });

  it("moves the bars opposite to their neighbours: the left and right bars grow while the middle one shrinks", () => {
    const peak = (bar: string) => slide(bar).reduce((a, k) => (Math.abs(k.dy) > Math.abs(a.dy) ? k : a));
    expect(peak("left").dy).toBeLessThan(0);              // top moves up: taller
    expect(peak("right").dy).toBeLessThan(0);
    expect(peak("mid").dy).toBeGreaterThan(0);            // top moves down: shorter
  });

  it("keeps every wall reaching exactly as high as its bar's cap, in every keyframe; a shared wall reaches as high as the taller of its two bars", () => {
    const dy = { left: slide("left"), mid: slide("mid"), right: slide("right") };
    const top = (bar: "left" | "mid" | "right", at: number) => REST_TOP[bar] + dy[bar].find((k) => k.at === at)!.dy;
    const wallTop = (name: string, rest: number, at: number) => 19.75 - WALL_H(rest) * stretch(name).find((k) => k.at === at)!.s;
    for (const k of dy.left) {
      expect(wallTop("left-wall", 10.5, k.at)).toBeCloseTo(top("left", k.at) + 1.65, 2);
      expect(wallTop("right-wall", 7.5, k.at)).toBeCloseTo(top("right", k.at) + 1.65, 2);
      expect(wallTop("wall-lm", 3, k.at)).toBeCloseTo(Math.min(top("left", k.at), top("mid", k.at)) + 1.65, 2);
      expect(wallTop("wall-mr", 3, k.at)).toBeCloseTo(Math.min(top("mid", k.at), top("right", k.at)) + 1.65, 2);
    }
    const body = stretch("tint-body");
    dy.mid.forEach((k, i) => expect(15.5 * (1 - body[i].s)).toBeCloseTo(k.dy, 2));
  });

  it("samples the shared walls about every 16ms through both moves, so their kinks where the bars cross are followed closely", () => {
    for (const name of ["wall-lm", "wall-mr"]) {
      const k = stretch(name);
      expect(k.length).toBeGreaterThan(30);
      const ms = (at: number) => (at / 100) * 760;
      k.slice(1).forEach((p, i) => {
        const moving = ms(p.at) <= 241 || (ms(k[i].at) >= 399 && ms(p.at) <= 641);
        if (moving) expect(ms(p.at) - ms(k[i].at)).toBeLessThanOrEqual(17);
      });
    }
  });

  it("takes the left bar all the way up to the top padding and the middle bar well down, so the bars cross heights", () => {
    const left = slide("left"), mid = slide("mid"), right = slide("right");
    const highest = Math.min(...left.map((k) => REST_TOP.left + k.dy));
    expect(highest).toBeGreaterThanOrEqual(2 - 0.001);   // never into the 2 unit padding
    expect(highest).toBeLessThan(2.1);                    // but all the way up to it, at the top of the bounce
    const lowestMid = Math.max(...mid.map((k) => REST_TOP.mid + k.dy));
    expect(lowestMid).toBeGreaterThan(9);                 // the middle bar ends up well below where it starts
    expect(mid.some((k, i) => REST_TOP.left + left[i].dy < REST_TOP.mid + k.dy && left[i].dy < -4)).toBe(true); // the left bar overtakes it
    right.forEach((k) => expect(REST_TOP.right + k.dy).toBeGreaterThanOrEqual(2));
    mid.forEach((k) => expect(REST_TOP.mid + k.dy).toBeGreaterThanOrEqual(2));
  });

  it("moves all the bars on one schedule and bounces: a touch past full travel, back, and a touch past rest on the way home", () => {
    const left = slide("left");
    expect(slide("mid").map((k) => k.at)).toEqual(left.map((k) => k.at));
    expect(slide("right").map((k) => k.at)).toEqual(left.map((k) => k.at));
    const full = Math.min(...left.map((k) => k.dy));      // the furthest the left bar goes up
    const settled = left.find((k) => k.at > 40 && k.at < 50)!;
    expect(full).toBeLessThan(settled.dy);                // it travels past where it settles: the bounce out
    expect(left[0]).toEqual({ at: 0, dy: 0 });
    expect(left[left.length - 1]).toEqual({ at: 100, dy: 0 });
    expect(Math.max(...left.map((k) => k.dy))).toBeGreaterThan(0); // and passes the resting chart on the way home: the bounce back
  });

  it("plays once, only while playing: every animation lasts the same 0.76s, none repeats", () => {
    const sheet = css();
    expect(sheet.match(/\[data-playing="true"\][^{]*\{animation:/g)).toHaveLength(9);
    expect(sheet.match(/ 760ms linear/g)).toHaveLength(9);
    expect(sheet).not.toContain("infinite");
    const ungated = sheet.replace(/\[data-playing="true"\][^{]*\{animation:/g, "").replace(/@media.*$/, "");
    expect(ungated).not.toContain("animation:");
  });

  it("respects reduced motion", () => {
    expect(css()).toMatch(/@media \(prefers-reduced-motion: reduce\)\{[^}]*\[data-part\]\{animation: none !important;/);
  });
});

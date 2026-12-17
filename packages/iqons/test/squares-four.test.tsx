import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { SquaresFourAnimation } from "../src/animated.js";

type W = "regular" | "fill" | "duotone";
const svg = (weight: W = "regular", playing = false) => render(<SquaresFourAnimation weight={weight} playing={playing} />).container.querySelector("svg")!;
const css = () => svg().querySelector("style")!.textContent!;
const keyframes = (name: string) => css().match(new RegExp(`@keyframes ${name}\\{(.*?)\\}\\}`))?.[1] ?? "";

type Stop = { t: number; v: number[]; tf: number[] | null };
// Reads a track out of the real keyframes: percent, numbers inside `re`, and the easing that follows the stop.
const track = (name: string, re: RegExp): Stop[] => {
  const D = 660;
  return [...keyframes(name).matchAll(/([\d.]+)%\{([^}]*?)(?:\}|$)/g)].map((m) => {
    const body = m[2];
    const nums = [...body.match(re)!.slice(1)].map(Number);
    const tf = body.match(/cubic-bezier\(([^)]*)\)/);
    return { t: (Number(m[1]) / 100) * D, v: nums, tf: tf ? tf[1].split(",").map(Number) : null };
  });
};
const bez = ([x1, y1, x2, y2]: number[]) => (x: number) => {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  let lo = 0, hi = 1, t = x;
  for (let i = 0; i < 40; i++) {
    const v = ((ax * t + bx) * t + cx) * t;
    if (Math.abs(v - x) < 1e-7) break;
    if (v < x) lo = t; else hi = t;
    t = (lo + hi) / 2;
  }
  return ((ay * t + by) * t + cy) * t;
};
const at = (stops: Stop[], t: number): number[] => {
  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i], b = stops[i + 1];
    if (t >= a.t && t <= b.t) {
      const e = a.tf ? bez(a.tf)((t - a.t) / (b.t - a.t)) : (t - a.t) / (b.t - a.t);
      return a.v.map((x, k) => x + (b.v[k] - x) * e);
    }
  }
  return stops[stops.length - 1].v;
};

const HALF = 4.125;
const RADIUS = 2; // tighter than the real corner, so the check is conservative
const slots: Record<string, number[]> = { tl: [7.125, 7.125], tr: [16.875, 7.125], bl: [7.125, 16.875], br: [16.875, 16.875] };
const axis: Record<string, number> = { tl: -45, br: -45, bl: 45, tr: 45 };
const shape = ([cx, cy]: number[]) => {
  const pts: number[][] = [];
  [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]].forEach(([ox, oy, a0]) => {
    for (let k = 0; k <= 6; k++) {
      const a = ((a0 + (k / 6) * 90) * Math.PI) / 180;
      pts.push([cx + ox * (HALF - RADIUS) + RADIUS * Math.cos(a), cy + oy * (HALF - RADIUS) + RADIUS * Math.sin(a)]);
    }
  });
  return pts;
};
const gap = (A: number[][], B: number[][]) => {
  let best = -Infinity;
  for (const P of [A, B]) {
    for (let i = 0; i < P.length; i++) {
      const [x1, y1] = P[i], [x2, y2] = P[(i + 1) % P.length];
      const l = Math.hypot(y2 - y1, x1 - x2) || 1;
      const nx = (y2 - y1) / l, ny = (x1 - x2) / l;
      const a = A.map(([x, y]) => x * nx + y * ny), b = B.map(([x, y]) => x * nx + y * ny);
      best = Math.max(best, Math.min(...a) - Math.max(...b), Math.min(...b) - Math.max(...a));
    }
  }
  return best;
};

describe("apps animation", () => {
  it("has outline, fill and duotone versions, each with four tiles inside the pop and spin groups", () => {
    expect(new Set((["regular", "fill", "duotone"] as W[]).map((w) => svg(w).innerHTML)).size).toBe(3);
    for (const w of ["regular", "fill", "duotone"] as W[]) {
      const s = svg(w);
      expect(s.getAttribute("viewBox")).toBe("0 0 24 24");
      expect([...s.querySelectorAll('[data-part="pop"] > [data-part="spin"] > [data-part^="sq-"]')].map((e) => e.getAttribute("data-part")).sort()).toEqual(["sq-bl", "sq-br", "sq-tl", "sq-tr"]);
    }
  });

  it("turns a quarter turn counter-clockwise (negative), ends on exactly -90, and starts with a small clockwise wind-up", () => {
    const spin = track("iqon-squares-four-spin", /rotate: (-?[\d.]+)deg/);
    expect(spin[0].v[0]).toBe(0);
    expect(Math.max(...spin.slice(0, 2).map((s) => s.v[0]))).toBeGreaterThan(0);
    expect(Math.min(...spin.map((s) => s.v[0]))).toBeLessThan(-90);
    expect(spin[spin.length - 1].v[0]).toBe(-90);
    expect(spin[spin.length - 1].t).toBe(660);
  });

  it("overshoots the stop and springs back: it passes -90, returns past it the other way, then rests", () => {
    const s = track("iqon-squares-four-spin", /rotate: (-?[\d.]+)deg/).map((k) => k.v[0]);
    const signs = s.filter((v) => v !== -90).map((v) => Math.sign(v + 90)).filter((v, i, a) => v !== a[i - 1]);
    expect(signs.slice(0, 4)).toEqual([1, -1, 1, -1]);
  });

  it("pops past full size as it lands and ends at exactly 1", () => {
    const pop = track("iqon-squares-four-pop", /scale: ([\d.]+)/).map((k) => k.v[0]);
    expect(Math.min(...pop)).toBeLessThan(1);
    expect(Math.max(...pop)).toBeGreaterThan(1);
    expect(pop[pop.length - 1]).toBe(1);
  });

  it("stretches along the direction of travel and ends at exactly 1 x 1", () => {
    for (const name of ["a", "b"]) {
      const st = track(`iqon-squares-four-stretch-${name}`, /scale\(([\d.]+), ([\d.]+)\)/);
      expect(Math.max(...st.map((k) => k.v[0]))).toBeGreaterThan(1.1);
      expect(Math.min(...st.map((k) => k.v[1]))).toBeLessThan(0.9);
      expect(st[0].v).toEqual([1, 1]);
      expect(st[st.length - 1].v).toEqual([1, 1]);
    }
    expect(keyframes("iqon-squares-four-stretch-a")).toContain("rotate(-45deg)");
    expect(keyframes("iqon-squares-four-stretch-b")).toContain("rotate(45deg)");
  });

  it("leaves only a short pause between the two spins: the pass is cut soon after the spin is within half a degree of rest", () => {
    const spin = track("iqon-squares-four-spin", /rotate: (-?[\d.]+)deg/);
    const settled = spin.find((k) => Math.abs(k.v[0] + 90) < 0.5 && k.t > 300)!;
    expect(660 - settled.t).toBeLessThanOrEqual(80);
  });

  it("never lets two tiles touch or overlap, and keeps every tile inside the 24 frame, at any moment of the animation", () => {
    const spin = track("iqon-squares-four-spin", /rotate: (-?[\d.]+)deg/);
    const pop = track("iqon-squares-four-pop", /scale: ([\d.]+)/);
    const st: Record<string, Stop[]> = { a: track("iqon-squares-four-stretch-a", /scale\(([\d.]+), ([\d.]+)\)/), b: track("iqon-squares-four-stretch-b", /scale\(([\d.]+), ([\d.]+)\)/) };
    const place = (name: string, t: number) => {
      const [cx, cy] = slots[name];
      const th = (axis[name] * Math.PI) / 180;
      const [sx, sy] = at(st[axis[name] === -45 ? "a" : "b"], t);
      const rot = (at(spin, t)[0] * Math.PI) / 180;
      const s = at(pop, t)[0];
      return shape([cx, cy]).map(([x, y]) => {
        let dx = x - cx, dy = y - cy;
        let ux = dx * Math.cos(-th) - dy * Math.sin(-th), uy = dx * Math.sin(-th) + dy * Math.cos(-th);
        ux *= sx; uy *= sy;
        dx = ux * Math.cos(th) - uy * Math.sin(th); dy = ux * Math.sin(th) + uy * Math.cos(th);
        const X = cx + dx - 12, Y = cy + dy - 12;
        return [12 + (X * Math.cos(rot) - Y * Math.sin(rot)) * s, 12 + (X * Math.sin(rot) + Y * Math.cos(rot)) * s];
      });
    };
    const names = Object.keys(slots);
    let minGap = Infinity, lo = Infinity, hi = -Infinity;
    for (let t = 0; t <= 660; t += 3) {
      const polys = names.map((n) => place(n, t));
      for (let i = 0; i < 4; i++) {
        for (let j = i + 1; j < 4; j++) minGap = Math.min(minGap, gap(polys[i], polys[j]));
        for (const [x, y] of polys[i]) { lo = Math.min(lo, x, y); hi = Math.max(hi, x, y); }
      }
    }
    expect(minGap).toBeGreaterThan(0.3);
    expect(lo).toBeGreaterThan(0);
    expect(hi).toBeLessThan(24);
  });

  it("fill and duotone cross-fade the one tile whose body differs, so the end pattern matches the rest pattern", () => {
    for (const w of ["fill", "duotone"] as W[]) {
      expect(svg(w).querySelectorAll('[data-part="body"]')).toHaveLength(4);
    }
    expect(svg("regular").querySelectorAll('[data-part="body"]')).toHaveLength(0);
    expect(css()).toMatch(/\[data-part="sq-tr"\] \[data-part="body"\]\{opacity: 0;\}/);
    expect(keyframes("iqon-squares-four-body-out").startsWith("0%{opacity: 1;")).toBe(true);
    expect(keyframes("iqon-squares-four-body-out")).toContain("100%{opacity: 0;");
    expect(keyframes("iqon-squares-four-body-in").startsWith("0%{opacity: 0;")).toBe(true);
    expect(keyframes("iqon-squares-four-body-in")).toContain("100%{opacity: 1;");
  });

  it("only plays while playing, and every animation runs the same 660ms sequence exactly twice, never forever", () => {
    expect(svg("regular").getAttribute("data-playing")).toBe("false");
    expect(svg("regular", true).getAttribute("data-playing")).toBe("true");
    const sheet = css();
    expect(sheet.match(/ 660ms linear 2;/g)).toHaveLength(6);
    expect(sheet.match(/ 660ms linear/g)).toHaveLength(6);
    expect(sheet).not.toContain("infinite");
    const ungated = sheet.replace(/\[data-playing="true"\][^{]*\{animation:/g, "").replace(/@media.*$/, "");
    expect(ungated).not.toContain("animation:");
  });

  it("respects reduced motion", () => {
    expect(css()).toMatch(/prefers-reduced-motion: reduce\)\{svg\[data-iqon-animated="squares-four"\] \[data-part\]\{animation: none !important;/);
  });
});

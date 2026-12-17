import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { ChatPlusAnimation } from "../src/animated.js";

type Props = Parameters<typeof ChatPlusAnimation>[0];
const DUR = 2610;
const svg = (props: Props = {}) => render(<ChatPlusAnimation {...props} />).container.querySelector("svg")!;
const css = () => svg().querySelector("style")!.textContent!;
const keyframes = (name: string) => css().match(new RegExp(`@keyframes ${name}\\{(.*?)\\}\\}`))?.[1] + "}";
const ms = (at: number) => (at / 100) * DUR;
const rowsOf = (name: string) => [...keyframes(name).matchAll(/([\d.]+)%\{([^}]*)\}/g)].map((m) => ({ at: Number(m[1]), ms: ms(Number(m[1])), body: m[2] }));
const num = (body: string, prop: string) => Number(body.match(new RegExp(`(?:^|;)${prop}: ([\\d.]+)`))?.[1]);
const opacityRows = (name: string) => rowsOf(name).map((r) => ({ ms: r.ms, o: num(r.body, "opacity") }));
const popRows = () => rowsOf("iqon-chat-plus-pop").map((r) => {
  const [sx, sy = sx] = r.body.match(/scale: ([\d.]+)(?: ([\d.]+))?;/)!.slice(1).map(Number);
  const [tx, ty] = r.body.match(/translate: ([^;]+);/)![1].split(" ").map((v) => parseFloat(v));
  return { ms: r.ms, sx, sy, tx, ty };
});

// The real Chat Plus icon files, as exported from Figma: the animation must be built from exactly these paths.
const chatFile = (weight: string) => {
  const text = readFileSync(resolve(__dirname, `../../../icons/Communications/chat-plus-${weight}.svg`), "utf8");
  return [...text.matchAll(/<path d="([^"]+)"/g)].map((m) => m[1]);
};
const paths = (weight: Props["weight"]) => [...svg({ weight }).querySelectorAll('[data-part="pop"] path')].map((p) => p.getAttribute("d"));

const T0 = 1770; // when the dots have been round twice and the pop starts

describe("chat plus animation", () => {
  it("uses the exact paths from the Chat Plus icon file for the bubble, the plus and the duo-tone tint", () => {
    const [plus, bubble] = chatFile("outline");
    expect(paths("regular")).toEqual([bubble, plus]);
    const [tint, dPlus, dBubble] = chatFile("duotone");
    expect(paths("duotone")).toEqual([tint, dBubble, dPlus]);
    expect(svg().getAttribute("viewBox")).toBe("0 0 24 24");
  });

  it("has one animated group holding the bubble, plus and dots, a corner ring outside it, and three dots across the middle of the bubble", () => {
    for (const weight of ["regular", "duotone"] as const) {
      const root = svg({ weight });
      expect(root.querySelectorAll('[data-part="pop"]')).toHaveLength(1);
      expect(root.querySelectorAll('[data-part="pop"] [data-part="plus"]')).toHaveLength(1);
      expect(root.querySelector('[data-part="ring"]')!.parentElement).toBe(root);
      const dots = [...root.querySelectorAll('[data-part="pop"] circle')];
      expect(dots.map((d) => [d.getAttribute("cx"), d.getAttribute("cy"), d.getAttribute("r")])).toEqual([["8.5", "12", "1"], ["12", "12", "1"], ["15.5", "12", "1"]]);
    }
    expect(svg().querySelector('[data-part="ring"]')!.getAttribute("d")).toMatch(/^M4 18C/); // radius 2 around the bubble's corner circle (4, 20)
  });

  it("rests as the Chat Plus icon: the ring and dots hidden, nothing transformed or clipped", () => {
    expect(svg().getAttribute("data-playing")).toBe("false");
    expect(svg({ playing: true }).getAttribute("data-playing")).toBe("true");
    expect(css()).toMatch(/\[data-part="ring"\]\{[^}]*opacity: 0;\}/);
    expect(css()).toMatch(/\[data-part\^="dot-"\]\{[^}]*opacity: 0;\}/);
    expect(css()).not.toMatch(/\[data-part="(pop|plus)"\]\{[^}]*(translate|scale|clip-path):/);
  });

  it("starts on the resting icon and ends on it", () => {
    const pop = popRows();
    expect(pop[0]).toMatchObject({ sx: 1, sy: 1, tx: 0, ty: 0 });
    expect(pop[pop.length - 1]).toMatchObject({ sx: 1, sy: 1, tx: 0, ty: 0 });
    const fade = opacityRows("iqon-chat-plus-fade");
    expect(fade[0].o).toBe(1);
    expect(fade[fade.length - 1].o).toBe(1);
    expect(rowsOf("iqon-chat-plus-plus")[0].body).toContain("inset(-6% -4% -6% -4%)");
    expect(rowsOf("iqon-chat-plus-plus").pop()!.body).toContain("inset(-6% -4% -6% -4%)");
    expect(opacityRows("iqon-chat-plus-ring").pop()!.o).toBe(0);
    for (const k of [1, 2, 3]) expect(opacityRows(`iqon-chat-plus-dot-${k}`).pop()!.o).toBe(0);
  });

  it("goes in order: the icon disappears, the ring appears, the bubble grows out of it, the dots appear, the highlight steps across, the pop", () => {
    const gone = opacityRows("iqon-chat-plus-fade").find((r) => r.o === 0)!.ms;
    const ringIn = opacityRows("iqon-chat-plus-ring").find((r) => r.o === 1)!.ms;
    const back = opacityRows("iqon-chat-plus-fade").filter((r) => r.o === 1)[1].ms;
    const grown = popRows().find((r) => r.ms > back && r.sx === 1 && r.ms < T0)!.ms;
    const dotsIn = opacityRows("iqon-chat-plus-dot-1").find((r) => r.o === 0.25)!.ms;
    const firstPeak = opacityRows("iqon-chat-plus-dot-1").find((r) => r.o === 1)!.ms;
    const plusStart = rowsOf("iqon-chat-plus-plus").filter((r) => r.body.includes("inset(-6% 100% -6% 0%)")).pop()!.ms;
    expect(gone).toBeLessThan(ringIn);
    expect(ringIn).toBeLessThan(back);
    expect(back).toBeLessThan(grown);
    expect(grown).toBeLessThanOrEqual(dotsIn);
    expect(dotsIn).toBeLessThan(firstPeak);
    expect(firstPeak).toBeLessThan(T0);
    expect(T0).toBeLessThan(plusStart);
  });

  it("grows the bubble out of the ring: scaled about the bubble's lower-left corner from 0.2, the size of the ring's box", () => {
    const grow = popRows().filter((r) => r.ms >= 290 && r.ms <= 570);
    expect(grow[0].sx).toBeCloseTo(0.2, 3);
    for (const r of grow) { // scaling about (2, 22) = scaling about the centre plus a shift of (-10, +10) * (1 - s)
      expect(r.tx).toBeCloseTo(-10 * (1 - r.sx), 2);
      expect(r.ty).toBeCloseTo(10 * (1 - r.sx), 2);
    }
    expect(Math.max(...grow.map((r) => r.sx))).toBeGreaterThan(1);   // a touch of overshoot
    expect(grow[grow.length - 1].sx).toBe(1);
  });

  it("shows the three dots at 25%, then a single dot at 100% steps left, middle, right, and does that twice", () => {
    const dots = [1, 2, 3].map((k) => opacityRows(`iqon-chat-plus-dot-${k}`));
    for (const d of dots) {
      expect(d.find((r) => r.o > 0)!.o).toBe(0.25);                    // they appear at 25%
      expect(d.filter((r, i) => r.o === 1 && d[i - 1].o < 1)).toHaveLength(2); // two rises to 100%
      expect(Math.min(...d.filter((r) => r.ms > 640 && r.ms < T0 - 5).map((r) => r.o))).toBe(0.25);
    }
    const rises = dots.map((d) => d.filter((r, i) => r.o === 1 && d[i - 1].o < 1).map((r) => r.ms));
    const order = [rises[0][0], rises[1][0], rises[2][0], rises[0][1], rises[1][1], rises[2][1]];
    expect(order).toEqual([...order].sort((a, b) => a - b));            // left, middle, right, left, middle, right
    const at = (d: { ms: number; o: number }[], t: number) => { // linear between keyframes
      const i = d.findIndex((r) => r.ms >= t);
      return i <= 0 ? d[0].o : d[i - 1].o + (d[i].o - d[i - 1].o) * ((t - d[i - 1].ms) / (d[i].ms - d[i - 1].ms));
    };
    for (let t = 725; t < T0; t += 190) { // halfway through each 190ms step exactly one dot is lit
      expect(dots.filter((d) => at(d, t) > 0.9)).toHaveLength(1);
    }
    for (const d of dots) { expect(at(d, T0 + 70)).toBeCloseTo(0, 2); expect(at(d, T0 - 1)).toBeCloseTo(0.25, 1); }
  });

  it("gives each dot a subtle bounce as it lights: it pops past its size, settles a little above it while lit, and returns to its size", () => {
    for (const k of [1, 2, 3]) {
      const scale = rowsOf(`iqon-chat-plus-dot-${k}-pop`).map((r) => ({ ms: r.ms, s: Number(r.body.match(/scale: ([\d.]+)/)![1]) }));
      const opacity = opacityRows(`iqon-chat-plus-dot-${k}`);
      const peaks = scale.filter((r, i) => r.s > 1.3 && scale[i - 1].s < 1.3);
      expect(peaks).toHaveLength(2);                                      // one pop for each pass
      expect(Math.max(...scale.map((r) => r.s))).toBeLessThanOrEqual(1.5); // subtle
      const rise = opacity.filter((r, i) => r.o === 1 && opacity[i - 1].o < 1).map((r) => r.ms);
      peaks.forEach((p, i) => expect(p.ms).toBeLessThan(rise[i]));        // the pop starts as the dot starts to light, before it is fully lit
      expect(scale.some((r) => r.s === 1.15)).toBe(true);                 // settles a little above its size while lit
      expect(scale[0].s).toBe(1);
      expect(scale[scale.length - 1].s).toBe(1);
    }
  });

  it("pops the empty bubble like the Task animation: shrinks, holds, stretches up past its size (height first), settles, and fits the frame", () => {
    const pop = popRows().filter((r) => r.ms >= T0 - 1);
    expect(Math.min(...pop.map((r) => r.sx))).toBeLessThan(0.85);
    expect(Math.min(...pop.map((r) => r.sy))).toBeLessThan(0.85);
    const tallest = pop.reduce((a, r) => (r.sy > a.sy ? r : a));
    const widest = pop.reduce((a, r) => (r.sx > a.sx ? r : a));
    expect(tallest.sy).toBeGreaterThanOrEqual(1.1);
    expect(widest.sx).toBeGreaterThanOrEqual(1.1);
    expect(tallest.ms).toBeLessThan(widest.ms);
    expect(Math.max(tallest.sy, widest.sx)).toBeLessThanOrEqual(1.2); // the bubble is 20 wide in a 24 frame
  });

  it("wipes the plus in left to right as the bubble grows, and keeps it hidden until then", () => {
    const plus = rowsOf("iqon-chat-plus-plus");
    const hidden = plus.filter((r) => r.body.includes("inset(-6% 100% -6% 0%)"));
    const full = plus.filter((r) => r.body.includes("inset(-6% -4% -6% -4%)"));
    expect(hidden[0].ms).toBeLessThan(200);                              // gone before the bubble returns
    expect(hidden[hidden.length - 1].ms).toBeGreaterThan(T0 + 300);      // still gone while the empty bubble shrinks
    const drawn = full.find((r) => r.ms > hidden[hidden.length - 1].ms)!;
    expect(drawn.ms).toBeLessThan(popRows().find((r) => r.ms > T0 && r.sx > 1.12)!.ms + 40); // fully drawn as the bubble reaches its widest
  });

  it("plays once, only while playing: every animation lasts the same 2.61s, none repeats", () => {
    const sheet = css();
    expect(sheet.match(/\[data-playing="true"\][^{]*\{animation:/g)).toHaveLength(6);
    expect(sheet.match(/ 2610ms linear/g)).toHaveLength(10);
    expect(sheet).not.toContain("infinite");
    const ungated = sheet.replace(/\[data-playing="true"\][^{]*\{animation:/g, "").replace(/@media.*$/, "");
    expect(ungated).not.toContain("animation:");
  });

  it("respects reduced motion", () => {
    expect(css()).toMatch(/@media \(prefers-reduced-motion: reduce\)\{[^}]*\[data-part\]\{animation: none !important;/);
  });
});

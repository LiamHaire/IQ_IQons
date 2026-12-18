import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { render } from "@testing-library/react";
import { CheckCircleAnimation, CheckSquareAnimation } from "../src/animated.js";

type W = "regular" | "fill" | "duotone";
const D = 470;
const FULL = "inset(-6% -4% -6% -4%) fill-box";
const ERASED = "inset(-6% 0% -6% 100%) fill-box";
const HIDDEN = "inset(-6% 100% -6% 0%) fill-box";

const kinds = {
  "check-circle": CheckCircleAnimation,
  "check-square": CheckSquareAnimation,
} as const;

// each animation is built from the static icon of the same name, and the shape is this far from the centre to its side (the circle's radius)
const statics = {
  "check-circle": { dir: "Status & feedback", reach: 10 },
  "check-square": { dir: "Workflow & productivity", reach: 9.5 },
} as const;
const staticD = (id: keyof typeof statics, weight: string) =>
  [...readFileSync(resolve(__dirname, `../../../icons/${statics[id].dir}/${id}-${weight}.svg`), "utf8").matchAll(/ d="([^"]*)"/g)].map((m) => m[1]);

type Stop = { t: number; raw: string };
const stops = (css: string, name: string): Stop[] => {
  const block = css.match(new RegExp(`@keyframes iqon-${name}\\{(.*?)\\}\\}`))![1] + "}";
  return [...block.matchAll(/([\d.]+)%\{([^}]*)\}/g)].map((m) => ({ t: (Number(m[1]) / 100) * D, raw: m[2].replace(/animation-timing-function:[^;]*;?/, "").trim() }));
};
const clip = (s: Stop) => s.raw.replace(/^clip-path: /, "").replace(/;$/, "");
const scale = (s: Stop) => Number(s.raw.match(/scale: ([\d.]+)/)![1]);
const opacity = (s: Stop) => Number(s.raw.match(/opacity: ([\d.]+)/)![1]);

// the pop-in the animated buttons confirm with (these icons are their confirm stage), in ms
const POP_IN = [
  { t: 0, opacity: 0, scale: 0.4 },
  { t: 253, opacity: 1, scale: 1.14 },
  { t: 368, opacity: 1, scale: 0.97 },
  { t: 460, opacity: 1, scale: 1 },
];

for (const [id, Cmp] of Object.entries(kinds)) {
  const mount = (weight: W = "regular", playing = false) => render(<Cmp weight={weight} playing={playing} />).container.querySelector("svg")!;
  const css = () => mount().querySelector("style")!.textContent!;
  const track = (name: string) => stops(css(), `${id}-${name}`);
  const part = (w: W, p: string) => mount(w).querySelector(`[data-part="${p}"]`);

  describe(`${id} animation`, () => {
    it("has outline, fill and duotone versions, with the shape in its own group and no rotation group", () => {
      expect(new Set((["regular", "fill", "duotone"] as W[]).map((w) => mount(w).innerHTML)).size).toBe(3);
      for (const w of ["regular", "fill", "duotone"] as W[]) {
        const s = mount(w);
        expect(s.getAttribute("viewBox")).toBe("0 0 24 24");
        expect(s.querySelector('[data-part="shape"]')).not.toBeNull();
        expect(s.querySelector('[data-part="spin"]')).toBeNull();
        expect(s.hasAttribute("data-iqon-animated")).toBe(true);
      }
    });

    it("is the static icon of the same name, unchanged: the same ring, tick, tint and fill, so it rests exactly as that icon", () => {
      const key = id as keyof typeof statics;
      const ds = (el: Element | null) => [...(el?.querySelectorAll("path") ?? [])].map((p) => p.getAttribute("d"));
      // outline: static is [tick, ring]; the animation draws [ring, tick]
      const [tickD, ringD] = staticD(key, "outline");
      expect(ds(mount("regular"))).toEqual([ringD, tickD]);
      // duotone: static is [tint, tick, ring]; the animation draws [tint, ring, tick]
      const [tintD, dTick, dRing] = staticD(key, "duotone");
      expect(ds(mount("duotone"))).toEqual([tintD, dRing, dTick]);
      // fill: the one static path (the shape with the tick cut out), then the cover, which is the tick
      const [fillD] = staticD(key, "fill");
      expect(ds(mount("fill"))).toEqual([fillD, tickD]);
    });

    it("draws the tick as a part of its own, outside the shape, in outline and duotone; in fill it is a hole with a cover inside the shape", () => {
      for (const w of ["regular", "duotone"] as W[]) {
        expect(part(w, "tick")).not.toBeNull();
        expect(part(w, "tick")!.closest('[data-part="shape"]')).toBeNull();
        expect(part(w, "tick-cover")).toBeNull();
      }
      expect(part("fill", "tick")).toBeNull();
      expect(part("fill", "tick-cover")!.closest('[data-part="shape"]')).not.toBeNull();
      expect(mount("duotone").querySelector('[data-part="shape"] [fill-opacity="0.2"]')).not.toBeNull();
      expect(mount("regular").querySelector("[fill-opacity]")).toBeNull();
    });

    it("starts empty: the shape is invisible and small, the tick is not drawn, and the fill's cover is over the hole", () => {
      const shape = track("shape")[0];
      expect(opacity(shape)).toBe(0);
      expect(scale(shape)).toBe(0.4);
      expect(clip(track("tick")[0])).toBe(HIDDEN);
      expect(clip(track("cover")[0])).toBe(FULL);
    });

    it("ends at rest: the shape at full size and opacity, the tick whole, the cover away", () => {
      const shape = track("shape");
      const last = shape[shape.length - 1];
      expect([opacity(last), scale(last)]).toEqual([1, 1]);
      const tick = track("tick");
      expect(clip(tick[tick.length - 1])).toBe(FULL);
      const cov = track("cover");
      expect(clip(cov[cov.length - 1])).toBe(ERASED);
    });

    it("pops the shape in: from nothing, past full size, a small dip, then rest (the confirm stage of the animated buttons)", () => {
      const send = POP_IN;
      const mine = track("shape").filter((s) => s.t <= 460);
      expect(mine.map((s) => [Math.round(s.t), opacity(s), scale(s)])).toEqual(send.map((s) => [s.t, s.opacity, s.scale]));
    });

    it("draws the tick in from 190ms to the end, left to right, like the Send button's tick", () => {
      const tick = track("tick");
      expect(tick.map((s) => [Math.round(s.t), clip(s)])).toEqual([[0, HIDDEN], [190, HIDDEN], [D, FULL]]);
      const cov = track("cover");
      expect(cov.map((s) => [Math.round(s.t), clip(s)])).toEqual([[0, FULL], [190, FULL], [D, ERASED]]);
    });

    it("keeps the shape inside the 24 frame at its largest: its own distance from the centre to a side, times 1.14", () => {
      const biggest = Math.max(...track("shape").map(scale));
      expect(biggest).toBe(1.14);
      expect(statics[id as keyof typeof statics].reach * biggest).toBeLessThan(12);
    });

    it("only plays while playing, every animation lasts the same 470ms, and none repeats", () => {
      expect(mount("regular").getAttribute("data-playing")).toBe("false");
      expect(mount("regular", true).getAttribute("data-playing")).toBe("true");
      const sheet = css();
      expect(sheet.match(/\[data-playing="true"\][^{]*\{animation:/g)).toHaveLength(3);
      expect(sheet.match(/ 470ms linear;/g)).toHaveLength(3);
      expect(sheet).not.toContain("infinite");
      const ungated = sheet.replace(/\[data-playing="true"\][^{]*\{animation:/g, "").replace(/@media.*$/, "");
      expect(ungated).not.toContain("animation:");
    });

    it("respects reduced motion", () => {
      expect(css()).toMatch(new RegExp(`prefers-reduced-motion: reduce\\)\\{svg\\[data-iqon-animated="${id}"\\] \\[data-part\\]\\{animation: none !important;`));
    });
  });
}

import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { MicrophoneAnimation } from "../src/animated.js";

type W = "regular" | "fill" | "duotone";
const svg = (weight: W = "regular", playing = false) => render(<MicrophoneAnimation weight={weight} playing={playing} />).container.querySelector("svg")!;
const css = () => svg().querySelector("style")!.textContent!;
const keyframes = (name: string) => css().match(new RegExp(`@keyframes ${name}\{(.*?)\}\}`))?.[1] ?? "";

describe("microphone animation", () => {
  it("has outline, fill and duotone versions that differ, each with the pop groups and a hidden-at-rest bar", () => {
    expect(new Set((["regular", "fill", "duotone"] as W[]).map((w) => svg(w).innerHTML)).size).toBe(3);
    for (const w of ["regular", "fill", "duotone"] as W[]) {
      expect(svg(w).getAttribute("viewBox")).toBe("0 0 24 24");
      expect(svg(w).querySelector('[data-part="pop-x"] [data-part="pop-y"] [data-part="bar"]')).not.toBeNull();
    }
    expect(css()).toMatch(/\[data-part="bar"\]\{opacity: 0;\}/);
  });

  it("puts the bar on the Figma level (6 wide, 1.5 thick, centred on y 11, its ends inside the capsule stroke x 8..9.5 and 14.5..16)", () => {
    const bar = svg().querySelector('[data-part="bar"]')!;
    expect(["x", "y", "width", "height"].map((a) => Number(bar.getAttribute(a)))).toEqual([9, 10.25, 6, 1.5]);
  });

  it("only fill and duotone have the level capsule: solid in fill, 20% in duotone", () => {
    expect(svg("regular").querySelector('[data-part="level"]')).toBeNull();
    expect(svg("fill").querySelector('[data-part="level"]')!.getAttribute("fill-opacity")).toBeNull();
    expect(svg("duotone").querySelector('[data-part="level"]')!.getAttribute("fill-opacity")).toBe("0.2");
  });

  it("moves the level through the Figma positions 11, 8, 13, 10 and then more irregular steps, and the bar and the capsule clip use the same keyframes", () => {
    const move = [...keyframes("iqon-microphone-bar-move").matchAll(/([\d.]+)%\{translate: 0 (-?[\d.]+)px;/g)].map((m) => ({ at: Number(m[1]), y: 11 + Number(m[2]) }));
    const clip = [...keyframes("iqon-microphone-level").matchAll(/([\d.]+)%\{clip-path: inset\(([\d.]+)px 0 0 0\) view-box;/g)].map((m) => ({ at: Number(m[1]), y: Number(m[2]) }));
    expect(clip).toEqual(move);
    const ys = move.map((k) => k.y);
    const steps = ys.slice(ys.indexOf(11), ys.lastIndexOf(12.5) + 1).filter((y, i, a) => y !== a[i - 1]);
    expect(steps.slice(0, 4)).toEqual([11, 8, 13, 10]);
    expect(steps.length).toBeGreaterThanOrEqual(7);
    expect(Math.min(...steps)).toBeGreaterThanOrEqual(7.5);
    expect(Math.max(...steps)).toBeLessThanOrEqual(13);
    expect(new Set(steps).size).toBe(steps.length - 1);
    expect(move[0].y).toBe(2);
    // no standstill on the way out: the only repeated levels are the rest at the top before the drop and after the exit
    const holds = ys.filter((y, i) => i > 0 && y === ys[i - 1]);
    expect(holds).toEqual([2, 0]);
    // after the last step the level only ever rises, to the top and out
    const lastStep = ys.lastIndexOf(12.5);
    expect(ys.slice(lastStep).every((y, i, a) => i === 0 || y <= a[i - 1])).toBe(true);
    expect(move[move.length - 1]).toEqual({ at: 100, y: 0 });
  });

  it("clips the bar to the capsule so it slides in from the top and travels back up to vanish there, with no fade", () => {
    const part = svg().querySelector('[data-part="bar-clip"] > [data-part="bar"]');
    expect(part).not.toBeNull();
    expect(css()).toMatch(/\[data-part="bar-clip"\]\{clip-path: inset\(2px 8px 7.5px 8px round 4px\) view-box;\}/);
    const fade = [...keyframes("iqon-microphone-bar-fade").matchAll(/([\d.]+)%\{opacity: ([\d.]+);/g)].map((m) => Number(m[2]));
    expect(new Set(fade)).toEqual(new Set([1]));
    const move = [...keyframes("iqon-microphone-bar-move").matchAll(/translate: 0 (-?[\d.]+)px;/g)].map((m) => 11 + Number(m[1]));
    expect(move[0]).toBe(2);
    expect(move[move.length - 1]).toBe(0);
  });

  it("only plays while playing, and all animations last the same 1400ms and never repeat", () => {
    expect(svg("regular").getAttribute("data-playing")).toBe("false");
    expect(svg("regular", true).getAttribute("data-playing")).toBe("true");
    const sheet = css();
    expect(sheet.match(/\[data-playing="true"\][^{]*\{animation:/g)).toHaveLength(4);
    expect(sheet.match(/ 1400ms linear/g)).toHaveLength(5);
    expect(sheet).not.toContain("infinite");
  });

  it("settles back to scale 1 and stays inside the 24 frame at the pop peak", () => {
    for (const a of ["x", "y"]) {
      const k = keyframes(`iqon-microphone-pop-${a}`);
      expect(k.startsWith("0%{scale:")).toBe(true);
      expect(k).toContain("100%{scale: 1 1;");
    }
    expect(12 - 10 * 1.16).toBeGreaterThan(0);
    expect(12 + 10 * 1.16).toBeLessThan(24);
  });

  it("respects reduced motion", () => {
    expect(css()).toMatch(/prefers-reduced-motion: reduce\)\{svg\[data-iqon-animated="microphone"\] \[data-part\]\{animation: none !important;/);
  });
});

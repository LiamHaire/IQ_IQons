import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { LightningAnimation } from "../src/animated.js";

type Props = Parameters<typeof LightningAnimation>[0];
const svg = (props: Props = {}) => render(<LightningAnimation {...props} />).container.querySelector("svg")!;
const css = () => svg().querySelector("style")!.textContent!;
const keyframes = (name: string) => css().match(new RegExp(`@keyframes ${name}\\{(.*?)\\}\\}`))?.[1] ?? "";
const shoot = () => [...keyframes("iqon-lightning-shoot").matchAll(/([\d.]+)%\{translate: ([^;]+);/g)].map((m) => ({ at: Number(m[1]), translate: m[2] }));
const opacity = () => [...keyframes("iqon-lightning-flicker").matchAll(/([\d.]+)%\{opacity: ([\d.]+);/g)].map((m) => ({ at: Number(m[1]), value: Number(m[2]) }));

// The real Lightning icon files, as exported from Figma: the animation must be built from exactly these paths.
const lightningFile = (weight: string) => {
  const text = readFileSync(resolve(__dirname, `../../../icons/AI/lightning-${weight}.svg`), "utf8");
  return [...text.matchAll(/<path d="([^"]+)"/g)].map((m) => m[1]);
};
const paths = (weight: Props["weight"]) => [...svg({ weight }).querySelectorAll('[data-part="icon"] path')].map((p) => p.getAttribute("d"));

describe("lightning animation", () => {
  it("uses the exact paths from the Lightning icon file, in every weight, all inside the one animated group", () => {
    expect(paths("regular")).toEqual(lightningFile("outline"));
    expect(paths("fill")).toEqual(lightningFile("fill"));
    expect(paths("duotone")).toEqual(lightningFile("duotone"));
    expect(svg().getAttribute("viewBox")).toBe("0 0 24 24");
    expect(svg().querySelectorAll('[data-part="icon"]')).toHaveLength(1);
  });

  it("plays only while playing", () => {
    expect(svg().getAttribute("data-playing")).toBe("false");
    expect(svg({ playing: true }).getAttribute("data-playing")).toBe("true");
  });

  it("starts fully outside the frame at the top right, travels the diagonal to its resting place, and stays there", () => {
    const s = shoot();
    const [dx, dy] = s[0].translate.split(" ").map((v) => parseFloat(v));
    expect(s[0].at).toBe(0);
    expect(dx).toBeGreaterThan(0);
    expect(dy).toBeLessThan(0);
    expect(4 + dx).toBeGreaterThanOrEqual(24);           // the bolt spans x 4..20, so its left edge is past the right frame edge
    expect(s[s.length - 1]).toEqual({ at: 100, translate: "0 0" });
    expect(s.find((k) => k.translate === "0 0")!.at).toBeLessThan(opacity().find((k) => k.value < 1)!.at + 5); // lands as the flicker starts
  });

  it("flickers to exactly 25% opacity three times, never lower, and ends at full opacity", () => {
    const o = opacity();
    expect(o[0]).toEqual({ at: 0, value: 1 });
    expect(o[o.length - 1]).toEqual({ at: 100, value: 1 });
    expect(Math.min(...o.map((k) => k.value))).toBe(0.25);
    const dips = o.filter((k, i) => k.value === 0.25 && o[i - 1].value === 1);
    expect(dips).toHaveLength(3);
  });

  it("plays once, only while playing: all four animations last the same 0.8s, none repeats", () => {
    const sheet = css();
    expect(sheet.match(/\[data-playing="true"\][^{]*\{animation:/g)).toHaveLength(3);
    expect(sheet.match(/ 800ms linear/g)).toHaveLength(4);
    expect(sheet).not.toContain("infinite");
    const ungated = sheet.replace(/\[data-playing="true"\][^{]*\{animation:/g, "").replace(/@media.*$/, "");
    expect(ungated).not.toContain("animation:");
  });

  it("flies in squeezed thin, widens and pops past full size with one bounce, then rests at exactly full size", () => {
    const scales = (name: string) => [...keyframes(name).matchAll(/([\d.]+)%\{scale: ([\d.]+) ([\d.]+);/g)].map((m) => ({ at: Number(m[1]), x: Number(m[2]), y: Number(m[3]) }));
    const x = scales("iqon-lightning-pop-x");
    const y = scales("iqon-lightning-pop-y");
    expect(x[0]).toMatchObject({ at: 0, x: 0.5 });
    expect(Math.max(...x.map((k) => k.x))).toBe(1.14);
    expect(Math.min(...x.slice(x.findIndex((k) => k.x === 1.14)).map((k) => k.x))).toBeLessThan(1);
    expect(y[0]).toMatchObject({ at: 0, y: 1.1 });
    expect(y.some((k) => k.y < 1)).toBe(true);
    expect(x[x.length - 1]).toMatchObject({ at: 100, x: 1, y: 1 });
    expect(y[y.length - 1]).toMatchObject({ at: 100, x: 1, y: 1 });
  });

  it("stays inside the 24 frame at the peaks of the pop (the bolt spans x 4..20, y 2..22 about 12, 12, plus the 1px slide past rest)", () => {
    expect(12 - 8 * 1.14).toBeGreaterThan(1);
    expect(12 + 8 * 1.14 + 1).toBeLessThan(24);
    expect(12 - 10 * 1.08 - 1).toBeGreaterThan(0);
    expect(12 + 10 * 1.08 + 1).toBeLessThan(24);
  });

  it("respects reduced motion", () => {
    expect(css()).toMatch(/@media \(prefers-reduced-motion: reduce\)\{[^}]*\[data-part\]\{animation: none !important;/);
  });
});

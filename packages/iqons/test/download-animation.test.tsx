import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { DownloadAnimation } from "../src/animated.js";

const CYCLE = 800;   // one pass of the loop, and the line's loop
const START = 100;   // the first drop starts after this
const DROP = 400;    // the first drop: from the arrow's place into the line
const svg = (props: Parameters<typeof DownloadAnimation>[0] = {}) => render(<DownloadAnimation {...props} />).container.querySelector("svg")!;
const css = () => svg().querySelector("style")!.textContent!;
const part = (name: string) => svg().querySelector(`[data-part="${name}"]`)!;
const block = (name: string) => css().match(new RegExp(`@keyframes iqon-download-${name}\\{(.*?)\\}\\}`))![1] + "}";

// the arrow's two keyframes are plain from/to: the whole travel is one straight, steady move
const fromTo = (name: string) => {
  const b = block(name);
  const [from, to] = [b.match(/from\{translate: 0 (-?[\d.]+)(?:px)?;/)![1], b.match(/to\{translate: 0 (-?[\d.]+)(?:px)?;/)![1]].map(Number);
  return { from, to, text: b };
};

type Stop = { pct: number; value: number; tf: number[] | null };
const track = (name: string, re: RegExp): Stop[] =>
  [...block(name).matchAll(/([\d.]+)%\{([^}]*)\}/g)].map((m) => {
    const tf = m[2].match(/cubic-bezier\(([^)]*)\)/);
    return { pct: Number(m[1]), value: Number(m[2].match(re)![1]), tf: tf ? tf[1].split(",").map(Number) : null };
  });
const line = () => track("line", /translate: 0 (-?[\d.]+)px/);
const clip = () => track("clip", /inset\(0 0 (-?[\d.]+)px 0\)/);
const popY = () => track("pop-y", /scale: 1 ([\d.]+)/);
const popX = () => track("pop-x", /scale: ([\d.]+) 1/);
const ms = (pct: number, total: number) => (pct / 100) * total;

// the static Download icon's own paths
const staticPaths = () => [...readFileSync(resolve(__dirname, "../../../icons/Documents & content/download-outline.svg"), "utf8").matchAll(/ d="([^"]*)"/g)].map((m) => m[1]);

describe("download animation", () => {
  it("is the static Download icon, unchanged: its line and its arrow, the arrow inside a clip group", () => {
    const [lineD, arrowD] = staticPaths();
    expect(part("line").getAttribute("d")).toBe(lineD);
    expect(part("arrow").getAttribute("d")).toBe(arrowD);
    expect(part("arrow").parentElement!.getAttribute("data-part")).toBe("arrow-clip");
    expect(svg().getAttribute("viewBox")).toBe("0 0 24 24");
    expect(svg().querySelectorAll('[data-part="pop-x"] > [data-part="pop-y"]')).toHaveLength(1);
  });

  it("is a loop that only plays when asked: the passes repeat forever, the first drop and the pop play once, and nothing runs while stopped", () => {
    expect(svg().getAttribute("data-playing")).toBe("false");
    expect(svg({ playing: true }).getAttribute("data-playing")).toBe("true");
    const sheet = css();
    expect(sheet.match(/infinite/g)).toHaveLength(3); // the arrow's passes, the line, the clip
    expect(sheet).toContain("iqon-download-pass 800ms linear 500ms infinite");
    expect(sheet).toContain("iqon-download-drop 400ms linear 100ms both");
    const ungated = sheet.replace(/\[data-playing="true"\][^{]*\{animation:/g, "").replace(/@media.*$/, "");
    expect(ungated).not.toContain("animation:");
    const sidecar = JSON.parse(readFileSync(resolve(__dirname, "../../../animated/download/download.json"), "utf8"));
    expect(sidecar.loop).toBe(true);
  });

  it("rolls the arrow down at one steady speed with no pause: no easing curve anywhere, and the first drop and every pass go at the same speed", () => {
    const drop = fromTo("drop"), pass = fromTo("pass");
    expect(drop.text).not.toContain("cubic-bezier");
    expect(pass.text).not.toContain("cubic-bezier");
    expect(css()).toMatch(/iqon-download-drop \d+ms linear/);
    expect(css()).toMatch(/iqon-download-pass \d+ms linear/);
    expect(drop.from).toBe(0);
    // the same distance in the same time, everywhere: units per millisecond
    const speed = (drop.to - drop.from) / DROP;
    expect((pass.to - pass.from) / CYCLE).toBeCloseTo(speed, 6);
    expect(speed).toBeGreaterThan(0);
  });

  it("makes every pass start above the frame and end inside the line, hidden at both ends, so the loop shows no seam and the arrow never rests", () => {
    const pass = fromTo("pass"), drop = fromTo("drop");
    // above the frame: even the arrow's head (18.33) is above the top
    expect(18.33 + pass.from).toBeLessThan(0);
    // inside the line: the arrow's top (2) has reached the top of the line (20.5), so the clip has hidden all of it
    expect(2 + pass.to).toBeGreaterThanOrEqual(20.5);
    expect(2 + drop.to).toBeGreaterThanOrEqual(20.5);
    // a pass starts exactly when the first drop is over, so the arrow is never still between them
    expect(START + DROP).toBe(500);
    expect(css()).toContain("iqon-download-pass 800ms linear 500ms infinite");
  });

  it("rests the line and the clip at the start and end of their loop", () => {
    const l = line(), c = clip();
    expect([l[0].value, l[l.length - 1].value]).toEqual([0, 0]);
    expect([c[0].value, c[c.length - 1].value]).toEqual([3.5, 3.5]);
  });

  it("clips the arrow at the top of the line, and the clip follows the line, so the arrow always meets it", () => {
    const l = line(), c = clip();
    expect(c.map((s) => s.pct)).toEqual(l.map((s) => s.pct));
    for (let i = 0; i < l.length; i++) expect(c[i].value).toBeCloseTo(3.5 - l[i].value, 2);
  });

  it("makes the line dip 1px as the arrow's head lands, then spring back past its place and settle", () => {
    const l = line();
    const down = l.find((s) => s.value === 1)!;
    const landing = l.find((s, i) => i > 0 && l[i - 1].value === 0 && s.value === 0 && s.tf !== null)!;
    expect(ms(down.pct, CYCLE) - ms(landing.pct, CYCLE)).toBeLessThanOrEqual(80); // it dips quickly
    const after = l.slice(l.indexOf(down) + 1);
    expect(Math.min(...after.map((s) => s.value))).toBeLessThan(0);           // it springs back past its place
    expect(Math.min(...after.map((s) => s.value))).toBeGreaterThan(-0.6);    // by less than the dip
    expect(ms(after[after.length - 1].pct, CYCLE)).toBe(CYCLE);
    expect(after[after.length - 1].value).toBe(0);
  });

  it("starts each dip exactly when the arrow's head meets the line: the first landing and every one after it", () => {
    const pass = fromTo("pass"), drop = fromTo("drop");
    const reach = 20.5 - 18.33; // 2.17 units down
    const firstLanding = START + (reach / (drop.to - drop.from)) * DROP;
    const landingInPass = ((reach - pass.from) / (pass.to - pass.from)) * CYCLE;
    const l = line();
    const dipStart = ms(l.find((s, i) => i > 0 && l[i - 1].value === 0 && s.value === 0 && s.tf !== null)!.pct, CYCLE);
    const delay = Number(css().match(/iqon-download-line 800ms linear (-?\d+)ms infinite/)![1]);
    // the line's loop is started part-way in, so its first dip is the first landing
    expect(Math.abs(dipStart + delay - firstLanding)).toBeLessThanOrEqual(2);
    // and a dip in every later pass lines up with a landing in that pass (the passes start at 500ms)
    expect(Math.abs(500 + landingInPass - (firstLanding + CYCLE))).toBeLessThanOrEqual(2);
    expect(Math.abs(dipStart - landingInPass)).toBeLessThanOrEqual(2);
    expect(css()).toContain("iqon-download-clip 800ms linear -300ms infinite");
  });

  it("does the standard pop once: shrinks to 0.84, grows past full size as the head first lands, dips, and rests on exactly 1", () => {
    const y = popY(), x = popX();
    for (const t of [y, x]) {
      expect(t[0].value).toBe(1);
      expect(Math.min(...t.map((s) => s.value))).toBe(0.84);
      expect(Math.max(...t.map((s) => s.value))).toBe(1.16);
      expect(t[t.length - 1].value).toBe(1);
    }
    // the height leads the width
    const grow = (t: Stop[]) => t.find((s) => s.value === 1.16)!.pct;
    expect(grow(y)).toBeLessThan(grow(x));
    // growing starts as the head first lands, at about 146ms
    const popMs = Number(css().match(/iqon-download-pop-y (\d+)ms linear;/)![1]);
    const growStart = y.find((s, i) => i > 0 && s.value === 0.84 && y[i + 1]?.value === 1.16)!;
    expect(Math.abs(ms(growStart.pct, popMs) - 146)).toBeLessThanOrEqual(6);
    // at 1.16 about (12, 12) the icon spans 12 +- 10 * 1.16 = 0.4 to 23.6, inside the frame
    expect(12 - 10 * 1.16).toBeGreaterThan(0);
    expect(12 + 10 * 1.16).toBeLessThan(24);
  });

  it("respects reduced motion", () => {
    expect(css()).toMatch(/@media \(prefers-reduced-motion: reduce\)\{svg\[data-iqon-animated="download"\] \[data-part\]\{animation: none !important;/);
  });
});

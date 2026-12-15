import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { TaskAnimation } from "../src/animated.js";

type Props = Parameters<typeof TaskAnimation>[0];
const svg = (props: Props = {}) => render(<TaskAnimation {...props} />).container.querySelector("svg")!;
const css = () => svg().querySelector("style")!.textContent!;
const part = (name: string, props: Props = {}) => svg(props).querySelector(`[data-part="${name}"]`);
const keyframes = (name: string) => css().match(new RegExp(`@keyframes ${name}\\{(.*?)\\}\\}`))?.[1] ?? "";
const scales = () => [...keyframes("iqon-task-icon").matchAll(/([\d.]+)%\{scale: ([\d.]+) ([\d.]+);/g)].map((m) => ({ at: Number(m[1]), x: Number(m[2]), y: Number(m[3]) }));
const lowest = () => scales().reduce((a, k) => (k.y < a.y ? k : a));
const highest = () => scales().reduce((a, k) => (k.y > a.y ? k : a));
const clips = (name: string) => [...keyframes(name).matchAll(/([\d.]+)%\{clip-path: ([^;]+);/g)].map((m) => ({ at: Number(m[1]), clip: m[2] }));

// The real Task icon files, as exported from Figma: the animation must be built from exactly these paths.
const taskFile = (weight: string) => {
  const text = readFileSync(resolve(__dirname, `../../../icons/Workflow & productivity/task-${weight}.svg`), "utf8");
  return [...text.matchAll(/<path d="([^"]+)"/g)].map((m) => m[1]);
};
const dOf = (el: Element | null) => el!.getAttribute("d");

const FULL = "inset(-6% -4% -6% -4%) fill-box";
const isHidden = (clip: string) => /^inset\(-6% (100% -6% 0%|0% -6% 100%)\) fill-box$/.test(clip);

describe("task animation", () => {
  it("uses the exact tick and clipboard paths from the Task icon file, in every weight", () => {
    const [tick, body] = taskFile("outline");
    expect(dOf(part("tick"))).toBe(tick);
    expect(dOf(part("icon")!.querySelector("path"))).toBe(body);
    const [tint, dTick, dBody] = taskFile("duotone");
    const duo = [...part("icon", { weight: "duotone" })!.querySelectorAll("path")];
    expect(duo.map((p) => p.getAttribute("d"))).toEqual([tint, dBody, dTick]);
    expect(dTick).toBe(tick);
    const [fillBody] = taskFile("fill");
    const fill = [...part("icon", { weight: "fill" })!.querySelectorAll("path")];
    expect(fill[0].getAttribute("d")).toBe(fillBody);
    expect(dOf(part("tick-cover", { weight: "fill" }))).toBe(tick);
    expect(svg().getAttribute("viewBox")).toBe("0 0 24 24");
  });

  it("rests as the plain Task icon: tick whole in outline and duotone, the fill's cover hidden", () => {
    const tick = part("tick")!;
    expect(tick.getAttribute("fill")).toBe("currentColor");
    expect(tick.getAttribute("stroke")).toBeNull();
    expect(tick.getAttribute("style")).toBeNull();
    expect(css()).toMatch(/\[data-part="tick-cover"\]\{clip-path: inset\(-6% 100% -6% 0%\) fill-box;\}/);
    expect(part("tick", { weight: "fill" })).toBeNull();
    expect(svg().getAttribute("data-playing")).toBe("false");
    expect(svg({ playing: true }).getAttribute("data-playing")).toBe("true");
  });

  it("shrinks the clipboard, holds, then stretches it past its size (height first, then width), never past what fits the 24x24 frame", () => {
    const s = scales();
    expect(s[0]).toEqual({ at: 0, x: 1, y: 1 });
    expect(s[s.length - 1]).toEqual({ at: 100, x: 1, y: 1 });
    const min = lowest(), max = highest();
    expect(min.y).toBeLessThan(0.9);
    expect(min.x).toBeLessThan(0.9);
    expect(max.y).toBeGreaterThanOrEqual(1.1);
    expect(min.at).toBeLessThan(max.at);                 // shrinks first, then grows
    const widest = s.reduce((a, k) => (k.x > a.x ? k : a));
    expect(widest.x).toBeGreaterThanOrEqual(1.1);
    expect(max.at).toBeLessThan(widest.at);              // the height leads the width
    // scaled about (12, 14): the clipboard is x 4..20, y 2..22, so it must still fit 0..24
    expect(14 - 12 * max.y).toBeGreaterThanOrEqual(0);
    expect(14 + 8 * max.y).toBeLessThanOrEqual(24);
    expect(12 - 8 * widest.x).toBeGreaterThanOrEqual(0);
    expect(css()).toMatch(/\[data-part="icon"\]\{transform-box: view-box;transform-origin: 12px 14px;\}/);
  });

  it("clears the tick first, keeps it gone while the clipboard is at its smallest, and draws it back in as the clipboard pops up", () => {
    const t = clips("iqon-task-tick");
    const smallestAt = lowest().at;
    const peakAt = highest().at;
    expect(t[0]).toEqual({ at: 0, clip: FULL });
    expect(t[t.length - 1]).toEqual({ at: 100, clip: FULL });
    const hidden = t.filter((k) => isHidden(k.clip));
    const goneBy = hidden[0].at, backFrom = hidden[hidden.length - 1].at;
    expect(goneBy).toBeLessThan(smallestAt);             // erased before the clipboard has finished shrinking
    expect(backFrom).toBeGreaterThan(smallestAt);        // still gone when it is at its smallest...
    expect(backFrom).toBeLessThan(peakAt);               // ...and starts to appear before it has finished growing
    expect(t.find((k) => k.clip === FULL && k.at > backFrom)!.at).toBeGreaterThan(peakAt - 10); // fully drawn about as it peaks
  });

  it("wipes the tick away and in again from the left, and the two hidden states have no width, so nothing flashes between them", () => {
    const t = clips("iqon-task-tick");
    expect(t[1].clip).toBe("inset(-6% 0% -6% 100%) fill-box");   // erase: clipped from the left until nothing remains
    expect(t[2].clip).toBe("inset(-6% 100% -6% 0%) fill-box");   // draw in: clipped from the right, growing from the left
  });

  it("covers and uncovers the fill's tick hole on the same schedule", () => {
    const tick = clips("iqon-task-tick"), cover = clips("iqon-task-cover");
    expect(cover[0].at).toBe(0);
    expect(isHidden(cover[0].clip)).toBe(true);          // starts uncovered (the resting tick shows)...
    const fullyCovered = cover.filter((k) => k.clip === FULL);
    expect(fullyCovered.length).toBeGreaterThanOrEqual(2);
    // ...is fully covered exactly while the tick is hidden, and uncovered again when the tick is back
    expect(fullyCovered[0].at).toBe(tick.find((k) => isHidden(k.clip))!.at);
    expect(fullyCovered[fullyCovered.length - 1].at).toBe(tick.filter((k) => isHidden(k.clip)).pop()!.at);
    expect(isHidden(cover[cover.length - 1].clip)).toBe(true);
  });

  it("plays once, only while playing: every animation lasts the same 0.84s, none repeats", () => {
    const sheet = css();
    expect(sheet.match(/\[data-playing="true"\][^{]*\{animation:/g)).toHaveLength(3);
    expect(sheet.match(/ 840ms /g)).toHaveLength(3);
    expect(sheet).not.toContain("infinite");
    const ungated = sheet.replace(/\[data-playing="true"\][^{]*\{animation:/g, "").replace(/@media.*$/, "");
    expect(ungated).not.toContain("animation:");
  });

  it("respects reduced motion", () => {
    expect(css()).toMatch(/@media \(prefers-reduced-motion: reduce\)\{[^}]*\[data-part\]\{animation: none !important;/);
  });
});

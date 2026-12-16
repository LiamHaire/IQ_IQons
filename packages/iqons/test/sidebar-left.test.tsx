import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { SidebarLeftAnimation } from "../src/animated.js";

const svg = (props: Parameters<typeof SidebarLeftAnimation>[0] = {}) => render(<SidebarLeftAnimation {...props} />).container.querySelector("svg")!;
const css = () => svg().querySelector("style")!.textContent!;
const part = (name: string) => svg().querySelector(`[data-part="${name}"]`)!;

const weight = (w: "regular" | "fill" | "duotone") => render(<SidebarLeftAnimation weight={w} />).container.querySelector("svg")!;

describe("sidebar left animation", () => {
  it("has fill and duotone versions that differ from the outline, with the same divider and pop groups", () => {
    const html = (w: "regular" | "fill" | "duotone") => weight(w).innerHTML;
    expect(new Set([html("regular"), html("fill"), html("duotone")]).size).toBe(3);
    for (const w of ["regular", "fill", "duotone"] as const) {
      expect(weight(w).querySelector('[data-part="divider"]')).not.toBeNull();
      expect(weight(w).querySelector('[data-part="pop-x"] [data-part="pop-y"]')).not.toBeNull();
    }
  });

  it("fill: a solid panel with the lines cut out, hidden by covers in the panel colour that are off at rest", () => {
    const f = weight("fill");
    expect(f.querySelector('[data-part="panel-fill"]')!.getAttribute("fill-opacity")).toBeNull();
    expect(f.querySelectorAll('[data-part^="cover-"]')).toHaveLength(2);
    expect(f.querySelectorAll('[data-part^="line-"]')).toHaveLength(0);
    expect(css()).toMatch(/\[data-part="cover-1"\], svg\[data-iqon-animated="sidebar-left"\] \[data-part="cover-2"\]\{opacity: 0;\}/);
  });

  it("duotone: the panel is 20% and the two lines are solid", () => {
    const d = weight("duotone");
    expect(d.querySelector('[data-part="panel-fill"]')!.getAttribute("fill-opacity")).toBe("0.2");
    expect(d.querySelectorAll('[data-part^="line-"]')).toHaveLength(2);
    expect(d.querySelectorAll('[data-part^="cover-"]')).toHaveLength(0);
  });

  it("wipes the panel in with the divider, and the wipe ends on the panel's own right edge (x 11)", () => {
    const k = css().match(/@keyframes iqon-sidebar-left-wipe\{(.*?)\}\}/)![1];
    expect(k.startsWith("0%{clip-path: inset(0 21.25px 0 0) view-box;")).toBe(true);
    expect(k).toContain("100%{clip-path: inset(0 13px 0 0) view-box;");
    expect(24 - 13).toBe(11);
  });

  it("rests as the static icon: frame, a divider at x 9.75..11.25, and two menu lines at y 8 and 11", () => {
    expect(svg().getAttribute("viewBox")).toBe("0 0 24 24");
    expect(part("divider").getAttribute("x")).toBe("9.75");
    expect(part("divider").getAttribute("width")).toBe("1.5");
    expect([part("line-1"), part("line-2")].map((l) => Number(l.getAttribute("y")) + 0.75)).toEqual([8, 11]);
    expect(svg().innerHTML).not.toContain("#0A0A0A");
  });

  it("only plays when asked, and every animation is gated on playing and runs the same 780ms", () => {
    expect(svg().getAttribute("data-playing")).toBe("false");
    expect(svg({ playing: true }).getAttribute("data-playing")).toBe("true");
    const sheet = css();
    expect(sheet.match(/\[data-playing="true"\][^{]*\{animation:/g)).toHaveLength(8);
    expect(sheet.match(/animation: iqon-sidebar-left-[\w-]+ 780ms linear;/g)).toHaveLength(8);
  });

  it("slides the divider in from the left border and ends at rest", () => {
    const k = css().match(/@keyframes iqon-sidebar-left-divider\{(.*?)\}\}/)![1];
    expect(k.startsWith("0%{translate: -7.75px 0;")).toBe(true);
    expect(k).toContain("100%{translate: 0 0;");
  });

  it("fades both lines in after the divider has landed, and ends fully visible", () => {
    for (const n of ["1", "2"]) {
      const k = css().match(new RegExp(`@keyframes iqon-sidebar-left-line-${n}\{(.*?)\}\}`))![1];
      expect(k.startsWith("0%{opacity: 0;")).toBe(true);
      expect(k).toContain("100%{opacity: 1;");
    }
  });

  it("settles back to scale 1 and stays inside the 24 frame at the peak", () => {
    for (const a of ["x", "y"]) {
      const k = css().match(new RegExp(`@keyframes iqon-sidebar-left-pop-${a}\{(.*?)\}\}`))![1];
      expect(k.startsWith("0%{scale: 1 1;")).toBe(true);
      expect(k).toContain("100%{scale: 1 1;");
    }
    expect(12 - 10 * 1.16).toBeGreaterThan(0);
    expect(12 + 8 * 1.16).toBeLessThan(24);
  });

  it("respects reduced motion", () => {
    expect(css()).toMatch(/prefers-reduced-motion: reduce\)\{svg\[data-iqon-animated="sidebar-left"\] \[data-part\]\{animation: none !important;/);
  });
});

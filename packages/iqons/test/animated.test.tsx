import { readdirSync } from "node:fs";
import { join } from "node:path";
import { createRef } from "react";
import type { ReactElement } from "react";
import { fireEvent, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import * as animated from "../src/animated.js";
import { BellRingingAnimation } from "../src/animated.js";
import type { AnimatedIcon } from "../src/animated.js";
import * as library from "../src/index.js";

const svgOf = (el: ReactElement) => render(el).container.querySelector("svg")!;
const part = (svg: SVGSVGElement, name: string) => svg.querySelector(`[data-part="${name}"]`);

describe("bell ringing animation", () => {
  it("exports one component per animated/ folder from the animated entry point only, so the static icon exports stay exactly the manifest", () => {
    const folders = readdirSync(join(process.cwd(), "animated"), { withFileTypes: true }).filter((d) => d.isDirectory());
    const expected = folders.map((d) => d.name.split("-").map((w) => w[0].toUpperCase() + w.slice(1)).join("") + "Animation").sort();
    expect(Object.keys(animated).sort()).toEqual(expected);
    expect(Object.keys(library)).not.toContain("BellRingingAnimation");
    const typed: AnimatedIcon = BellRingingAnimation;
    expect(typed.displayName).toBe("BellRingingAnimation");
  });

  it("renders the 24-grid root with the same prop defaults as static icons", () => {
    const svg = svgOf(<BellRingingAnimation />);
    expect(svg.getAttribute("xmlns")).toBe("http://www.w3.org/2000/svg");
    expect(svg.getAttribute("viewBox")).toBe("0 0 24 24");
    expect(svg.getAttribute("width")).toBe("1em");
    expect(svg.getAttribute("height")).toBe("1em");
    expect(svg.getAttribute("color")).toBe("currentColor");
    expect(svg.hasAttribute("transform")).toBe(false);
  });

  it("applies size, color, alt, mirrored and forwards ref, className and data-* to the svg", () => {
    const ref = createRef<SVGSVGElement>();
    const svg = render(<BellRingingAnimation ref={ref} size={32} color="red" alt="Notifications" mirrored className="size-icon" data-icon="x" />).container.querySelector("svg")!;
    expect(ref.current).toBe(svg);
    expect(svg.getAttribute("width")).toBe("32");
    expect(svg.getAttribute("color")).toBe("red");
    expect(svg.getAttribute("transform")).toBe("scale(-1, 1)");
    expect(svg.getAttribute("class")).toBe("size-icon");
    expect(svg.getAttribute("data-icon")).toBe("x");
    expect(svg.querySelector("title")?.textContent).toBe("Notifications");
  });

  it("never plays unless asked: playing defaults to false and is not inherited from anything", () => {
    expect(svgOf(<BellRingingAnimation />).getAttribute("data-playing")).toBe("false");
    expect(svgOf(<BellRingingAnimation playing={false} />).getAttribute("data-playing")).toBe("false");
    expect(svgOf(<BellRingingAnimation playing />).getAttribute("data-playing")).toBe("true");
  });

  it("follows the playing prop, and the consuming app can wire it to hover", () => {
    const { container, rerender } = render(<BellRingingAnimation />);
    const svg = container.querySelector("svg")!;
    expect(svg.getAttribute("data-playing")).toBe("false");
    rerender(<BellRingingAnimation playing />);
    expect(svg.getAttribute("data-playing")).toBe("true");
    rerender(<BellRingingAnimation playing={false} />);
    expect(svg.getAttribute("data-playing")).toBe("false");
  });

  it("passes onAnimationEnd through so the app can reset playing", () => {
    let ended = 0;
    const svg = svgOf(<BellRingingAnimation playing onAnimationEnd={() => ended++} />);
    fireEvent.animationEnd(part(svg, "clapper")!);
    expect(ended).toBe(1);
  });

  it("keeps the animated parts: bell > body + clapper, and a mark group on each side that is hidden until animated", () => {
    const svg = svgOf(<BellRingingAnimation />);
    expect(part(svg, "bell")!.contains(part(svg, "body"))).toBe(true);
    expect(part(svg, "bell")!.contains(part(svg, "clapper"))).toBe(true);
    for (const side of ["marks-left", "marks-right"]) {
      expect(part(svg, side)!.getAttribute("opacity")).toBe("0");
      expect(part(svg, side)!.parentElement).toBe(svg);
    }
  });

  it("draws different artwork per weight and falls back to regular for weights it has none for", () => {
    const inner = (el: ReactElement) => svgOf(el).innerHTML;
    const seen = new Set((["regular", "fill", "duotone"] as const).map((w) => inner(<BellRingingAnimation weight={w} />)));
    expect(seen.size).toBe(3);
    expect(inner(<BellRingingAnimation weight="bold" />)).toBe(inner(<BellRingingAnimation />));
    expect(svgOf(<BellRingingAnimation weight="duotone" />).querySelector('[fill-opacity="0.2"]')).not.toBeNull();
  });

  it("carries its animation CSS inside the svg, scoped to itself and gated on data-playing", () => {
    const css = svgOf(<BellRingingAnimation />).querySelector("style")!.textContent!;
    expect(css).toContain('svg[data-iqon-animated="bell-ringing"][data-playing="true"] [data-part="bell"]{animation:');
    expect(css).toContain("@keyframes iqon-bell-ringing-swing");
    expect(css).toContain("prefers-reduced-motion");
    // Once the gated rules and the reduced-motion block are removed, nothing may declare an animation.
    const ungated = css.replace(/\[data-playing="true"\][^{]*\{animation:/g, "").replace(/@media.*$/, "");
    expect(ungated).not.toContain("animation:");
  });
});

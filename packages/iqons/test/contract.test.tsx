import { createRef } from "react";
import type { ReactElement } from "react";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import * as library from "../src/index.js";
import type { Icon, IconProps, IconWeight } from "../src/index.js";
import manifest from "../manifest.json";

// Any icon with every required weight; tests never hardcode icon names.
const full = manifest.icons.find((i) => i.weights.includes("fill") && i.weights.includes("duotone"));
if (!full) throw new Error("contract tests need at least one icon with regular, fill and duotone weights");
const CheckCircleIcon = (library as Record<string, Icon>)[full.name];
const CircleIcon = CheckCircleIcon;

// Compile-time contract: every export is an Icon, and Icon-typed config accepts them (spec section 6.2).
const config: { icon: Icon; label: string }[] = [{ icon: CheckCircleIcon, label: "ok" }];
const optional: { icon?: Icon } = { icon: CircleIcon };
const props: IconProps = { size: 16, weight: "duotone", mirrored: true, alt: "x", "aria-hidden": true };
const everyExportIsIcon: Record<string, Icon> = { ...library };

const svgOf = (el: ReactElement) => render(el).container.querySelector("svg")!;

describe("render contract", () => {
  it("renders the Phosphor-compatible root element", () => {
    const svg = svgOf(<CheckCircleIcon />);
    expect(svg.getAttribute("xmlns")).toBe("http://www.w3.org/2000/svg");
    expect(svg.getAttribute("viewBox")).toBe("0 0 256 256");
    expect(svg.getAttribute("width")).toBe("1em");
    expect(svg.getAttribute("height")).toBe("1em");
    expect(svg.getAttribute("fill")).toBe("currentColor");
  });

  it("does not add aria-hidden, role, focusable or inline style", () => {
    const svg = svgOf(<CheckCircleIcon />);
    for (const a of ["aria-hidden", "role", "focusable", "style", "class"]) expect(svg.hasAttribute(a)).toBe(false);
  });

  it("applies size and color", () => {
    const svg = svgOf(<CheckCircleIcon size={20} color="red" />);
    expect(svg.getAttribute("width")).toBe("20");
    expect(svg.getAttribute("height")).toBe("20");
    expect(svg.getAttribute("fill")).toBe("red");
  });

  it("forwards the ref to the svg element", () => {
    const ref = createRef<SVGSVGElement>();
    render(<CheckCircleIcon ref={ref} />);
    expect(ref.current).toBeInstanceOf(SVGSVGElement);
  });

  it("spreads className, data-*, aria-* and handlers onto the svg", () => {
    let clicked = false;
    const svg = svgOf(
      <CheckCircleIcon className="size-icon" data-icon="inline-start" aria-hidden onClick={() => (clicked = true)} />,
    );
    expect(svg.getAttribute("class")).toBe("size-icon");
    expect(svg.getAttribute("data-icon")).toBe("inline-start");
    expect(svg.getAttribute("aria-hidden")).toBe("true");
    svg.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(clicked).toBe(true);
  });

  it("renders <title> first when alt is given", () => {
    const svg = svgOf(<CheckCircleIcon alt="Done" />);
    expect(svg.firstElementChild?.tagName).toBe("title");
    expect(svg.firstElementChild?.textContent).toBe("Done");
    expect(svgOf(<CheckCircleIcon />).querySelector("title")).toBeNull();
  });

  it("mirrors with scale(-1, 1)", () => {
    expect(svgOf(<CheckCircleIcon mirrored />).getAttribute("transform")).toBe("scale(-1, 1)");
    expect(svgOf(<CheckCircleIcon />).hasAttribute("transform")).toBe(false);
  });

  it("has a stable displayName", () => {
    expect(CheckCircleIcon.displayName).toBe(full.name);
  });
});

describe("weights", () => {
  const inner = (el: ReactElement) => svgOf(el).innerHTML;

  it("defaults to regular and draws different artwork per weight", () => {
    expect(inner(<CheckCircleIcon />)).toBe(inner(<CheckCircleIcon weight="regular" />));
    const seen = new Set((["regular", "fill", "duotone"] as IconWeight[]).map((w) => inner(<CheckCircleIcon weight={w} />)));
    expect(seen.size).toBe(3);
  });

  it("falls back to regular (never blank) for weights with no artwork", () => {
    for (const w of ["thin", "light", "bold"] as IconWeight[]) {
      const html = inner(<CheckCircleIcon weight={w} />);
      expect(html).not.toBe("");
      expect(html).toBe(inner(<CheckCircleIcon />));
    }
  });

  it("duotone has a layer at opacity 0.2", () => {
    expect(svgOf(<CheckCircleIcon weight="duotone" />).querySelector('[opacity="0.2"], [fill-opacity="0.2"]')).not.toBeNull();
  });
});

describe("generated package", () => {
  it("exports exactly the icons in the manifest, all PascalCase with an Icon suffix", () => {
    expect(Object.keys(library).sort()).toEqual(manifest.icons.map((i) => i.name).sort());
    for (const name of Object.keys(library)) expect(name).toMatch(/^[A-Z][A-Za-z0-9]*Icon$/);
  });

  it("type-level checks compile", () => {
    expect(config[0].icon).toBe(CheckCircleIcon);
    expect(optional.icon).toBe(CircleIcon);
    expect(props.size).toBe(16);
    expect(Object.keys(everyExportIsIcon).length).toBe(manifest.count);
  });
});

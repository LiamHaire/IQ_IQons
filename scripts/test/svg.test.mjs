import { describe, expect, it } from "vitest";
import { parseIconSvg, serializeNodes, toComponentName } from "../lib/svg.mjs";

const wrap = (inner, attrs = 'viewBox="0 0 256 256"') => `<svg xmlns="http://www.w3.org/2000/svg" ${attrs}>${inner}</svg>`;

describe("toComponentName", () => {
  it("PascalCases with an Icon suffix and never doubles it", () => {
    expect(toComponentName("check-circle")).toBe("CheckCircleIcon");
    expect(toComponentName("arrow-u-up-left")).toBe("ArrowUUpLeftIcon");
    expect(toComponentName("eye-icon")).toBe("EyeIcon");
  });
});

describe("parseIconSvg", () => {
  it("drops colours so shapes inherit currentColor, keeps opacity", () => {
    const r = parseIconSvg(wrap('<path d="M0 0" fill="#123456" opacity="0.2"/>'));
    expect(r.errors).toEqual([]);
    expect(serializeNodes(r.nodes)).toBe('<path d="M0 0" opacity="0.2" />');
    expect(r.hasOpacity).toBe(true);
  });

  it("converts attribute names to JSX", () => {
    const r = parseIconSvg(wrap('<path d="M0 0" fill-rule="evenodd" clip-rule="evenodd"/>'));
    expect(serializeNodes(r.nodes)).toContain('fillRule="evenodd" clipRule="evenodd"');
  });

  it("rescales other grids and honours viewBox offsets", () => {
    const r = parseIconSvg(wrap('<path d="M0 0"/>', 'viewBox="0 0 24 24"'));
    expect(r.nodes[0].attrs.transform).toBe("scale(10.666667)");
    const off = parseIconSvg(wrap('<path d="M0 0"/>', 'viewBox="2 4 256 256"'));
    expect(off.nodes[0].attrs.transform).toBe("translate(-2 -4)");
  });

  it("uses width/height when there is no viewBox", () => {
    expect(parseIconSvg(wrap('<path d="M0 0"/>', 'width="128" height="128"')).nodes[0].attrs.transform).toBe("scale(2)");
  });

  it("drops a full-canvas clip and flattens the wrapper group", () => {
    const r = parseIconSvg(
      wrap('<g clip-path="url(#c)"><path d="M0 0"/></g><defs><clipPath id="c"><rect width="256" height="256"/></clipPath></defs>'),
    );
    expect(r.errors).toEqual([]);
    expect(r.nodes.map((n) => n.tag)).toEqual(["path"]);
  });

  it("keeps shapes filled when the source root says fill=none but the shape has its own fill", () => {
    const r = parseIconSvg(wrap('<path d="M0 0" fill="#000"/>', 'viewBox="0 0 256 256" fill="none"'));
    expect(r.nodes[0].attrs.fill).toBeUndefined();
    const stroke = parseIconSvg(wrap('<path d="M0 0" stroke="#000"/>', 'viewBox="0 0 256 256" fill="none"'));
    expect(stroke.nodes[0].attrs.fill).toBe("none");
    expect(stroke.nodes[0].attrs.stroke).toBe("currentColor");
    expect(stroke.warnings.join()).toMatch(/strokes/);
  });

  it("errors on unsupported content", () => {
    expect(parseIconSvg(wrap("<text>hi</text>")).errors[0]).toMatch(/<text>/);
    expect(parseIconSvg(wrap('<path d="M0 0" fill="url(#g)"/>')).errors[0]).toMatch(/gradients/);
    expect(parseIconSvg(wrap('<path d="M0 0" clip-path="url(#nope)"/>')).errors[0]).toMatch(/clip-path/);
    expect(parseIconSvg(wrap("")).errors[0]).toMatch(/no drawable shapes/);
    expect(parseIconSvg("<p/>").errors[0]).toMatch(/no <svg>/);
    expect(parseIconSvg(wrap('<path d="M0 0"/>', 'viewBox="0 0 24 12"')).errors[0]).toMatch(/square/);
  });
});

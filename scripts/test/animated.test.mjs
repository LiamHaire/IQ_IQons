import { describe, expect, it } from "vitest";
import { minifyCss, parseAnimatedSvg } from "../lib/animated.mjs";
import { serializeNodes } from "../lib/svg.mjs";

const wrap = (inner, viewBox = "0 0 24 24") => `<svg width="24" height="24" viewBox="${viewBox}" fill="none" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;

describe("parseAnimatedSvg", () => {
  it("keeps data-part groups, nesting and paint attributes, and drops xmlns/id/class", () => {
    const { nodes, errors } = parseAnimatedSvg(wrap('<g data-part="bell" id="x" class="y"><path d="M0 0" fill="currentColor" fill-rule="evenodd"/></g>'));
    expect(errors).toEqual([]);
    expect(serializeNodes(nodes)).toBe('<g data-part="bell">\n  <path d="M0 0" fill="currentColor" fillRule="evenodd" />\n</g>');
  });

  it("keeps stroke attributes (the marks are strokes)", () => {
    const { nodes } = parseAnimatedSvg(wrap('<path d="M0 0" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round"/>'));
    expect(serializeNodes(nodes)).toBe('<path d="M0 0" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />');
  });

  it("requires the 24 grid", () => {
    expect(parseAnimatedSvg(wrap('<path d="M0 0"/>', "0 0 256 256")).errors[0]).toMatch(/viewBox must be "0 0 24 24"/);
  });

  it("rejects elements and attributes that could inject markup or script", () => {
    expect(parseAnimatedSvg(wrap('<script>alert(1)</script>')).errors[0]).toMatch(/<script> is not supported/);
    expect(parseAnimatedSvg(wrap('<path d="M0 0" onclick="x()"/>')).errors[0]).toMatch(/onclick is not allowed/);
    expect(parseAnimatedSvg(wrap('<path d="M0 0" style="fill:red"/>')).errors[0]).toMatch(/style is not allowed/);
  });

  it("errors when there is nothing to draw or no svg", () => {
    expect(parseAnimatedSvg(wrap("")).errors).toEqual(["no drawable shapes found"]);
    expect(parseAnimatedSvg("<g/>").errors).toEqual(["no <svg> element found"]);
  });
});

describe("minifyCss", () => {
  it("strips comments and layout whitespace but keeps calc() spacing", () => {
    const css = "/* note */\nsvg [data-part=\"a\"] {\n  translate: calc(var(--dir) * 1px) 0;\n}\n";
    expect(minifyCss(css)).toBe('svg [data-part="a"]{translate: calc(var(--dir) * 1px) 0;}');
  });
});

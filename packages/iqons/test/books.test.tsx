import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { BooksAnimation } from "../src/animated.js";

type Props = Parameters<typeof BooksAnimation>[0];
const svg = (props: Props = {}) => render(<BooksAnimation {...props} />).container.querySelector("svg")!;
const css = () => svg().querySelector("style")!.textContent!;
const keyframes = (name: string) => css().match(new RegExp(`@keyframes ${name}\{(.*?)\}\}`))?.[1] ?? "";
const fall = () => [...keyframes("iqon-books-fall").matchAll(/([\d.]+)%\{rotate: ([\d.]+)deg;/g)].map((m) => ({ at: Number(m[1]), angle: Number(m[2]) }));

// The real Books icon files, as exported from Figma: the animation must be built from exactly these paths.
const booksFile = (weight: string) => {
  const text = readFileSync(resolve(__dirname, `../../../icons/Education/books-${weight}.svg`), "utf8");
  return [...text.matchAll(/<path d="([^"]+)"/g)].map((m) => m[1]);
};
const d = (el: Element) => el.getAttribute("d");
const paths = (weight: Props["weight"]) => [...svg({ weight }).querySelectorAll("path")].map(d);
const bookPaths = (weight: Props["weight"]) => [...svg({ weight }).querySelectorAll('[data-part="book"] path')].map(d);

describe("books animation", () => {
  it("uses the exact paths from the Books icon file, in every weight, with only the right book in the animated group", () => {
    const [leftO, rightO] = booksFile("outline");
    expect(paths("regular")).toEqual([leftO, rightO]);
    expect(bookPaths("regular")).toEqual([rightO]);
    const [leftF, rightF] = booksFile("fill");
    expect(paths("fill")).toEqual([leftF, rightF]);
    expect(bookPaths("fill")).toEqual([rightF]);
    const [tintLeft, tintRight, outLeft, outRight] = booksFile("duotone");
    expect(paths("duotone")).toEqual([tintLeft, outLeft, tintRight, outRight]);
    expect(bookPaths("duotone")).toEqual([tintRight, outRight]);
    expect(svg().getAttribute("viewBox")).toBe("0 0 24 24");
  });

  it("plays only while playing", () => {
    expect(svg().getAttribute("data-playing")).toBe("false");
    expect(svg({ playing: true }).getAttribute("data-playing")).toBe("true");
  });

  it("starts upright (the resting pose tilted back 15 degrees), holds, then falls onto the left book and ends exactly at rest", () => {
    const k = fall();
    expect(k[0]).toEqual({ at: 0, angle: 15 });
    expect(k[1].angle).toBe(15);                          // holds upright before falling
    expect(k[k.length - 1]).toEqual({ at: 100, angle: 0 });
    expect(k.every((p) => p.angle >= 0 && p.angle <= 15)).toBe(true); // never tips past the resting pose, so it never overlaps the left book
  });

  it("falls slowly at first and speeds up all the way to contact", () => {
    const k = fall();
    const contact = k.findIndex((p) => p.angle === 0);
    expect(contact).toBeGreaterThan(1);
    const sheet = keyframes("iqon-books-fall");
    const ease = sheet.match(new RegExp(`${k[1].at}%\\{[^}]*animation-timing-function: cubic-bezier\\(([^)]+)\\)`))![1].split(",").map(Number);
    expect(ease[0]).toBeGreaterThan(0.3);                 // an ease-in: slow to start...
    expect(ease[3]).toBeLessThan(0.6);                    // ...and still accelerating as it arrives
    expect(k[contact].at - k[1].at).toBeGreaterThan(30);  // a fall you can see, not a snap
  });

  it("bounces back up a little on contact, then a smaller bounce, and settles at rest", () => {
    const k = fall();
    const contact = k.findIndex((p) => p.angle === 0);
    const after = k.slice(contact + 1);
    const bounces = after.filter((p) => p.angle > 0);
    expect(bounces).toHaveLength(2);
    expect(bounces[0].angle).toBeGreaterThan(bounces[1].angle);
    expect(bounces[0].angle).toBeLessThan(6);
  });

  it("plays once, only while playing: one 0.95s animation, none repeats", () => {
    const sheet = css();
    expect(sheet.match(/\[data-playing="true"\][^{]*\{animation:/g)).toHaveLength(1);
    expect(sheet.match(/ 950ms linear/g)).toHaveLength(1);
    expect(sheet).not.toContain("infinite");
    const ungated = sheet.replace(/\[data-playing="true"\][^{]*\{animation:/g, "").replace(/@media.*$/, "");
    expect(ungated).not.toContain("animation:");
  });

  it("pivots the right book about the point that carries its resting pose onto the upright one", () => {
    expect(css()).toMatch(/\[data-part="book"\]\{transform-box: view-box;transform-origin: 15.65px 19.8px;\}/);
  });

  it("respects reduced motion", () => {
    expect(css()).toMatch(/@media \(prefers-reduced-motion: reduce\)\{[^}]*\[data-part\]\{animation: none !important;/);
  });
});

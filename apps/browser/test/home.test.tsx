import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { Landing } from "../components/Landing";
import { Browser } from "../components/Browser";
import { AnimationCompare } from "../components/AnimationCompare";
import { ANIMATED_BUTTON_COUNT } from "../components/ButtonsBrowser";

const setReducedMotion = (matches: boolean) => {
  window.matchMedia = ((q: string) => ({ matches, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
};

beforeEach(() => setReducedMotion(false));
afterEach(cleanup);

describe("the home page", () => {
  it("has three tiles, Flat icons, Animated icons and Animated buttons, each linking to its own page", () => {
    render(<Landing manifest={[]} animated={[]} />);
    const tiles = [...document.querySelectorAll("main a")];
    expect(tiles.map((a) => a.getAttribute("href"))).toEqual(["/icons", "/animated", "/buttons"]);
    expect(tiles.map((a) => a.querySelector("div.font-semibold")?.textContent?.trim())).toEqual(["Flat icons", "Animated icons", "Animated buttons"]);
  });

  it("gives the buttons tile the same parts as the others: a badge, a preview, a title, a description and three stats", () => {
    render(<Landing manifest={[]} animated={[]} />);
    const tile = document.querySelector('main a[href="/buttons"]')!;
    expect(tile.textContent).toContain(`${ANIMATED_BUTTON_COUNT} buttons`);
    expect(tile.textContent).toContain("Animated buttons");
    expect(tile.querySelectorAll(".tabular-nums")).toHaveLength(3);
    expect(tile.textContent).toContain("No runtime cost");
  });

  it("previews all three buttons in the tile, as look-alikes (a button inside a link is not valid HTML)", () => {
    render(<Landing manifest={[]} animated={[]} />);
    const tile = document.querySelector('main a[href="/buttons"]')!;
    for (const kind of ["send", "download", "approve"]) expect(tile.querySelectorAll(`[data-iqon-${kind}-button]`)).toHaveLength(1);
    expect(tile.querySelectorAll("button")).toHaveLength(0);
    expect([...tile.querySelectorAll("[data-iqon-send-button], [data-iqon-download-button], [data-iqon-approve-button]")].every((b) => b.tagName === "SPAN")).toBe(true);
  });

  it("is wide enough for the three tiles to sit side by side", () => {
    render(<Landing manifest={[]} animated={[]} />);
    const wrapper = document.querySelector("main > div") as HTMLElement;
    const width = Number(wrapper.style.maxWidth.replace("px", ""));
    // each tile needs at least 360px, with 16px between them
    expect(width).toBeGreaterThanOrEqual(3 * 360 + 2 * 16);
  });

  it("leaves the previews still when reduced motion is on", () => {
    setReducedMotion(true);
    render(<Landing manifest={[]} animated={[]} />);
    const tile = document.querySelector('main a[href="/buttons"]')!;
    expect([...tile.querySelectorAll("[data-status]")].map((b) => b.getAttribute("data-status"))).toEqual(["idle", "idle", "idle"]);
  });
});

describe("the IQONS logo in the header", () => {
  const logo = () => screen.getByRole("link", { name: "IQons home" });

  it("takes you back to the home page from the icons, animated icons and animated buttons tabs", () => {
    for (const initialTab of ["icons", "animated", "buttons"] as const) {
      render(<Browser icons={[]} required={[]} initialTab={initialTab} />);
      expect(logo().getAttribute("href")).toBe("/");
      cleanup();
    }
  });

  it("takes you back to the home page from the compare page too", () => {
    render(<AnimationCompare icons={[]} />);
    expect(logo().getAttribute("href")).toBe("/");
  });
});

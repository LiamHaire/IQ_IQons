import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { AnimationCompare } from "../components/AnimationCompare";
import { iconLabel } from "../components/AnimatedGlyph";
import { animatedIcons } from "../lib/icons";
import type { AnimatedIcon } from "../lib/types";

// Use whichever animations the package currently exports, so renaming or stashing an animation never breaks these tests.
const toId = (componentName: string) => componentName.replace(/Animation$/, "").replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
const ids = Object.keys(animatedIcons).map(toId);
if (ids.length < 2) throw new Error(`compare tests need at least two animated icons, found ${ids.length}`);
const [a, b] = ids;

const icon = (id: string, description: string): AnimatedIcon => ({ id, base: "Communications/paper-plane", category: "Communications", description, keywords: [], aliases: [] });
const icons = [icon(a, "First"), icon(b, "Second")];

const setReducedMotion = (matches: boolean) => {
  window.matchMedia = ((q: string) => ({ matches, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
};

beforeEach(() => setReducedMotion(false));
afterEach(cleanup);

const glyph = (id: string) => screen.getByTestId(`compare-panel-${id}`).querySelector("svg[data-iqon-animated]")!;
const playButton = () => screen.getByRole("button", { name: "Play all" }) as HTMLButtonElement;
const oneButton = (id: string) => within(screen.getByTestId(`compare-panel-${id}`)).getByRole("button") as HTMLButtonElement;

describe("AnimationCompare", () => {
  it("shows every animation side by side at a large size, with its name and description, none playing", () => {
    render(<AnimationCompare icons={icons} />);
    for (const i of icons) {
      expect(glyph(i.id).getAttribute("width")).toBe("288");
      expect(glyph(i.id).getAttribute("data-playing")).toBe("false");
    }
    expect(screen.getByText(iconLabel(b))).toBeTruthy();
    expect(screen.getByText("Second")).toBeTruthy();
    expect(playButton().disabled).toBe(false);
  });

  it("plays them all at the same time with one button", () => {
    render(<AnimationCompare icons={icons} />);
    fireEvent.click(playButton());
    for (const i of icons) expect(glyph(i.id).getAttribute("data-playing")).toBe("true");
    expect(playButton().disabled).toBe(true);
  });

  it("lets each animation finish on its own: finishing one does not cut the other short", () => {
    render(<AnimationCompare icons={icons} />);
    fireEvent.click(playButton());
    fireEvent.animationEnd(glyph(a));
    expect(glyph(a).getAttribute("data-playing")).toBe("false");
    expect(glyph(b).getAttribute("data-playing")).toBe("true");
    expect(playButton().disabled).toBe(true);
  });

  it("re-enables Play all only once the last one has finished, so a replay starts them together", () => {
    render(<AnimationCompare icons={icons} />);
    fireEvent.click(playButton());
    fireEvent.animationEnd(glyph(a));
    expect(playButton().disabled).toBe(true);
    fireEvent.animationEnd(glyph(b));
    expect(playButton().disabled).toBe(false);
    fireEvent.click(playButton());
    for (const i of icons) expect(glyph(i.id).getAttribute("data-playing")).toBe("true");
  });

  it("switches every preview to the chosen weight", () => {
    render(<AnimationCompare icons={icons} />);
    // Some animations (the dot loaders) are deliberately one drawing at every weight, so only those with their own fill change.
    const hasOwnFill = (id: string) => {
      const C = animatedIcons[Object.keys(animatedIcons).find((k) => toId(k) === id)!];
      return renderToStaticMarkup(createElement(C, { weight: "fill" })) !== renderToStaticMarkup(createElement(C));
    };
    const before = Object.fromEntries(icons.map((i) => [i.id, glyph(i.id).innerHTML]));
    fireEvent.click(screen.getByRole("button", { name: "Fill" }));
    for (const i of icons) {
      if (hasOwnFill(i.id)) expect(glyph(i.id).innerHTML).not.toBe(before[i.id]);
      else expect(glyph(i.id).innerHTML).toBe(before[i.id]);
    }
    expect(icons.some((i) => hasOwnFill(i.id))).toBe(true);
  });

  it("does not play when the system prefers reduced motion, and says why", () => {
    setReducedMotion(true);
    render(<AnimationCompare icons={icons} />);
    expect(playButton().disabled).toBe(true);
    for (const i of icons) expect(oneButton(i.id).disabled).toBe(true);
    expect(within(document.body).getByText(/Reduced motion is on/)).toBeTruthy();
  });

  it("puts Play all above the previews and a Play button directly below each frame", () => {
    render(<AnimationCompare icons={icons} />);
    const follows = (x: Node, y: Node) => !!(x.compareDocumentPosition(y) & Node.DOCUMENT_POSITION_FOLLOWING);
    for (const i of icons) {
      expect(follows(playButton(), screen.getByTestId(`compare-panel-${i.id}`))).toBe(true);
      expect(follows(glyph(i.id), oneButton(i.id))).toBe(true);
      expect(screen.getByTestId(`compare-panel-${i.id}`).contains(oneButton(i.id))).toBe(true);
      expect(follows(oneButton(i.id), screen.getByText(i.description))).toBe(true);
    }
  });

  it("plays just one animation from its own Play button, leaving the other alone", () => {
    render(<AnimationCompare icons={icons} />);
    fireEvent.click(oneButton(b));
    expect(glyph(b).getAttribute("data-playing")).toBe("true");
    expect(glyph(a).getAttribute("data-playing")).toBe("false");
    expect(oneButton(b).disabled).toBe(true);
    expect(oneButton(a).disabled).toBe(false);
  });

  it("lets the other be played while one is running, and re-enables a Play button when its own animation ends", () => {
    render(<AnimationCompare icons={icons} />);
    fireEvent.click(oneButton(b));
    fireEvent.click(oneButton(a));
    expect(glyph(a).getAttribute("data-playing")).toBe("true");
    expect(glyph(b).getAttribute("data-playing")).toBe("true");
    fireEvent.animationEnd(glyph(a));
    expect(oneButton(a).disabled).toBe(false);
    expect(oneButton(b).disabled).toBe(true);
  });

  it("keeps Play all off while anything is running so its replay always starts them together", () => {
    render(<AnimationCompare icons={icons} />);
    fireEvent.click(oneButton(b));
    expect(playButton().disabled).toBe(true);
    fireEvent.animationEnd(glyph(b));
    expect(playButton().disabled).toBe(false);
  });

  it("disables every individual Play button while Play all is running", () => {
    render(<AnimationCompare icons={icons} />);
    fireEvent.click(playButton());
    for (const i of icons) expect(oneButton(i.id).disabled).toBe(true);
    for (const i of icons) fireEvent.animationEnd(glyph(i.id));
    for (const i of icons) expect(oneButton(i.id).disabled).toBe(false);
  });
});

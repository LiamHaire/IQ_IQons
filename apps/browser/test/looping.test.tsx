import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { AnimatedBrowser } from "../components/AnimatedBrowser";
import { AnimationCompare } from "../components/AnimationCompare";
import { animatedIcons } from "../lib/icons";
import type { AnimatedIcon } from "../lib/types";

// A looping animation (a loader) runs for as long as it is playing and never ends on its own.
const dots: AnimatedIcon = { id: "twinkling-dots", base: "", category: "Loading", description: "Looping loader", keywords: ["loading"], aliases: ["spinner"], loop: true };
const props = { icons: [dots], weight: "regular" as const, onWeightChange: () => {}, sizeSteps: [24, 32], sizeIndex: 1, onSizeIndexChange: () => {}, dark: false, onToggleTheme: vi.fn() };

const setReducedMotion = (matches: boolean) => {
  window.matchMedia = ((q: string) => ({ matches, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
};
beforeEach(() => setReducedMotion(false));
afterEach(cleanup);

const glyph = (root: HTMLElement) => root.querySelector("svg[data-iqon-animated]")!;

describe("a looping animation in the animated icons browser", () => {
  it("plays while the pointer is on the card, is not stopped by animationend (its fade-in emits one), and stops when the pointer leaves", () => {
    render(<AnimatedBrowser {...props} />);
    const card = screen.getByTestId("animated-card-twinkling-dots");
    fireEvent.mouseEnter(card);
    expect(glyph(card).getAttribute("data-playing")).toBe("true");
    fireEvent.animationEnd(glyph(card));
    expect(glyph(card).getAttribute("data-playing")).toBe("true");
    fireEvent.mouseLeave(card);
    expect(glyph(card).getAttribute("data-playing")).toBe("false");
  });

  it("does not loop for reduced-motion users", () => {
    setReducedMotion(true);
    render(<AnimatedBrowser {...props} />);
    const card = screen.getByTestId("animated-card-twinkling-dots");
    fireEvent.mouseEnter(card);
    expect(glyph(card).getAttribute("data-playing")).toBe("false");
  });
});

describe("a looping animation in the detail dialog", () => {
  const open = () => {
    render(<AnimatedBrowser {...props} />);
    fireEvent.click(screen.getByTestId("animated-card-twinkling-dots"));
    return screen.getByRole("dialog");
  };

  it("loops on open, and its button toggles Stop and Play", () => {
    const dialog = open();
    const preview = glyph(screen.getByTestId("animated-detail-preview"));
    expect(preview.getAttribute("data-playing")).toBe("true");
    fireEvent.animationEnd(preview);
    expect(preview.getAttribute("data-playing")).toBe("true");
    const stop = within(dialog).getByRole("button", { name: "Stop" }) as HTMLButtonElement;
    expect(stop.disabled).toBe(false);
    fireEvent.click(stop);
    expect(preview.getAttribute("data-playing")).toBe("false");
    fireEvent.click(within(dialog).getByRole("button", { name: "Play" }));
    expect(preview.getAttribute("data-playing")).toBe("true");
  });

  it("explains loops, not one-shot playback: no onAnimationEnd, no hover tab, a loading-flag example", () => {
    const dialog = open();
    expect(within(dialog).queryByRole("tab", { name: "On hover" })).toBeNull();
    const code = within(dialog).getByRole("tabpanel").textContent!;
    expect(code).toContain("import { TwinklingDotsAnimation }");
    expect(code).toContain("playing={isLoading}");
    expect(code).not.toContain("onAnimationEnd");
    expect(dialog.textContent).toContain("It loops for as long as");
    expect(dialog.textContent).not.toContain("It plays once each time");
  });

  it("disables its button for reduced-motion users", () => {
    setReducedMotion(true);
    const dialog = open();
    expect((within(dialog).getByRole("button", { name: "Play" }) as HTMLButtonElement).disabled).toBe(true);
  });
});

describe("a looping animation on the compare page", () => {
  const other: AnimatedIcon = { id: "paper-plane-sent", base: "", category: "Communications", description: "One shot", keywords: [], aliases: [] };
  // Needs a real component for each id; skip the loop-specific checks if the package ever stops exporting these.
  const known = ["TwinklingDotsAnimation", "PaperPlaneSentAnimation"].every((n) => n in animatedIcons);
  const panel = (id: string) => screen.getByTestId(`compare-panel-${id}`);
  const button = (id: string) => within(panel(id)).getByRole("button") as HTMLButtonElement;

  it.runIf(known)("toggles Play and Stop for the loop, while the one-shot animation still ends by itself", () => {
    render(<AnimationCompare icons={[dots, other]} />);
    fireEvent.click(button("twinkling-dots"));
    expect(glyph(panel("twinkling-dots")).getAttribute("data-playing")).toBe("true");
    expect(button("twinkling-dots").getAttribute("aria-label")).toBe("Stop Twinkling Dots");
    expect(button("twinkling-dots").disabled).toBe(false);
    fireEvent.animationEnd(glyph(panel("twinkling-dots")));
    expect(glyph(panel("twinkling-dots")).getAttribute("data-playing")).toBe("true");
    fireEvent.click(button("twinkling-dots"));
    expect(glyph(panel("twinkling-dots")).getAttribute("data-playing")).toBe("false");
    expect(button("twinkling-dots").getAttribute("aria-label")).toBe("Play Twinkling Dots");

    fireEvent.click(button("paper-plane-sent"));
    expect(button("paper-plane-sent").disabled).toBe(true);
    fireEvent.animationEnd(glyph(panel("paper-plane-sent")));
    expect(button("paper-plane-sent").disabled).toBe(false);
  });

  it.runIf(known)("Play all starts the loop too, and stays off until the loop is stopped", () => {
    render(<AnimationCompare icons={[dots, other]} />);
    const all = screen.getByRole("button", { name: "Play all" }) as HTMLButtonElement;
    fireEvent.click(all);
    expect(glyph(panel("twinkling-dots")).getAttribute("data-playing")).toBe("true");
    fireEvent.animationEnd(glyph(panel("paper-plane-sent")));
    expect(all.disabled).toBe(true);
    fireEvent.click(button("twinkling-dots"));
    expect(all.disabled).toBe(false);
  });
});

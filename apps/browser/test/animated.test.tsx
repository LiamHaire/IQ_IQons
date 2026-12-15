import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { AnimatedBrowser } from "../components/AnimatedBrowser";
import type { AnimatedIcon } from "../lib/types";

const bell: AnimatedIcon = { id: "bell-ringing", base: "Communications/bell", category: "Alerts", description: "Animated notification bell ringing", keywords: ["ring", "alert"], aliases: ["alert-bell", "notification-bell"] };

const onToggleTheme = vi.fn();
const props = { icons: [bell], weight: "regular" as const, onWeightChange: () => {}, sizeSteps: [24, 32], sizeIndex: 1, onSizeIndexChange: () => {}, dark: false, onToggleTheme };

const setReducedMotion = (matches: boolean) => {
  window.matchMedia = ((q: string) => ({ matches, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
};

beforeEach(() => setReducedMotion(false));
afterEach(() => {
  cleanup();
  onToggleTheme.mockReset();
});

const glyph = (root: HTMLElement) => root.querySelector("svg[data-iqon-animated]")!;
const openDialog = () => {
  render(<AnimatedBrowser {...props} />);
  fireEvent.click(screen.getByTestId("animated-card-bell-ringing"));
  return screen.getByRole("dialog");
};

describe("AnimatedBrowser", () => {
  it("lists animated icons directly, without category tiles", () => {
    render(<AnimatedBrowser {...props} />);
    expect(screen.getByTestId("animated-card-bell-ringing")).toBeTruthy();
    expect(screen.queryByText("Alerts")).toBeNull();
  });

  it("filters icons by search and shows a no-match message", () => {
    render(<AnimatedBrowser {...props} />);
    const input = screen.getByPlaceholderText(/Search by name/);
    fireEvent.change(input, { target: { value: "notification" } });
    expect(screen.getByTestId("animated-card-bell-ringing")).toBeTruthy();
    fireEvent.change(input, { target: { value: "zzzz" } });
    expect(screen.queryByTestId("animated-card-bell-ringing")).toBeNull();
    expect(screen.getByText(/No icons match/)).toBeTruthy();
  });

  it("plays on hover, lets the animation finish after the pointer leaves, then stops", () => {
    render(<AnimatedBrowser {...props} />);
    const card = screen.getByTestId("animated-card-bell-ringing");
    const anim = glyph(card);
    expect(anim.getAttribute("data-playing")).toBe("false");
    fireEvent.mouseEnter(card);
    expect(anim.getAttribute("data-playing")).toBe("true");
    fireEvent.mouseLeave(card);
    expect(anim.getAttribute("data-playing")).toBe("true");
    fireEvent.animationEnd(anim);
    expect(anim.getAttribute("data-playing")).toBe("false");
  });

  it("does not play on hover when the system prefers reduced motion", () => {
    setReducedMotion(true);
    render(<AnimatedBrowser {...props} />);
    const card = screen.getByTestId("animated-card-bell-ringing");
    fireEvent.mouseEnter(card);
    expect(glyph(card).getAttribute("data-playing")).toBe("false");
  });
});

describe("animated icon dialog", () => {
  it("is closed until a card is clicked", () => {
    render(<AnimatedBrowser {...props} />);
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByTestId("animated-card-bell-ringing"));
    expect(screen.getByRole("dialog").getAttribute("aria-label")).toBe("Bell Ringing");
  });

  it("shows the name, aliases, tags and a larger preview, with no category/description subtitle under the name", () => {
    const dialog = openDialog();
    expect(within(dialog).getByRole("heading", { name: "Bell Ringing" })).toBeTruthy();
    expect(within(dialog).queryByText(/Alerts · bell-ringing/)).toBeNull();
    expect(dialog.textContent).not.toContain("Animated notification bell ringing");
    const section = (label: string) => within(dialog).getByText(label).nextElementSibling as HTMLElement;
    expect(section("Aliases").textContent).toBe("alert-bellnotification-bell");
    expect(section("Tags").textContent).toBe("ringalert");
    expect(glyph(screen.getByTestId("animated-detail-preview")).getAttribute("width")).toBe("128");
    expect(glyph(screen.getByTestId("animated-card-bell-ringing")).getAttribute("width")).toBe("32");
  });

  it("explains animation use: import, play on an event, and play on hover, with the app in control", () => {
    const dialog = openDialog();
    const text = dialog.textContent!;
    expect(text).toContain('import { BellRingingAnimation } from "@iq/iqons/animated";');
    expect(text).toContain("onAnimationEnd={() => setPlaying(false)}");
    expect(text).not.toContain("onMouseEnter");
    fireEvent.click(within(dialog).getByRole("tab", { name: "On hover" }));
    expect(dialog.textContent).toContain("onMouseEnter={() => setPlaying(true)}");
    expect(text).toContain("Nothing plays by default");
    expect(within(dialog).queryByText(/Respects/)).toBeNull();
  });

  it("puts the chosen weight into the usage snippets and the preview", () => {
    const dialog = openDialog();
    const preview = glyph(screen.getByTestId("animated-detail-preview"));
    const regular = preview.innerHTML;
    expect(dialog.textContent).toContain("<BellRingingAnimation\n");
    fireEvent.click(within(dialog).getByRole("button", { name: "Fill" }));
    expect(dialog.textContent).toContain('<BellRingingAnimation weight="fill"');
    expect(glyph(screen.getByTestId("animated-detail-preview")).innerHTML).not.toBe(regular);
  });

  it("plays once on open, then Play replays it after the animation has finished", () => {
    const dialog = openDialog();
    const preview = glyph(screen.getByTestId("animated-detail-preview"));
    const play = within(dialog).getByRole("button", { name: "Play" }) as HTMLButtonElement;
    expect(preview.getAttribute("data-playing")).toBe("true");
    expect(play.disabled).toBe(true);
    fireEvent.animationEnd(preview);
    expect(preview.getAttribute("data-playing")).toBe("false");
    expect(play.disabled).toBe(false);
    fireEvent.click(play);
    expect(preview.getAttribute("data-playing")).toBe("true");
  });

  it("stays still when reduced motion is on, and says why", () => {
    setReducedMotion(true);
    const dialog = openDialog();
    expect(glyph(screen.getByTestId("animated-detail-preview")).getAttribute("data-playing")).toBe("false");
    expect((within(dialog).getByRole("button", { name: "Play" }) as HTMLButtonElement).disabled).toBe(true);
    expect(within(dialog).getByText(/Reduced motion is on/)).toBeTruthy();
  });

  it("closes on Escape, on the backdrop and not when the dialog body is clicked", () => {
    const dialog = openDialog();
    fireEvent.click(dialog);
    expect(screen.queryByRole("dialog")).not.toBeNull();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByTestId("animated-card-bell-ringing"));
    fireEvent.click(screen.getByRole("dialog").parentElement!);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("hands the theme toggle back to the page", () => {
    const dialog = openDialog();
    fireEvent.click(within(dialog).getByRole("button", { name: "Dark mode" }));
    expect(onToggleTheme).toHaveBeenCalledTimes(1);
  });
});

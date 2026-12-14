import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { AnimatedBrowser } from "../components/AnimatedBrowser";
import type { AnimatedIcon } from "../lib/types";

const svg = '<svg width="24" height="24" viewBox="0 0 24 24"><g data-part="body"></g><g data-part="clapper"></g></svg>';
const bell: AnimatedIcon = { id: "bell", base: "Communications/bell", category: "Alerts", description: "Animated notification bell", keywords: [], aliases: [], svgs: { regular: svg, fill: svg, duotone: svg } };

const props = { icons: [bell], weight: "regular" as const, onWeightChange: () => {}, sizeSteps: [24, 32], sizeIndex: 1, onSizeIndexChange: () => {} };

afterEach(cleanup);

describe("AnimatedBrowser", () => {
  it("lists animated icons directly, without category tiles", () => {
    render(<AnimatedBrowser {...props} />);
    expect(screen.getByTestId("animated-card-bell")).toBeTruthy();
    expect(screen.queryByText("Alerts")).toBeNull();
  });

  it("filters icons by search and shows a no-match message", () => {
    render(<AnimatedBrowser {...props} />);
    const input = screen.getByPlaceholderText(/Search by name/);
    fireEvent.change(input, { target: { value: "notification" } });
    expect(screen.getByTestId("animated-card-bell")).toBeTruthy();
    fireEvent.change(input, { target: { value: "zzzz" } });
    expect(screen.queryByTestId("animated-card-bell")).toBeNull();
    expect(screen.getByText(/No icons match/)).toBeTruthy();
  });

  it("plays on hover, lets the animation finish after the pointer leaves, then stops", () => {
    window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
    render(<AnimatedBrowser {...props} />);
    const card = screen.getByTestId("animated-card-bell");
    const anim = card.querySelector(".iq-anim")!;
    expect(anim.getAttribute("data-playing")).toBe("false");
    fireEvent.mouseEnter(card);
    expect(anim.getAttribute("data-playing")).toBe("true");
    fireEvent.mouseLeave(card);
    expect(anim.getAttribute("data-playing")).toBe("true");
    fireEvent.animationEnd(anim);
    expect(anim.getAttribute("data-playing")).toBe("false");
  });
});

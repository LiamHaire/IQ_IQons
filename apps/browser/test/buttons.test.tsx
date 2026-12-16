import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { ButtonsPanel, SENDING_MS, SENT_MS } from "../components/ButtonsBrowser";
import { Browser } from "../components/Browser";

const setReducedMotion = (matches: boolean) => {
  window.matchMedia = ((q: string) => ({ matches, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
};

beforeEach(() => {
  setReducedMotion(false);
  vi.useFakeTimers();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const demo = (variant: string) => screen.getByTestId(`send-demo-${variant}`);
const button = (variant: string) => demo(variant).querySelector("[data-iqon-send-button]") as HTMLButtonElement;

describe("ButtonsPanel", () => {
  it("shows the send button in the default and outline variants, both at rest", () => {
    render(<ButtonsPanel />);
    for (const v of ["default", "outline"]) {
      expect(button(v).getAttribute("data-status")).toBe("idle");
      expect(button(v).tagName).toBe("BUTTON");
    }
    expect(button("default").className).toContain("bg-foreground");
    expect(button("outline").className).toContain("border-border");
  });

  it("sends when the button is clicked: sending, then sent, then back to idle on its own", () => {
    render(<ButtonsPanel />);
    fireEvent.click(button("default"));
    act(() => void vi.advanceTimersByTime(10));
    expect(button("default").getAttribute("data-status")).toBe("sending");
    expect(button("outline").getAttribute("data-status")).toBe("idle");
    act(() => void vi.advanceTimersByTime(SENDING_MS));
    expect(button("default").getAttribute("data-status")).toBe("sent");
    act(() => void vi.advanceTimersByTime(SENT_MS));
    expect(button("default").getAttribute("data-status")).toBe("idle");
  });

  it("keeps the same DOM button through the whole send, so the animation is never restarted by a remount", () => {
    render(<ButtonsPanel />);
    const before = button("default");
    fireEvent.click(before);
    act(() => void vi.advanceTimersByTime(SENDING_MS + 10));
    expect(button("default")).toBe(before);
    act(() => void vi.advanceTimersByTime(SENT_MS));
    expect(button("default")).toBe(before);
  });

  it("lets you set the status by hand with the chips", () => {
    render(<ButtonsPanel />);
    fireEvent.click(within(demo("outline")).getByRole("button", { name: "Sent" }));
    act(() => void vi.advanceTimersByTime(600));
    expect(button("outline").getAttribute("data-status")).toBe("sent");
    fireEvent.click(within(demo("outline")).getByRole("button", { name: "Idle" }));
    expect(button("outline").getAttribute("data-status")).toBe("idle");
  });

  it("says when reduced motion is on", () => {
    setReducedMotion(true);
    render(<ButtonsPanel />);
    expect(screen.getByText(/Reduced motion is on/)).toBeTruthy();
  });
});

describe("the Animated buttons tab", () => {
  it("sits in the header with the other tabs, and shows the buttons when picked", () => {
    render(<Browser icons={[]} required={[]} />);
    expect(screen.queryByTestId("send-button-section")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Animated buttons (3)" }));
    expect(screen.getByTestId("send-button-section")).toBeTruthy();
    expect(button("default").getAttribute("data-status")).toBe("idle");
  });

  it("is the open tab on the /buttons route", () => {
    render(<Browser icons={[]} required={[]} initialTab="buttons" />);
    expect(screen.getByTestId("send-button-section")).toBeTruthy();
  });
});

describe("the sub-tabs under the Animated buttons title", () => {
  const tab = (name: string) => within(screen.getByRole("navigation", { name: "Animated buttons" })).getByRole("button", { name });
  const section = (kind: string) => screen.queryByTestId(`${kind}-button-section`);

  it("lists Send, Download and Approve, opens on Send, and shows one frame at a time", () => {
    render(<ButtonsPanel />);
    expect(["Send", "Download", "Approve"].map((n) => !!tab(n))).toEqual([true, true, true]);
    expect(section("send")).toBeTruthy();
    expect(section("download")).toBeNull();
    fireEvent.click(tab("Download"));
    expect(section("download")).toBeTruthy();
    expect(section("send")).toBeNull();
    fireEvent.click(tab("Approve"));
    expect(section("approve")).toBeTruthy();
    expect(section("download")).toBeNull();
  });

  it("gives every frame the same two demos, default and outline, at rest, with its own statuses as chips", () => {
    render(<ButtonsPanel />);
    for (const [name, kind, stages] of [["Send", "send", ["Idle", "Sending", "Sent"]], ["Download", "download", ["Idle", "Downloading", "Downloaded"]], ["Approve", "approve", ["Idle", "Approving", "Approved"]]] as const) {
      fireEvent.click(tab(name));
      for (const v of ["default", "outline"]) {
        const demo = screen.getByTestId(`${kind}-demo-${v}`);
        expect(demo.querySelector(`[data-iqon-${kind}-button]`)!.getAttribute("data-status")).toBe("idle");
        for (const st of stages) expect(within(demo).getByRole("button", { name: st })).toBeTruthy();
      }
    }
  });

  it("runs a whole download when its button is clicked, with a growing progress, and resets by itself", () => {
    render(<ButtonsPanel />);
    fireEvent.click(tab("Download"));
    const b = () => screen.getByTestId("download-demo-default").querySelector("[data-iqon-download-button]") as HTMLElement;
    fireEvent.click(b());
    act(() => void vi.advanceTimersByTime(1300));
    expect(b().getAttribute("data-status")).toBe("downloading");
    expect(b().getAttribute("data-progress")).toBe("true");
    const mid = Number(b().style.getPropertyValue("--iq-dl-progress"));
    expect(mid).toBeGreaterThan(0.3);
    expect(mid).toBeLessThan(0.8);
    act(() => void vi.advanceTimersByTime(1500));
    expect(b().getAttribute("data-status")).toBe("downloaded");
    act(() => void vi.advanceTimersByTime(2500));
    expect(b().getAttribute("data-status")).toBe("idle");
  });

  it("runs a whole approve when its button is clicked, and resets by itself", () => {
    render(<ButtonsPanel />);
    fireEvent.click(tab("Approve"));
    const b = () => screen.getByTestId("approve-demo-outline").querySelector("[data-iqon-approve-button]") as HTMLElement;
    fireEvent.click(b());
    act(() => void vi.advanceTimersByTime(100));
    expect(b().getAttribute("data-status")).toBe("approving");
    act(() => void vi.advanceTimersByTime(900));
    expect(b().getAttribute("data-status")).toBe("approved");
    act(() => void vi.advanceTimersByTime(2900));
    expect(b().getAttribute("data-status")).toBe("idle");
  });
});

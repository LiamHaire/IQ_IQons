import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render } from "@testing-library/react";
import { SendButton, SEND_FLIGHT_MS, SEND_RESET_MS } from "../src/buttons.js";
import { SEND_BUTTON_CSS } from "../src/buttons/send-button.styles.js";
import type { SendButtonStatus } from "../src/buttons.js";

const root = (c: HTMLElement) => c.querySelector("[data-iqon-send-button]") as HTMLElement;
const part = (c: HTMLElement, name: string) => c.querySelector(`[data-part="${name}"]`) as HTMLElement;
const chars = (c: HTMLElement) => [...c.querySelectorAll('[data-part="char"]')] as HTMLElement[];
const mount = (props: Partial<Parameters<typeof SendButton>[0]> = {}) => render(<SendButton {...props}>Send</SendButton>);

describe("send button", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("is a real button with the plane on the left of the label, one span per letter, and the check layer", () => {
    const { container } = mount();
    const b = root(container);
    expect(b.tagName).toBe("BUTTON");
    expect(b.getAttribute("type")).toBe("button");
    expect(b.getAttribute("data-status")).toBe("idle");
    const kids = [...b.children].map((c) => c.getAttribute("data-part") ?? c.tagName.toLowerCase());
    expect(kids.indexOf("plane")).toBeLessThan(kids.indexOf("label"));
    expect(chars(container).map((c) => c.textContent)).toEqual(["S", "e", "n", "d"]);
    expect(b.querySelector('[data-part="done"] svg[data-iqon-animated="check-circle"]')).not.toBeNull();
  });

  it("confirms with the check circle animated icon itself: at rest while idle and sending, playing once sent, and its old hand-drawn animation is gone", () => {
    const { container, rerender } = render(<SendButton status="idle">Send</SendButton>);
    const check = () => root(container).querySelector('[data-part="done"] svg[data-iqon-animated="check-circle"]')!;
    expect(check().getAttribute("data-playing")).toBe("false");
    rerender(<SendButton status="sending">Send</SendButton>);
    act(() => void vi.advanceTimersByTime(10));
    expect(check().getAttribute("data-playing")).toBe("false");
    rerender(<SendButton status="sent">Send</SendButton>);
    act(() => void vi.advanceTimersByTime(SEND_FLIGHT_MS + 10));
    expect(check().getAttribute("data-playing")).toBe("true");
    rerender(<SendButton status="idle">Send</SendButton>);
    expect(check().getAttribute("data-playing")).toBe("false");
    expect(SEND_BUTTON_CSS).not.toContain("done-tick");
    expect(SEND_BUTTON_CSS).not.toContain("done-circle");
  });

  it("draws the check bigger than the button icon, and keeps it out of a ShadCN button's size-4 rule", () => {
    const { container } = mount();
    const svg = part(container, "done").querySelector("svg")!;
    expect(svg.getAttribute("class")).toContain("size-");
    expect(SEND_BUTTON_CSS).toContain("width: var(--iq-send-done-size, 1.5rem)");
  });

  it("draws the plane at the same size as the check, and keeps it out of a ShadCN button's size-4 rule too", () => {
    const { container } = mount();
    expect(part(container, "plane").getAttribute("class")).toContain("size-");
    expect(SEND_BUTTON_CSS).toContain("width: var(--iq-send-icon-size, 1.5rem)");
    expect(SEND_BUTTON_CSS).toContain("width: var(--iq-send-done-size, 1.5rem)");
  });

  it("keeps the plane's squeeze groups inside the plane svg", () => {
    const { container } = mount();
    expect(part(container, "plane").querySelector('[data-part="stretch-x"] [data-part="stretch-y"] path')).not.toBeNull();
  });

  it("renders the design system's button when given one, and passes className, style and attributes through", () => {
    const Button = ({ children, ...p }: any) => <button data-ds="yes" {...p}>{children}</button>;
    const { container } = mount({ button: Button, className: "h-9 px-4", id: "send", "aria-label": undefined });
    const b = root(container);
    expect(b.getAttribute("data-ds")).toBe("yes");
    expect(b.className).toBe("h-9 px-4");
    expect(b.id).toBe("send");
    expect(b.hasAttribute("data-iqon-send-button")).toBe(true);
  });

  it("calls onClick while idle, and ignores clicks while sending or sent", () => {
    const onClick = vi.fn();
    const { container, rerender } = render(<SendButton onClick={onClick} status="idle">Send</SendButton>);
    fireEvent.click(root(container));
    expect(onClick).toHaveBeenCalledTimes(1);
    rerender(<SendButton onClick={onClick} status="sending">Send</SendButton>);
    act(() => void vi.advanceTimersByTime(10));
    fireEvent.click(root(container));
    rerender(<SendButton onClick={onClick} status="sent">Send</SendButton>);
    act(() => void vi.advanceTimersByTime(SEND_FLIGHT_MS + 10));
    fireEvent.click(root(container));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("marks itself busy and aria-disabled while sending, without using the disabled attribute (which would fade it)", () => {
    const { container, rerender } = render(<SendButton status="idle">Send</SendButton>);
    expect(root(container).hasAttribute("aria-disabled")).toBe(false);
    rerender(<SendButton status="sending">Send</SendButton>);
    act(() => void vi.advanceTimersByTime(0));
    const b = root(container);
    expect(b.getAttribute("data-status")).toBe("sending");
    expect(b.getAttribute("aria-busy")).toBe("true");
    expect(b.getAttribute("aria-disabled")).toBe("true");
    expect(b.hasAttribute("disabled")).toBe(false);
  });

  it("tells screen readers the state in words, and hides the per-letter label from them", () => {
    const { container, rerender } = render(<SendButton status="idle">Send</SendButton>);
    expect(part(container, "sr").textContent).toBe("Send");
    expect(part(container, "label").getAttribute("aria-hidden")).toBe("true");
    rerender(<SendButton status="sending">Send</SendButton>);
    expect(part(container, "sr").textContent).toBe("Sending");
    rerender(<SendButton status="sent">Send</SendButton>);
    act(() => void vi.advanceTimersByTime(SEND_FLIGHT_MS + 10));
    expect(part(container, "sr").textContent).toBe("Sent");
  });

  it("waits for the plane to be gone before showing sent, even if sent arrives straight away", () => {
    const { container, rerender } = render(<SendButton status="idle">Send</SendButton>);
    rerender(<SendButton status="sent">Send</SendButton>);
    expect(root(container).getAttribute("data-status")).toBe("sending");
    act(() => void vi.advanceTimersByTime(SEND_FLIGHT_MS - 20));
    expect(root(container).getAttribute("data-status")).toBe("sending");
    act(() => void vi.advanceTimersByTime(40));
    expect(root(container).getAttribute("data-status")).toBe("sent");
  });

  it("shows sent only for the time left of the flight when sending has already been going a while", () => {
    const { container, rerender } = render(<SendButton status="idle">Send</SendButton>);
    rerender(<SendButton status="sending">Send</SendButton>);
    act(() => void vi.advanceTimersByTime(SEND_FLIGHT_MS + 500));
    rerender(<SendButton status="sent">Send</SendButton>);
    act(() => void vi.advanceTimersByTime(1));
    expect(root(container).getAttribute("data-status")).toBe("sent");
  });

  it("brings the plane and label back when reset to idle, flagging the return for a moment", () => {
    const { container, rerender } = render(<SendButton status="sent">Send</SendButton>);
    expect(root(container).getAttribute("data-status")).toBe("sent");
    rerender(<SendButton status="idle">Send</SendButton>);
    expect(root(container).getAttribute("data-status")).toBe("idle");
    expect(root(container).getAttribute("data-reset")).toBe("true");
    act(() => void vi.advanceTimersByTime(SEND_RESET_MS + 10));
    expect(root(container).hasAttribute("data-reset")).toBe(false);
  });

  it("measures how far the plane must travel, where its nose is and where each letter sits, from the rendered layout", () => {
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
      const name = this.getAttribute("data-part");
      const text = this.textContent ?? "";
      if (this.hasAttribute("data-iqon-send-button")) return { left: 100, right: 220, top: 0, bottom: 36, width: 120, height: 36, x: 100, y: 0, toJSON() {} } as DOMRect;
      if (name === "plane") return { left: 116, right: 132, top: 10, bottom: 26, width: 16, height: 16, x: 116, y: 10, toJSON() {} } as DOMRect;
      if (name === "char") {
        const left = 140 + "Send".indexOf(text) * 9;
        return { left, right: left + 9, top: 8, bottom: 28, width: 9, height: 20, x: left, y: 8, toJSON() {} } as DOMRect;
      }
      return { left: 0, right: 0, top: 0, bottom: 0, width: 0, height: 0, x: 0, y: 0, toJSON() {} } as DOMRect;
    });
    const { container } = mount();
    const b = root(container);
    // 220 - 116 + 1.6 + 2, rounded up
    expect(b.style.getPropertyValue("--iq-send-travel")).toBe("108");
    expect(Number(b.style.getPropertyValue("--iq-send-nose"))).toBeCloseTo(14.88, 2);
    const xs = chars(container).map((c) => Number(c.style.getPropertyValue("--iq-x")));
    expect(xs).toEqual([28.5, 37.5, 46.5, 55.5]);
  });

  it("does not measure again while the plane is moving", () => {
    const spy = vi.spyOn(Element.prototype, "getBoundingClientRect");
    const { rerender } = render(<SendButton status="idle">Send</SendButton>);
    const before = spy.mock.calls.length;
    rerender(<SendButton status="sending">Send</SendButton>);
    act(() => void vi.advanceTimersByTime(SEND_FLIGHT_MS + 10));
    expect(spy.mock.calls.length).toBe(before);
  });
});

describe("send button styles", () => {
  it("only play from the status, scoped to the button, and never repeat", () => {
    expect(SEND_BUTTON_CSS).toContain('[data-iqon-send-button][data-status="sending"]');
    expect(SEND_BUTTON_CSS).not.toContain("infinite");
    const ungated = SEND_BUTTON_CSS.replace(/\[data-iqon-send-button\]\[data-(status|reset)=[^{]*\{[^}]*\}/g, "").replace(/@media.*$/, "");
    expect(ungated).not.toContain("animation:");
  });

  it("clip the plane to the button so it can leave its right edge, and drive the plane and the letters from one number", () => {
    expect(SEND_BUTTON_CSS).toMatch(/\[data-iqon-send-button\]\{position: relative;overflow: hidden;\}/);
    expect(SEND_BUTTON_CSS).toContain('@property --iq-t{syntax: "<number>";inherits: true;initial-value: 0;}');
    expect(SEND_BUTTON_CSS).toContain("translate: calc(var(--iq-t) * 1px) 0");
    expect(SEND_BUTTON_CSS).toContain("opacity: clamp(0, calc((var(--iq-x, 0) - var(--iq-t) - var(--iq-send-nose, 0)) / 10), 1)");
    expect(SEND_BUTTON_CSS).toMatch(/@keyframes iqon-send-fly\{from\{--iq-t: 0;\}to\{--iq-t: var\(--iq-send-travel, 0\);\}\}/);
  });

  it("squeezes the plane like the paper plane while it flies, and has it back to normal shape before it leaves the edge", () => {
    const frames = (n: string) => SEND_BUTTON_CSS.match(new RegExp(`@keyframes ${n}\\{(.*?)\\}\\}`))![1];
    expect(frames("iqon-send-stretch-x")).toContain("33.333%{scale: 1.2 1;");
    expect(frames("iqon-send-stretch-y")).toContain("33.333%{scale: 1 0.7;");
    for (const n of ["iqon-send-stretch-x", "iqon-send-stretch-y"]) {
      expect(frames(n)).toContain("92%{scale: 1 1;");
      expect(frames(n).endsWith("100%{scale: 1 1;")).toBe(true);
    }
  });

  it("have the flight, the squeeze and the plane exit last the same time as SEND_FLIGHT_MS", () => {
    expect(SEND_BUTTON_CSS.match(new RegExp(` ${SEND_FLIGHT_MS}ms `, "g"))!.length).toBeGreaterThanOrEqual(3);
    expect(SEND_BUTTON_CSS).toContain(`${SEND_RESET_MS}ms cubic-bezier(0.2, 0.7, 0.3, 1) both`);
  });

  it("respect reduced motion: no animation, and the plane and letters are simply gone while sending", () => {
    expect(SEND_BUTTON_CSS).toMatch(/@media \(prefers-reduced-motion: reduce\)\{\[data-iqon-send-button\], \[data-iqon-send-button\] \[data-part\]\{animation: none !important;\}/);
    expect(SEND_BUTTON_CSS).toMatch(/\[data-status="sending"\] \[data-part="plane"\], \[data-iqon-send-button\]\[data-status="sending"\] \[data-part="char"\]\{opacity: 0;\}/);
  });
});

export type { SendButtonStatus };

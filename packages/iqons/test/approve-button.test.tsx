import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render } from "@testing-library/react";
import { ApproveButton, APPROVE_WORKING_MS } from "../src/buttons.js";
import { APPROVE_BUTTON_CSS } from "../src/buttons/approve-button.styles.js";

const root = (c: HTMLElement) => c.querySelector("[data-iqon-approve-button]") as HTMLElement;
const part = (c: HTMLElement, name: string) => c.querySelector(`[data-part="${name}"]`) as HTMLElement;
const chars = (c: HTMLElement) => [...c.querySelectorAll('[data-part="char"]')] as HTMLElement[];
const frames = (n: string) => APPROVE_BUTTON_CSS.match(new RegExp(`@keyframes ${n}\\{(.*?)\\}\\}`))![1];

// A layout for jsdom: the button is `width` wide, the label sits at x 20 with 10px letters, and the check svg is 24px.
const layout = (width: number) =>
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const name = this.getAttribute("data-part");
    const text = this.textContent ?? "";
    const box = (left: number, w: number) => ({ left, right: left + w, top: 0, bottom: 20, width: w, height: 20, x: left, y: 0, toJSON() {} }) as DOMRect;
    if (this.hasAttribute("data-iqon-approve-button")) return box(0, width);
    if (name === "label") return box(20, 70);
    if (name === "char") return box(20 + [...(this.parentElement as Element).children].indexOf(this) * 10, 10);
    if (this.tagName.toLowerCase() === "svg" && this.closest('[data-part="done"]')) return box(0, 24);
    return box(0, 0);
  });

describe("approve button", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("is a real button with just a label (no icon), one span per letter, and the check layer", () => {
    const { container } = render(<ApproveButton>Approve</ApproveButton>);
    const b = root(container);
    expect(b.tagName).toBe("BUTTON");
    expect(b.getAttribute("data-status")).toBe("idle");
    expect(chars(container).map((c) => c.textContent).join("")).toBe("Approve");
    expect(b.querySelectorAll("svg")).toHaveLength(1);
    expect(root(container).querySelector('[data-part="done"] svg[data-iqon-animated="check-circle"]')).not.toBeNull();
  });

  it("passes the design system button's class and attributes through, and ignores clicks unless idle", () => {
    const onClick = vi.fn();
    const Button = ({ children, ...p }: any) => <button data-ds="yes" {...p}>{children}</button>;
    const { container, rerender } = render(<ApproveButton button={Button} className="h-9" onClick={onClick}>Approve</ApproveButton>);
    expect(root(container).getAttribute("data-ds")).toBe("yes");
    fireEvent.click(root(container));
    expect(onClick).toHaveBeenCalledTimes(1);
    rerender(<ApproveButton button={Button} className="h-9" onClick={onClick} status="approving">Approve</ApproveButton>);
    act(() => void vi.advanceTimersByTime(10));
    fireEvent.click(root(container));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(root(container).getAttribute("aria-busy")).toBe("true");
  });

  it("waits for the label to be wiped before showing approved, and says the state in words", () => {
    const { container, rerender } = render(<ApproveButton>Approve</ApproveButton>);
    rerender(<ApproveButton status="approved">Approve</ApproveButton>);
    expect(root(container).getAttribute("data-status")).toBe("approving");
    expect(part(container, "sr").textContent).toBe("Approving");
    act(() => void vi.advanceTimersByTime(APPROVE_WORKING_MS + 5));
    expect(root(container).getAttribute("data-status")).toBe("approved");
    expect(part(container, "sr").textContent).toBe("Approved");
  });

  it("measures the wipe from the start of the label, and where each letter is", () => {
    layout(90);
    const { container } = render(<ApproveButton>Approve</ApproveButton>);
    const s = root(container).style;
    expect(s.getPropertyValue("--iq-ap-travel")).toBe("80");
    expect(s.getPropertyValue("--iq-ap-nose")).toBe("0");
    expect(chars(container).map((c) => Number(c.style.getPropertyValue("--iq-x")))).toEqual([5, 15, 25, 35, 45, 55, 65]);
  });

  it("does not roll the check in any more: no roll wrapper, no roll keyframes, no roll measurements", () => {
    layout(90);
    const { container } = render(<ApproveButton>Approve</ApproveButton>);
    expect(part(container, "done-roll")).toBeNull();
    expect(APPROVE_BUTTON_CSS).not.toContain("iqon-ap-roll");
    expect(APPROVE_BUTTON_CSS).not.toContain("iqon-ap-pop");
    expect(root(container).style.getPropertyValue("--iq-ap-roll-x")).toBe("");
  });

  it("plays the check circle animated icon in the centre once approved, after the label has been wiped", () => {
    const { container, rerender } = render(<ApproveButton status="idle">Approve</ApproveButton>);
    const check = () => root(container).querySelector('[data-part="done"] svg[data-iqon-animated="check-circle"]')!;
    expect(check().getAttribute("data-playing")).toBe("false");
    rerender(<ApproveButton status="approved">Approve</ApproveButton>);
    act(() => void vi.advanceTimersByTime(APPROVE_WORKING_MS - 20));
    expect(check().getAttribute("data-playing")).toBe("false");
    act(() => void vi.advanceTimersByTime(40));
    expect(root(container).getAttribute("data-status")).toBe("approved");
    expect(check().getAttribute("data-playing")).toBe("true");
    rerender(<ApproveButton status="idle">Approve</ApproveButton>);
    expect(check().getAttribute("data-playing")).toBe("false");
  });

  it("wipes the label for the same time as APPROVE_WORKING_MS, and never repeats", () => {
    expect(APPROVE_BUTTON_CSS).toContain(`iqon-ap-wipe ${APPROVE_WORKING_MS}ms `);
    expect(APPROVE_BUTTON_CSS).not.toContain("infinite");
  });

  it("respects reduced motion: no animation, and the letters are simply gone while approving", () => {
    expect(APPROVE_BUTTON_CSS).toMatch(/@media \(prefers-reduced-motion: reduce\)\{\[data-iqon-approve-button\], \[data-iqon-approve-button\] \[data-part\]\{animation: none !important;/);
    expect(APPROVE_BUTTON_CSS).toMatch(/\[data-status="approving"\] \[data-part="char"\]\{opacity: 0;\}/);
  });
});

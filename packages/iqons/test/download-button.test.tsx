import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render } from "@testing-library/react";
import { DownloadButton, DOWNLOAD_WORKING_MS, DOWNLOAD_ARRIVE_MS } from "../src/buttons.js";
import { DOWNLOAD_BUTTON_CSS } from "../src/buttons/download-button.styles.js";

const root = (c: HTMLElement) => c.querySelector("[data-iqon-download-button]") as HTMLElement;
const part = (c: HTMLElement, name: string) => c.querySelector(`[data-part="${name}"]`) as HTMLElement;
const chars = (c: HTMLElement) => [...c.querySelectorAll('[data-part="char"]')] as HTMLElement[];
const frames = (n: string) => DOWNLOAD_BUTTON_CSS.match(new RegExp(`@keyframes ${n}\\{(.*?)\\}\\}`))![1];

describe("download button", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("is a real button with the arrow icon on the left of the label, the line under the arrow, and the check layer", () => {
    const { container } = render(<DownloadButton>Download</DownloadButton>);
    const b = root(container);
    expect(b.tagName).toBe("BUTTON");
    expect(b.getAttribute("type")).toBe("button");
    expect(b.getAttribute("data-status")).toBe("idle");
    const kids = [...b.children].map((c) => c.getAttribute("data-part") ?? c.tagName.toLowerCase());
    expect(kids.indexOf("dl-icon")).toBeLessThan(kids.indexOf("label"));
    expect(part(container, "dl-icon").getAttribute("data-iqon-animated")).toBe("download");
    expect(part(container, "dl-icon").querySelector('[data-part="line"]')).not.toBeNull();
    expect(part(container, "dl-icon").querySelector('[data-part="arrow"]')).not.toBeNull();
    expect(chars(container).map((c) => c.textContent).join("")).toBe("Download");
    expect(root(container).querySelector('[data-part="done"] svg[data-iqon-animated="check-circle"]')).not.toBeNull();
  });

  it("confirms with the check circle animated icon itself, playing only once downloaded", () => {
    const { container, rerender } = render(<DownloadButton status="idle">Download</DownloadButton>);
    const check = () => root(container).querySelector('[data-part="done"] svg[data-iqon-animated="check-circle"]')!;
    expect(check().getAttribute("data-playing")).toBe("false");
    rerender(<DownloadButton status="downloaded">Download</DownloadButton>);
    act(() => void vi.advanceTimersByTime(10));
    expect(check().getAttribute("data-playing")).toBe("false");
    act(() => void vi.advanceTimersByTime(DOWNLOAD_WORKING_MS));
    expect(check().getAttribute("data-playing")).toBe("true");
    expect(DOWNLOAD_BUTTON_CSS).not.toContain("done-tick");
    expect(DOWNLOAD_BUTTON_CSS).not.toContain("done-circle");
  });

  it("passes the design system button's class and attributes through, and ignores clicks unless idle", () => {
    const onClick = vi.fn();
    const Button = ({ children, ...p }: any) => <button data-ds="yes" {...p}>{children}</button>;
    const { container, rerender } = render(<DownloadButton button={Button} className="h-9" onClick={onClick}>Download</DownloadButton>);
    expect(root(container).getAttribute("data-ds")).toBe("yes");
    expect(root(container).className).toBe("h-9");
    fireEvent.click(root(container));
    expect(onClick).toHaveBeenCalledTimes(1);
    rerender(<DownloadButton button={Button} className="h-9" onClick={onClick} status="downloading">Download</DownloadButton>);
    act(() => void vi.advanceTimersByTime(10));
    fireEvent.click(root(container));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(root(container).getAttribute("aria-busy")).toBe("true");
    expect(root(container).hasAttribute("disabled")).toBe(false);
  });

  it("waits for the arrow to land before showing downloaded, even when it arrives straight away", () => {
    const { container, rerender } = render(<DownloadButton>Download</DownloadButton>);
    rerender(<DownloadButton status="downloaded">Download</DownloadButton>);
    expect(root(container).getAttribute("data-status")).toBe("downloading");
    act(() => void vi.advanceTimersByTime(DOWNLOAD_WORKING_MS - 20));
    expect(root(container).getAttribute("data-status")).toBe("downloading");
    act(() => void vi.advanceTimersByTime(40));
    expect(root(container).getAttribute("data-status")).toBe("downloaded");
    expect(part(container, "sr").textContent).toBe("Downloaded");
  });

  it("fills with the progress only when a progress is given, clamped to 0..1", () => {
    const { container, rerender } = render(<DownloadButton status="downloading">Download</DownloadButton>);
    act(() => void vi.advanceTimersByTime(10));
    expect(root(container).hasAttribute("data-progress")).toBe(false);
    rerender(<DownloadButton status="downloading" progress={0.4}>Download</DownloadButton>);
    expect(root(container).getAttribute("data-progress")).toBe("true");
    expect(root(container).style.getPropertyValue("--iq-dl-progress")).toBe("0.4");
    rerender(<DownloadButton status="downloading" progress={7}>Download</DownloadButton>);
    expect(root(container).style.getPropertyValue("--iq-dl-progress")).toBe("1");
    rerender(<DownloadButton status="downloading" progress={-1}>Download</DownloadButton>);
    expect(root(container).style.getPropertyValue("--iq-dl-progress")).toBe("0");
  });

  it("keeps the style prop it is given alongside the progress", () => {
    const { container } = render(<DownloadButton progress={0.2} style={{ width: 200 }}>Download</DownloadButton>);
    expect(root(container).style.width).toBe("200px");
    expect(root(container).style.getPropertyValue("--iq-dl-progress")).toBe("0.2");
  });

  it("measures how far the icon must go to reach the centre, how far the wipe must go to pass the last letter, and where each letter is", () => {
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
      const name = this.getAttribute("data-part");
      const box = (left: number, width: number) => ({ left, right: left + width, top: 0, bottom: 20, width, height: 20, x: left, y: 0, toJSON() {} }) as DOMRect;
      if (this.hasAttribute("data-iqon-download-button")) return box(100, 120);
      if (name === "dl-icon") return box(116, 16);
      if (name === "char") return box(140 + [...(this.parentElement as Element).children].indexOf(this) * 9, 9);
      return box(0, 0);
    });
    const { container } = render(<DownloadButton>Download</DownloadButton>);
    const b = root(container);
    // the leading edge of the icon: 0.9 of its 16
    expect(b.style.getPropertyValue("--iq-dl-nose")).toBe("14.4");
    // the button centre is at 160, the icon centre at 124
    expect(b.style.getPropertyValue("--iq-dl-centre")).toBe("36");
    // last letter centre: 140 + 7*9 + 4.5 - 116 = 91.5; plus 10, minus the 14.4 nose, rounded up
    expect(b.style.getPropertyValue("--iq-dl-travel")).toBe("88");
    expect(chars(container).map((c) => Number(c.style.getPropertyValue("--iq-x")))[0]).toBe(28.5);
  });

  it("moves the icon to the centre with the wipe and stops it there, while the wipe goes on to clear the letters on the right", () => {
    expect(DOWNLOAD_BUTTON_CSS).toContain("translate: calc(min(var(--iq-t), var(--iq-dl-centre, 0)) * 1px) 0");
    expect(DOWNLOAD_BUTTON_CSS).toContain("iqon-dl-wipe 420ms cubic-bezier(0.4, 0, 0.2, 1) both");
    expect(frames("iqon-dl-wipe")).toContain("to{--iq-t: var(--iq-dl-travel, 0);");
  });

  it("uses the Download animated icon itself: at rest while idle and while moving to the centre, playing from the centre until the end, rest again when idle", () => {
    const { container, rerender } = render(<DownloadButton status="idle">Download</DownloadButton>);
    const icon = () => part(container, "dl-icon");
    expect(icon().getAttribute("data-playing")).toBe("false");
    rerender(<DownloadButton status="downloading">Download</DownloadButton>);
    act(() => void vi.advanceTimersByTime(DOWNLOAD_ARRIVE_MS - 20));
    expect(icon().getAttribute("data-playing")).toBe("false");
    act(() => void vi.advanceTimersByTime(40));
    expect(icon().getAttribute("data-playing")).toBe("true");
    // it keeps playing through the end of the download, under the fade, so the arrow does not jump
    rerender(<DownloadButton status="downloaded">Download</DownloadButton>);
    act(() => void vi.advanceTimersByTime(DOWNLOAD_WORKING_MS));
    expect(root(container).getAttribute("data-status")).toBe("downloaded");
    expect(icon().getAttribute("data-playing")).toBe("true");
    rerender(<DownloadButton status="idle">Download</DownloadButton>);
    expect(icon().getAttribute("data-playing")).toBe("false");
  });

  it("no longer moves the arrow itself: its drop and its cycle are the icon's, not the button's", () => {
    expect(DOWNLOAD_BUTTON_CSS).not.toContain("iqon-dl-exit");
    expect(DOWNLOAD_BUTTON_CSS).not.toContain("iqon-dl-cycle");
    expect(DOWNLOAD_BUTTON_CSS).not.toContain("dl-arrow");
    expect(DOWNLOAD_BUTTON_CSS).not.toContain("infinite");
    expect(DOWNLOAD_BUTTON_CSS).toContain('[data-iqon-download-button][data-status="downloaded"] [data-part="dl-icon"]{animation: iqon-dl-icon-out 160ms');
  });

  it("starts the icon only once it can have reached the centre, and keeps the check back until the icon's first drop has landed and settled", () => {
    expect(DOWNLOAD_ARRIVE_MS).toBeGreaterThanOrEqual(150);
    expect(DOWNLOAD_ARRIVE_MS).toBeLessThan(420);
    // the icon's first landing is 146ms after it starts playing, and its dip lasts about 340ms
    expect(DOWNLOAD_WORKING_MS).toBeGreaterThanOrEqual(DOWNLOAD_ARRIVE_MS + 146 + 340);
  });

  it("puts the fill behind the content, in a stacking context of its own, so it never covers the label", () => {
    expect(DOWNLOAD_BUTTON_CSS).toContain("[data-iqon-download-button]{isolation: isolate;}");
    expect(DOWNLOAD_BUTTON_CSS).toMatch(/\[data-part="fill"\]\{[^}]*z-index: -1;/);
    expect(DOWNLOAD_BUTTON_CSS).toContain("scaleX(var(--iq-dl-progress, 0))");
  });

  it("respects reduced motion: no animation, and the icon and letters are simply gone while downloading", () => {
    expect(DOWNLOAD_BUTTON_CSS).toMatch(/@media \(prefers-reduced-motion: reduce\)\{\[data-iqon-download-button\], \[data-iqon-download-button\] \[data-part\]\{animation: none !important;/);
    expect(DOWNLOAD_BUTTON_CSS).toMatch(/\[data-status="downloading"\] \[data-part="dl-icon"\], \[data-iqon-download-button\]\[data-status="downloading"\] \[data-part="char"\]\{opacity: 0;\}/);
  });
});

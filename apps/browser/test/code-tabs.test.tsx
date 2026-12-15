import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { CodeTabs } from "../components/CodeTabs";
import { installTabs } from "../lib/snippets";
import type { CodeTab } from "../lib/snippets";

const tabs: CodeTab[] = [
  { id: "react", label: "React", code: 'import { BellIcon } from "@iq/iqons";\n\n<BellIcon />', accent: "BellIcon" },
  ...installTabs(),
  { id: "svg", label: "SVG", code: '<svg width="24"></svg>' },
];

let writeText: ReturnType<typeof vi.fn>;
beforeEach(() => {
  writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
});
afterEach(cleanup);

const panel = () => screen.getByRole("tabpanel");

describe("CodeTabs", () => {
  it("shows one tab per way of getting the icon in, with the first selected and only its code on screen", () => {
    render(<CodeTabs label="Use" tabs={tabs} />);
    expect(screen.getAllByRole("tab").map((t) => t.textContent)).toEqual(["React", "pnpm", "npm", "SVG"]);
    expect(screen.getByRole("tab", { name: "React" }).getAttribute("aria-selected")).toBe("true");
    expect(panel().textContent).toContain('import { BellIcon } from "@iq/iqons";');
    expect(panel().textContent).not.toContain("pnpm add");
  });

  it("switches the code when another tab is chosen", () => {
    render(<CodeTabs label="Use" tabs={tabs} />);
    fireEvent.click(screen.getByRole("tab", { name: "pnpm" }));
    expect(panel().textContent).toBe("pnpm add @iq/iqons");
    fireEvent.click(screen.getByRole("tab", { name: "npm" }));
    expect(panel().textContent).toBe("npm install @iq/iqons");
    fireEvent.click(screen.getByRole("tab", { name: "SVG" }));
    expect(panel().textContent).toBe('<svg width="24"></svg>');
    expect(screen.getByRole("tab", { name: "SVG" }).getAttribute("aria-selected")).toBe("true");
    expect(screen.getByRole("tab", { name: "React" }).getAttribute("aria-selected")).toBe("false");
  });

  it("moves between tabs with the arrow keys, wrapping at the ends", () => {
    render(<CodeTabs label="Use" tabs={tabs} />);
    const react = screen.getByRole("tab", { name: "React" });
    fireEvent.keyDown(react, { key: "ArrowRight" });
    expect(screen.getByRole("tab", { name: "pnpm" }).getAttribute("aria-selected")).toBe("true");
    fireEvent.keyDown(screen.getByRole("tab", { name: "pnpm" }), { key: "ArrowLeft" });
    fireEvent.keyDown(screen.getByRole("tab", { name: "React" }), { key: "ArrowLeft" });
    expect(screen.getByRole("tab", { name: "SVG" }).getAttribute("aria-selected")).toBe("true");
  });

  it("picks the icon name out in the accent colour without changing the text", () => {
    render(<CodeTabs label="Use" tabs={tabs} />);
    const accented = [...panel().querySelectorAll("span span")].map((s) => s.textContent);
    expect(accented).toEqual(["BellIcon", "BellIcon"]);
    expect(panel().textContent).toBe(tabs[0].code);
  });

  it("keeps one panel height for every tab, set by the tallest non-SVG tab, so switching never resizes the dialog", () => {
    const tall: CodeTab[] = [{ id: "a", label: "A", code: Array.from({ length: 9 }, (_, i) => `line ${i}`).join("\n") }, { id: "b", label: "B", code: "one line" }, { id: "svg", label: "SVG", code: "<svg/>", scroll: true }];
    render(<CodeTabs label="Use" tabs={tall} />);
    const heights = ["A", "B", "SVG"].map((name) => {
      fireEvent.click(screen.getByRole("tab", { name }));
      return panel().style.height;
    });
    expect(new Set(heights).size).toBe(1);
    expect(heights[0]).toBe(`${9 * 18 + 26}px`);
  });

  it("makes the SVG field 5 lines tall at minimum, however long the SVG is, and lets it scroll", () => {
    const longSvg = `<svg>${"<path d='M0 0H10V10Z'/>".repeat(200)}</svg>`;
    render(<CodeTabs label="Use" tabs={[{ id: "react", label: "React", code: "one\ntwo" }, { id: "svg", label: "SVG", code: longSvg, scroll: true }]} />);
    const reactHeight = panel().style.height;
    fireEvent.click(screen.getByRole("tab", { name: "SVG" }));
    expect(panel().style.height).toBe(`${5 * 18 + 26}px`);
    expect(panel().style.height).toBe(reactHeight);
    const pre = panel().querySelector("pre")!;
    expect(pre.style.whiteSpace).toBe("pre-wrap");
    expect(pre.className).toContain("overflow-auto");
  });

  it("keeps code on its own lines (no wrapping) so the line count is exact", () => {
    render(<CodeTabs label="Use" tabs={tabs} />);
    expect(panel().querySelector("pre")!.style.whiteSpace).toBe("pre");
  });

  it("copies exactly the code of the selected tab and shows it was copied", async () => {
    render(<CodeTabs label="Use" tabs={tabs} />);
    fireEvent.click(screen.getByRole("tab", { name: "npm" }));
    fireEvent.click(screen.getByRole("button", { name: "Copy code" }));
    expect(writeText).toHaveBeenCalledWith("npm install @iq/iqons");
    expect(await screen.findByRole("button", { name: "Copied" })).toBeTruthy();
    fireEvent.click(screen.getByRole("tab", { name: "React" }));
    expect(screen.getByRole("button", { name: "Copy code" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Copy code" }));
    expect(writeText).toHaveBeenLastCalledWith(tabs[0].code);
  });
});

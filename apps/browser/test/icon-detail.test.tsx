import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { IconDetail } from "../components/IconDetail";
import type { ManifestIcon } from "../lib/types";

const bell: ManifestIcon = { name: "BellIcon", id: "bell", category: "Communications", weights: ["regular", "fill", "duotone"], description: "Notification bell", keywords: ["alert"], aliases: ["notification"], replaces: [] };

afterEach(cleanup);

const open = (weight: "regular" | "fill" | "duotone" = "regular") => {
  render(<IconDetail icon={bell} initialWeight={weight} dark={false} onToggleTheme={() => {}} onClose={() => {}} />);
  return screen.getByRole("dialog");
};

describe("IconDetail: the Use section", () => {
  it("offers React, pnpm, npm and SVG as tabs, defaulting to React", () => {
    const dialog = open();
    expect(within(dialog).getAllByRole("tab").map((t) => t.textContent)).toEqual(["React", "pnpm", "npm", "SVG"]);
    expect(within(dialog).getByRole("tab", { name: "React" }).getAttribute("aria-selected")).toBe("true");
  });

  it("React tab has the import and the usage in one block, with the chosen weight", () => {
    const dialog = open("fill");
    expect(within(dialog).getByRole("tabpanel").textContent).toBe('import { BellIcon } from "@iq/iqons";\n\n<BellIcon weight="fill" size={20} />');
  });

  it("omits the weight prop for the default weight", () => {
    const dialog = open("regular");
    expect(within(dialog).getByRole("tabpanel").textContent).toContain("<BellIcon size={20} />");
  });

  it("pnpm and npm tabs show the install command for the package", () => {
    const dialog = open();
    fireEvent.click(within(dialog).getByRole("tab", { name: "pnpm" }));
    expect(within(dialog).getByRole("tabpanel").textContent).toBe("pnpm add @iq/iqons");
    fireEvent.click(within(dialog).getByRole("tab", { name: "npm" }));
    expect(within(dialog).getByRole("tabpanel").textContent).toBe("npm install @iq/iqons");
  });

  it("SVG tab shows the raw SVG of the icon at its drawn size, without the preview's size or aria-hidden", () => {
    const dialog = open("duotone");
    fireEvent.click(within(dialog).getByRole("tab", { name: "SVG" }));
    const svg = within(dialog).getByRole("tabpanel").textContent!;
    expect(svg.startsWith("<svg")).toBe(true);
    expect(svg).toContain('width="24" height="24"');
    expect(svg).not.toContain("aria-hidden");
    expect(svg).toContain('fill-opacity="0.2"');
  });

  it("keeps the same panel height on every tab, with the SVG field 5 lines tall", () => {
    const dialog = open();
    const heights = ["React", "pnpm", "npm", "SVG"].map((name) => {
      fireEvent.click(within(dialog).getByRole("tab", { name }));
      return within(dialog).getByRole("tabpanel").style.height;
    });
    expect(new Set(heights).size).toBe(1);
    expect(heights[0]).toBe(`${5 * 18 + 26}px`);
  });

  it("copies the SVG data from its tab", () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    const dialog = open();
    fireEvent.click(within(dialog).getByRole("tab", { name: "SVG" }));
    fireEvent.click(within(dialog).getByRole("button", { name: "Copy code" }));
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText.mock.calls[0][0]).toMatch(/^<svg /);
  });
});

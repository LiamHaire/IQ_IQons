import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { ApproveButton, DownloadButton, SendButton } from "../src/buttons.js";

// The static CheckCircleIcon, as it is in the library: the tick and the ring of its outline weight.
const staticOutline = () => [...readFileSync(resolve(__dirname, "../../../icons/Status & feedback/check-circle-outline.svg"), "utf8").matchAll(/ d="([^"]*)"/g)].map((m) => m[1]);

const buttons = {
  send: () => render(<SendButton>Send</SendButton>),
  download: () => render(<DownloadButton>Download</DownloadButton>),
  approve: () => render(<ApproveButton>Approve</ApproveButton>),
} as const;

describe("the confirm stage of every animated button", () => {
  for (const [name, mount] of Object.entries(buttons)) {
    it(`${name}: the check is the check circle animated icon, drawn from the library's CheckCircleIcon (the same ring and tick)`, () => {
      const { container } = mount();
      const check = container.querySelector('[data-part="done"] svg[data-iqon-animated="check-circle"]')!;
      expect(check).not.toBeNull();
      const [tickD, ringD] = staticOutline();
      const drawn = [...check.querySelectorAll("path")].map((p) => p.getAttribute("d"));
      expect(drawn).toEqual([ringD, tickD]);
    });
  }

  it("is the same size as the circle in CheckCircleIcon: 20 across, from 2 to 22 on the 24 grid, shown at 1.5rem", () => {
    const [, ringD] = staticOutline();
    // the ring starts at the top of the circle, 2 up from the centre's 12 and 10 from it
    expect(ringD.startsWith("M12 2C")).toBe(true);
    for (const mount of Object.values(buttons)) {
      const { container, unmount } = mount();
      const check = container.querySelector('[data-part="done"] svg[data-iqon-animated="check-circle"]')!;
      expect(check.getAttribute("width")).toBe("1.5rem");
      expect(check.getAttribute("viewBox")).toBe("0 0 24 24");
      unmount();
    }
  });
});

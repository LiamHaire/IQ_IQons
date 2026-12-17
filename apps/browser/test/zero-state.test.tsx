import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Browser } from "../components/Browser";
import { ZeroState, requestText } from "../components/ZeroState";
import type { ManifestIcon } from "../lib/types";

const plus: ManifestIcon = { name: "PlusIcon", id: "plus", category: "Data Actions", weights: ["regular"], description: "Plus", keywords: ["add"], aliases: [], replaces: [] };

const writeText = vi.fn(() => Promise.resolve());
beforeEach(() => {
  writeText.mockClear();
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
  window.matchMedia = ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
});
afterEach(cleanup);

describe("the empty search state", () => {
  it("shows Nothing here and the search term, with a Create new icon button", () => {
    render(<ZeroState query="zebra" onHome={() => {}} />);
    expect(screen.getByText("Nothing here!")).toBeTruthy();
    expect(screen.getByTestId("zero-state").textContent).toContain('"zebra"');
    expect(screen.getByRole("button", { name: "Create new icon" })).toBeTruthy();
  });

  it("opens the request form with the search term filled in", () => {
    render(<ZeroState query="zebra" onHome={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "Create new icon" }));
    expect(screen.getByText("Request a new icon")).toBeTruthy();
    expect((screen.getByLabelText("Icon description") as HTMLTextAreaElement).value).toBe("zebra");
  });

  it("will not send an empty description", () => {
    render(<ZeroState query="" onHome={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "Create new icon" }));
    expect((screen.getByRole("button", { name: "Send request" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("copies the request, with who asked, and confirms it", async () => {
    render(<ZeroState query="" onHome={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "Create new icon" }));
    fireEvent.change(screen.getByLabelText("Icon description"), { target: { value: "  a zebra in a circle " } });
    fireEvent.change(screen.getByLabelText(/Requested by/), { target: { value: "Finance team" } });
    fireEvent.click(screen.getByRole("button", { name: "Send request" }));
    expect(writeText).toHaveBeenCalledWith("Icon request: a zebra in a circle (requested by Finance team)");
    await waitFor(() => expect(screen.getByRole("button", { name: "Request sent ✓" })).toBeTruthy());
  });

  it("leaves out the requester when none is given", () => {
    expect(requestText("a zebra", "  ")).toBe("Icon request: a zebra");
  });

  it("goes back to all icons from the form", () => {
    const onHome = vi.fn();
    render(<ZeroState query="zebra" onHome={onHome} />);
    fireEvent.click(screen.getByRole("button", { name: "Create new icon" }));
    fireEvent.click(screen.getByRole("button", { name: /Back to IQons/ }));
    expect(onHome).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Nothing here!")).toBeTruthy();
  });
});

describe("in the flat icon browser", () => {
  it("appears when a search finds nothing, and Back clears the search", () => {
    render(<Browser icons={[plus]} required={[]} />);
    expect(screen.queryByTestId("zero-state")).toBeNull();
    const box = screen.getByPlaceholderText(/Search by name/) as HTMLInputElement;
    fireEvent.change(box, { target: { value: "zebra" } });
    expect(screen.getByTestId("zero-state")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Create new icon" }));
    fireEvent.click(screen.getByRole("button", { name: /Back to IQons/ }));
    expect(box.value).toBe("");
    expect(screen.queryByTestId("zero-state")).toBeNull();
  });

  it("is not shown when there are no icons at all", () => {
    render(<Browser icons={[]} required={[]} />);
    expect(screen.queryByTestId("zero-state")).toBeNull();
  });
});

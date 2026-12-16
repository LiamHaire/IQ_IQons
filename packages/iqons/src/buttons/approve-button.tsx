import { useRef } from "react";
import type { ButtonHTMLAttributes, ElementType, MouseEvent } from "react";
import { APPROVE_BUTTON_CSS } from "./approve-button.styles.js";
import { DoneCheck, Letters, setLetterX, useIsoLayoutEffect, useStagedStatus } from "./shared.js";

export type ApproveButtonStatus = "idle" | "approving" | "approved";

/** How long the label wipe takes. An `approved` that arrives sooner waits for it. Matches the CSS. */
export const APPROVE_WORKING_MS = 220;

export interface ApproveButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  /** The label, e.g. "Approve". Each letter is wiped on its own. */
  children: string;
  /** idle: the label. approving: the label is wiped out. approved: the check circle animated icon plays in the centre. */
  status?: ApproveButtonStatus;
  /** Your design system's button (e.g. the ShadCN Button). It must pass className, style, onClick, aria-* and data-* attributes through to the DOM button. Defaults to a plain <button>. */
  button?: ElementType;
}

// Measures, while idle, what the CSS needs: how far the wipe must travel to pass the last letter, and where each letter is.
function measure(letters: HTMLElement[]) {
  const label = letters[0]?.parentElement;
  const root = label?.closest<HTMLElement>("[data-iqon-approve-button]");
  if (!label || !root) return;
  root.style.setProperty("--iq-ap-nose", "0");
  root.style.setProperty("--iq-ap-travel", String(Math.ceil(label.getBoundingClientRect().width + 10)));
  setLetterX(label, letters);
}

/**
 * An approve (confirm) button: just a label. When status becomes "approving" the label is wiped out, left to right, letter by letter. When
 * status becomes "approved" the check circle animated icon plays in the centre of the button: it starts empty, the circle pops in and the
 * tick draws in. Back to "idle" brings the label back. The button keeps its size throughout.
 *
 *   <ApproveButton button={Button} status={status} onClick={approve}>Approve</ApproveButton>
 */
export function ApproveButton({ children: label, status = "idle", button: Button = "button", onClick, ...rest }: ApproveButtonProps) {
  const { shown, reset, atRest } = useStagedStatus<ApproveButtonStatus>(status, ["idle", "approving", "approved"], APPROVE_WORKING_MS);
  const letters = useRef<HTMLElement[]>([]);

  useIsoLayoutEffect(() => {
    const button = letters.current[0]?.closest("[data-iqon-approve-button]");
    if (!button || !atRest) return;
    const run = () => measure(letters.current);
    run();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(run);
    observer.observe(button);
    return () => observer.disconnect();
  }, [atRest, label]);

  const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
    if (shown !== "idle" || status !== "idle") {
      e.preventDefault();
      return;
    }
    onClick?.(e);
  };

  return (
    <Button
      type="button"
      {...rest}
      onClick={handleClick}
      data-iqon-approve-button=""
      data-status={shown}
      data-reset={reset ? "true" : undefined}
      aria-busy={shown === "approving" ? true : undefined}
      aria-disabled={shown !== "idle" ? true : rest["aria-disabled"]}
    >
      <style dangerouslySetInnerHTML={{ __html: APPROVE_BUTTON_CSS }} />
      <Letters label={label} letters={letters} />
      <span data-part="sr">{shown === "approving" ? "Approving" : shown === "approved" ? "Approved" : label}</span>
      <DoneCheck playing={shown === "approved"} />
    </Button>
  );
}

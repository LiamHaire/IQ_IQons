import { useRef } from "react";
import type { ButtonHTMLAttributes, ElementType, MouseEvent } from "react";
import { SEND_BUTTON_CSS } from "./send-button.styles.js";
import { BUTTON_RESET_MS } from "./shared.styles.js";
import { DoneCheck, Letters, setLetterX, useIsoLayoutEffect, useStagedStatus } from "./shared.js";

export type SendButtonStatus = "idle" | "sending" | "sent";

/** How long the plane takes to leave the button. A `sent` that arrives sooner waits for it. Matches the CSS. */
export const SEND_FLIGHT_MS = 420;
/** How long the plane and label take to come back after a reset to idle. Matches the CSS. */
export const SEND_RESET_MS = BUTTON_RESET_MS;

export interface SendButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  /** The label, e.g. "Send". Each letter is wiped on its own as the plane passes. */
  children: string;
  /** idle: the plane and the label. sending: the plane flies off to the right, wiping the label. sent: a check in a circle. */
  status?: SendButtonStatus;
  /** Your design system's button (e.g. the ShadCN Button). It must pass className, style, onClick, aria-* and data-* attributes through to the DOM button. Defaults to a plain <button>. */
  button?: ElementType;
}

const NOSE = 0.93; // where the plane's nose sits across its box, once it has stretched

// Measures, while idle, what the CSS needs: how far the plane must go to clear the right edge, where its nose is, and where each letter is.
function measure(plane: SVGSVGElement, letters: HTMLElement[]) {
  const root = plane.closest<HTMLElement>("[data-iqon-send-button]");
  if (!root) return;
  const b = root.getBoundingClientRect();
  const p = plane.getBoundingClientRect();
  root.style.setProperty("--iq-send-travel", String(Math.ceil(b.right - p.left + p.width * 0.1 + 2)));
  root.style.setProperty("--iq-send-nose", String(+(p.width * NOSE).toFixed(2)));
  setLetterX(plane, letters);
}

/**
 * A send button: the paper plane icon and a label. When status becomes "sending" the plane flies right across the button and off its
 * edge (with the paper plane's squeeze), wiping the label out letter by letter in front of it. When status becomes "sent" a check in a
 * circle pops in. Back to "idle" brings the plane and label back. The button keeps its size throughout.
 *
 * The component only plays the motion; the app owns the status:
 *   <SendButton button={Button} status={status} onClick={send}>Send</SendButton>
 */
export function SendButton({ children: label, status = "idle", button: Button = "button", onClick, ...rest }: SendButtonProps) {
  const { shown, reset, atRest } = useStagedStatus<SendButtonStatus>(status, ["idle", "sending", "sent"], SEND_FLIGHT_MS);
  const plane = useRef<SVGSVGElement>(null);
  const letters = useRef<HTMLElement[]>([]);

  // Measure only while idle: once the plane is moving, its position is no longer where it rests.
  useIsoLayoutEffect(() => {
    const svg = plane.current;
    if (!svg || !atRest) return;
    const run = () => measure(svg, letters.current);
    run();
    const root = svg.closest("[data-iqon-send-button]");
    if (!root || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(run);
    observer.observe(root);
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
      data-iqon-send-button=""
      data-status={shown}
      data-reset={reset ? "true" : undefined}
      aria-busy={shown === "sending" ? true : undefined}
      aria-disabled={shown !== "idle" ? true : rest["aria-disabled"]}
    >
      <style dangerouslySetInnerHTML={{ __html: SEND_BUTTON_CSS }} />
      <svg ref={plane} className="iqon-size-icon" data-part="plane" viewBox="0 0 24 24" fill="none" aria-hidden focusable="false">
        <g data-part="stretch-x">
          <g data-part="stretch-y">
            <path d="M4.5 2C4.85106 2 5.18439 2.07396 5.4873 2.20508L5.61523 2.26465H5.61914L20.6172 9.7627V9.7666C21.4362 10.1771 22 11.0214 22 12C22 12.9781 21.4366 13.8217 20.6182 14.2324L20.6172 14.2344L20.6162 14.2373L5.62012 21.7354H5.61719C5.61663 21.7345 5.61516 21.7339 5.61426 21.7344C5.27836 21.9022 4.90104 22 4.5 22C3.11929 22 2 20.8807 2 19.5C2 19.2234 2.04598 18.9577 2.12891 18.709L4.15332 12.6328C4.27295 12.2738 4.28794 11.8888 4.19824 11.5234L4.15332 11.3682L2.12793 5.29199V5.29004L2.12891 5.28906C2.04635 5.04086 2 4.77593 2 4.5C2 3.11929 3.11929 2 4.5 2ZM4.5 3.5C3.94772 3.5 3.5 3.94772 3.5 4.5C3.5 4.60763 3.5177 4.71294 3.55176 4.81543C3.55393 4.82195 3.55456 4.8294 3.55664 4.83594L5.57617 10.8936C5.61525 11.0108 5.64556 11.1301 5.67188 11.25H9C9.41421 11.25 9.75 11.5858 9.75 12C9.75 12.4142 9.41421 12.75 9 12.75H5.67188C5.64556 12.8699 5.61524 12.9892 5.57617 13.1064L3.55176 19.1836C3.51788 19.2852 3.5 19.3909 3.5 19.5C3.5 20.0523 3.94772 20.5 4.5 20.5C4.65364 20.5 4.80302 20.4632 4.94434 20.3926L5.00391 20.3652L19.8926 12.9209C19.91 12.9113 19.9273 12.9006 19.9453 12.8916L20.0654 12.8213C20.3318 12.6386 20.5 12.3369 20.5 12C20.5 11.6139 20.2794 11.2749 19.9453 11.1074C19.9311 11.1003 19.9182 11.0905 19.9043 11.083L5.00977 3.63574C4.98801 3.62613 4.96578 3.61717 4.94434 3.60645C4.80512 3.53687 4.6558 3.5 4.5 3.5ZM3.50781 5.87207L3.52734 5.83203C3.53607 5.80945 3.54121 5.78565 3.54883 5.7627C3.53654 5.79964 3.52235 5.83591 3.50781 5.87207Z" fillRule="evenodd" clipRule="evenodd" fill="currentColor" />
          </g>
        </g>
      </svg>
      <Letters label={label} letters={letters} />
      <span data-part="sr">{shown === "sending" ? "Sending" : shown === "sent" ? "Sent" : label}</span>
      <DoneCheck playing={shown === "sent"} />
    </Button>
  );
}

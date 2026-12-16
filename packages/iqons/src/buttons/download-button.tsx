import { useEffect, useRef, useState } from "react";
import type { ButtonHTMLAttributes, CSSProperties, ElementType, MouseEvent } from "react";
import { DownloadAnimation } from "../animated.js";
import { DOWNLOAD_BUTTON_CSS } from "./download-button.styles.js";
import { DoneCheck, Letters, setLetterX, useIsoLayoutEffect, useStagedStatus } from "./shared.js";

export type DownloadButtonStatus = "idle" | "downloading" | "downloaded";

/** How long the icon takes to reach the centre and the Download animation to make its first drop into the line. A `downloaded` that arrives sooner waits for it. */
export const DOWNLOAD_WORKING_MS = 900;
/** When the icon reaches the centre of the button and the Download animation starts playing there, after the click. */
export const DOWNLOAD_ARRIVE_MS = 220;

export interface DownloadButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  /** The label, e.g. "Download". Each letter is wiped on its own. */
  children: string;
  /** idle: the arrow and the label. downloading: the icon moves to the centre, wiping the label, and the arrow cycles. downloaded: a check in a circle. */
  status?: DownloadButtonStatus;
  /** 0 to 1. While downloading, the button fills from the left as it grows. Leave it out for no fill. */
  progress?: number;
  /** Your design system's button (e.g. the ShadCN Button). It must pass className, style, onClick, aria-* and data-* attributes through to the DOM button. Defaults to a plain <button>. */
  button?: ElementType;
}

const NOSE = 0.9; // a letter goes when the icon's leading edge reaches it

// Measures, while idle, what the CSS needs: how far the icon has to go to reach the centre of the button, how far the wipe has to go to
// pass the last letter (never less than that), and where each letter is.
function measure(icon: SVGSVGElement, letters: HTMLElement[]) {
  const root = icon.closest<HTMLElement>("[data-iqon-download-button]");
  if (!root || !letters.length) return;
  const b = root.getBoundingClientRect();
  const i = icon.getBoundingClientRect();
  const last = letters[letters.length - 1].getBoundingClientRect();
  const nose = i.width * NOSE;
  const centre = Math.max(0, Math.round(b.left + b.width / 2 - (i.left + i.width / 2)));
  root.style.setProperty("--iq-dl-nose", String(+nose.toFixed(2)));
  root.style.setProperty("--iq-dl-centre", String(centre));
  root.style.setProperty("--iq-dl-travel", String(Math.max(centre, Math.ceil(last.left + last.width / 2 - i.left + 10 - nose))));
  setLetterX(icon, letters);
}

/**
 * A download button: an arrow icon and a label. When status becomes "downloading" the icon moves to the centre of the button, wiping the
 * label out letter by letter in front of it, and then its arrow cycles: out of the bottom of the icon's frame and in again at the top,
 * for as long as the download goes on. With `progress` the button also fills from the left. When status becomes "downloaded" the icon
 * gives way to a check in a circle. Back to "idle" brings the icon and label back. The button keeps its size throughout.
 *
 *   <DownloadButton button={Button} status={status} progress={0.4} onClick={download}>Download</DownloadButton>
 */
export function DownloadButton({ children: label, status = "idle", progress, button: Button = "button", onClick, style, ...rest }: DownloadButtonProps) {
  const { shown, reset, atRest } = useStagedStatus<DownloadButtonStatus>(status, ["idle", "downloading", "downloaded"], DOWNLOAD_WORKING_MS);
  const icon = useRef<SVGSVGElement>(null);
  const letters = useRef<HTMLElement[]>([]);

  // The icon is the library's own Download animation. It plays once the icon has reached the centre of the button, keeps looping while the
  // download goes on (and while the check pops in, under the fade), and rests again when the button is back to idle.
  const [iconPlaying, setIconPlaying] = useState(false);
  useEffect(() => {
    if (shown === "idle") {
      setIconPlaying(false);
      return;
    }
    if (shown !== "downloading") return;
    const timer = setTimeout(() => setIconPlaying(true), DOWNLOAD_ARRIVE_MS);
    return () => clearTimeout(timer);
  }, [shown]);

  useIsoLayoutEffect(() => {
    const svg = icon.current;
    if (!svg || !atRest) return;
    const run = () => measure(svg, letters.current);
    run();
    const root = svg.closest("[data-iqon-download-button]");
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

  const hasProgress = typeof progress === "number";
  const fill = hasProgress ? Math.min(1, Math.max(0, progress)) : 0;

  return (
    <Button
      type="button"
      {...rest}
      style={{ ...style, "--iq-dl-progress": fill } as CSSProperties}
      onClick={handleClick}
      data-iqon-download-button=""
      data-status={shown}
      data-reset={reset ? "true" : undefined}
      data-progress={hasProgress ? "true" : undefined}
      aria-busy={shown === "downloading" ? true : undefined}
      aria-disabled={shown !== "idle" ? true : rest["aria-disabled"]}
    >
      <style dangerouslySetInnerHTML={{ __html: DOWNLOAD_BUTTON_CSS }} />
      <span data-part="fill" aria-hidden />
      <DownloadAnimation ref={icon} className="iqon-size-icon" data-part="dl-icon" playing={iconPlaying} aria-hidden focusable="false" />
      <Letters label={label} letters={letters} />
      <span data-part="sr">{shown === "downloading" ? "Downloading" : shown === "downloaded" ? "Downloaded" : label}</span>
      <DoneCheck playing={shown === "downloaded"} />
    </Button>
  );
}

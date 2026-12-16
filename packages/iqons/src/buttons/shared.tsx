import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { MutableRefObject } from "react";
import { CheckCircleAnimation } from "../animated.js";
import { BUTTON_RESET_MS } from "./shared.styles.js";

export const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * Turns the status the app passes into the status the button shows. The app's status can run ahead of the motion: asking for the third stage
 * straight after the second (or straight from idle) waits until the second stage has had `workingMs` to play. Going back to the first stage
 * flags `reset` for a moment, so the icon and label can come back.
 */
export function useStagedStatus<T extends string>(status: T, stages: readonly [T, T, T], workingMs: number) {
  const [idle, working, done] = stages;
  const [shown, setShown] = useState<T>(status);
  const [reset, setReset] = useState(false);
  const since = useRef(0);

  useEffect(() => {
    if (status === shown) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (status === idle) {
      setShown(idle);
      setReset(true);
    } else if (status === working || shown === idle) {
      since.current = Date.now();
      setShown(working);
    } else {
      const left = workingMs - (Date.now() - since.current);
      if (left <= 0) setShown(done);
      else timer = setTimeout(() => setShown(done), left);
    }
    return () => clearTimeout(timer);
  }, [status, shown]);

  // The reset flag has its own effect: the one above re-runs when the shown status changes, which would cancel this timer.
  useEffect(() => {
    if (!reset) return;
    const timer = setTimeout(() => setReset(false), BUTTON_RESET_MS);
    return () => clearTimeout(timer);
  }, [reset]);

  return { shown, reset, atRest: shown === idle };
}

/** The label, one span per letter, so each letter can be wiped on its own. The letters are measured by the button. */
export function Letters({ label, letters }: { label: string; letters: MutableRefObject<HTMLElement[]> }) {
  return (
    <span data-part="label" aria-hidden>
      {[...label].map((ch, i) => (
        <span
          key={i}
          data-part="char"
          ref={(el) => {
            if (el) letters.current[i] = el;
          }}
        >
          {ch}
        </span>
      ))}
    </span>
  );
}

/**
 * The check in a circle, in a layer over the whole button: the library's own check circle animated icon, so a button confirms with exactly
 * what the icon does (it starts empty, the circle pops in, the tick draws in). It plays when `playing` is true and is invisible until the
 * button is done.
 */
export function DoneCheck({ playing = false }: { playing?: boolean }) {
  return (
    <span data-part="done" aria-hidden>
      <CheckCircleAnimation className="iqon-size-done" size="1.5rem" playing={playing} aria-hidden focusable="false" />
    </span>
  );
}

/** Sets each letter's --iq-x: its centre, from the left edge of `origin`. */
export function setLetterX(origin: Element, letters: HTMLElement[]) {
  const o = origin.getBoundingClientRect();
  for (const el of letters) {
    const r = el.getBoundingClientRect();
    el.style.setProperty("--iq-x", String(+(r.left + r.width / 2 - o.left).toFixed(2)));
  }
}

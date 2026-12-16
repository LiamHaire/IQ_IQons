import { baseCss, minifyCss, reducedCss } from "./shared.styles.js";

// CSS for SendButton, scoped to [data-iqon-send-button]. The shared parts (the clipped button, the check layer, the letter wipe) are in
// shared.styles.ts. Keep the 420ms below in sync with SEND_FLIGHT_MS in send-button.tsx.
//
// - The plane is the button's own icon (an svg in the normal flow of the button, so the design system's layout, gap and icon size apply).
//   While sending it is moved to the right with `translate`, and the button clips it (overflow: hidden), so it can leave the button's
//   right edge instead of staying in its 24x24 frame.
// - --iq-t (px) is animated from 0 to --iq-send-travel (measured in JS: how far the plane has to go to be fully past the right edge).
//   The plane's translate and every letter's opacity are computed from it, so they cannot drift apart. A letter fades out as the plane's
//   nose (--iq-send-nose) reaches it: one at a time, left to right, a little ahead of the plane.
// - The plane has the paper plane's squeeze while it flies: wide and thin in the first third, held, and back to its normal shape by the
//   time it leaves the right edge.

const A = "data-iqon-send-button";

export const SEND_BUTTON_CSS = minifyCss(`
${baseCss({ attr: A, prefix: "send", working: "sending", done: "sent", icon: "plane" })}

[${A}] [data-part="plane"] {
  overflow: visible;
  flex-shrink: 0;
  width: var(--iq-send-icon-size, 1.5rem);
  height: var(--iq-send-icon-size, 1.5rem);
  translate: calc(var(--iq-t) * 1px) 0;
}

[${A}] [data-part="stretch-x"],
[${A}] [data-part="stretch-y"] {
  transform-box: view-box;
  transform-origin: 12px 12px;
}

/* sending: the plane flies off to the right, wiping the label letter by letter */
[${A}][data-status="sending"],
[${A}][data-status="sent"] {
  animation: iqon-send-fly 420ms cubic-bezier(0.4, 0, 0.8, 0.9) forwards;
}

[${A}][data-status="sending"] [data-part="stretch-x"],
[${A}][data-status="sent"] [data-part="stretch-x"] {
  animation: iqon-send-stretch-x 420ms linear forwards;
}

[${A}][data-status="sending"] [data-part="stretch-y"],
[${A}][data-status="sent"] [data-part="stretch-y"] {
  animation: iqon-send-stretch-y 420ms linear forwards;
}

/* sent: nothing is left of the plane */
[${A}][data-status="sent"] [data-part="plane"] {
  opacity: 0;
}

@keyframes iqon-send-fly {
  from { --iq-t: 0; }
  to   { --iq-t: var(--iq-send-travel, 0); }
}

/* the squeeze of the paper plane: wide and thin by 140ms, held, then back to normal as the plane leaves the right edge */
@keyframes iqon-send-stretch-x {
  0%     { scale: 1 1; animation-timing-function: cubic-bezier(0.37, 0, 0.63, 1); }
  33.333% { scale: 1.2 1; }
  55%    { scale: 1.2 1; animation-timing-function: cubic-bezier(0.37, 0, 0.63, 1); }
  92%    { scale: 1 1; }
  100%   { scale: 1 1; }
}

@keyframes iqon-send-stretch-y {
  0%     { scale: 1 1; animation-timing-function: cubic-bezier(0.37, 0, 0.63, 1); }
  33.333% { scale: 1 0.7; }
  55%    { scale: 1 0.7; animation-timing-function: cubic-bezier(0.37, 0, 0.63, 1); }
  92%    { scale: 1 1; }
  100%   { scale: 1 1; }
}

${reducedCss(A)}

@media (prefers-reduced-motion: reduce) {
  [${A}][data-status="sending"] [data-part="plane"],
  [${A}][data-status="sending"] [data-part="char"] {
    opacity: 0;
  }
}
`);

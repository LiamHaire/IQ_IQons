// CSS and helpers shared by the animated buttons (Send, Download, Approve). Each button injects its own copy into itself, scoped to its own
// data attribute, so apps need no stylesheet. A button's CSS is: baseCss (the clipped button, the check layer, the label wipe) + its own motion
// + reducedCss (motion off).
//
// The label wipe is one registered number, --iq-t (px), animated on the button from 0 to a travel distance that JS measured. A letter fades out
// when that front reaches it: opacity = clamp(0, (letter x - front) / 10, 1), with the letter's x (--iq-x, its centre, from the wipe's origin)
// and the front's head start (--iq-<prefix>-nose) measured in JS. The wipe origin is the button's icon when it has one, else the label's start.

export const BUTTON_RESET_MS = 280;

export interface BaseCssOptions {
  /** The data attribute the button carries, e.g. "data-iqon-send-button". */
  attr: string;
  /** Short name used in the custom properties, e.g. "send" gives --iq-send-nose and --iq-send-done-size. */
  prefix: string;
  /** The status values while the label is being wiped, and when it is done. */
  working: string;
  done: string;
  /** The data-part of the button's icon, if it has one: it is brought back with the label after a reset. */
  icon?: string;
}

export const baseCss = ({ attr, prefix, working, done, icon }: BaseCssOptions) => `
@property --iq-t { syntax: "<number>"; inherits: true; initial-value: 0; }

[${attr}] {
  position: relative;
  overflow: hidden;
}

[${attr}] [data-part="label"] {
  white-space: pre;
}

[${attr}] [data-part="sr"] {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
}

[${attr}] [data-part="done"] {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  pointer-events: none;
}

/* The check is 1.5rem, the same as the button's icon (--iq-${prefix}-icon-size, set in the button's own CSS), and both can be changed with
   --iq-${prefix}-done-size. Their class contains "size-" so that a ShadCN button, which sizes every svg without one at size-4, leaves them alone. */
[${attr}] [data-part="done"] svg {
  width: var(--iq-${prefix}-done-size, 1.5rem);
  height: var(--iq-${prefix}-done-size, 1.5rem);
  overflow: visible;
}

/* working: a letter goes as the wipe reaches it */
[${attr}][data-status="${working}"] [data-part="char"],
[${attr}][data-status="${done}"] [data-part="char"] {
  opacity: clamp(0, calc((var(--iq-x, 0) - var(--iq-t) - var(--iq-${prefix}-nose, 0)) / 10), 1);
}

/* done: the label is gone, but it stays in the layout, so the button keeps its size */
[${attr}][data-status="${done}"] [data-part="char"] {
  opacity: 0;
}

[${attr}][data-status="${done}"] [data-part="done"] {
  opacity: 1;
}

/* back to idle: the icon and the label come back, the check goes */
[${attr}][data-reset="true"] ${icon ? `[data-part="${icon}"],\n[${attr}][data-reset="true"] ` : ""}[data-part="char"] {
  animation: iqon-btn-return ${BUTTON_RESET_MS}ms cubic-bezier(0.2, 0.7, 0.3, 1) both;
}

[${attr}][data-reset="true"] [data-part="done"] {
  animation: iqon-btn-done-out 200ms cubic-bezier(0.37, 0, 0.63, 1) both;
}

@keyframes iqon-btn-return {
  from { opacity: 0; }
  to   { opacity: 1; }
}

@keyframes iqon-btn-done-out {
  from { opacity: 1; }
  to   { opacity: 0; }
}
`;

export const reducedCss = (attr: string) => `
@media (prefers-reduced-motion: reduce) {
  [${attr}],
  [${attr}] [data-part] {
    animation: none !important;
  }
}
`;

// The CSS is injected into every button, so drop comments and layout whitespace.
export const minifyCss = (css: string) =>
  css
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\s+/g, " ")
    .replace(/ ?([{};]) ?/g, "$1")
    .trim();

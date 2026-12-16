import { baseCss, minifyCss, reducedCss } from "./shared.styles.js";

// CSS for ApproveButton, scoped to [data-iqon-approve-button]. The shared parts are in shared.styles.ts. Keep the 220ms below in sync with
// APPROVE_WORKING_MS in approve-button.tsx.
//
// Timeline (ms):
//   0 > 220     the label is wiped, left to right, one letter at a time (--iq-t runs 0 to --iq-ap-travel, measured in JS)
//   220 >       the check circle animated icon plays in the centre of the button: it starts empty, the circle pops in, the tick draws in
//               (see animated/check-circle). The wipe is over by then, so the button is empty when the circle appears.

const A = "data-iqon-approve-button";

export const APPROVE_BUTTON_CSS = minifyCss(`
${baseCss({ attr: A, prefix: "ap", working: "approving", done: "approved" })}

[${A}][data-status="approving"],
[${A}][data-status="approved"] {
  animation: iqon-ap-wipe 220ms cubic-bezier(0.4, 0, 0.2, 1) both;
}

@keyframes iqon-ap-wipe {
  from { --iq-t: 0; }
  to   { --iq-t: var(--iq-ap-travel, 0); }
}

${reducedCss(A)}

@media (prefers-reduced-motion: reduce) {
  [${A}][data-status="approving"] [data-part="char"] {
    opacity: 0;
  }
}
`);

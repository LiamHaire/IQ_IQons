import { baseCss, minifyCss, reducedCss } from "./shared.styles.js";

// CSS for DownloadButton, scoped to [data-iqon-download-button]. The shared parts are in shared.styles.ts. Keep the 900ms in
// DOWNLOAD_WORKING_MS (download-button.tsx) in step with the timeline below.
//
// Timeline (ms) once the status is "downloading":
//   0 > 420     the icon moves to the centre of the button and the label is wiped out in front of it, letter by letter. One registered
//               number, --iq-t (px), runs 0 to --iq-dl-travel (measured in JS). The icon's translate is min(--iq-t, --iq-dl-centre), so it
//               stops at the centre while the wipe goes on to clear the letters on the right.
//   220 on      the icon is the library's Download animation (see animated/download), and it starts playing now that the icon is at the centre:
//               its standard pop, the arrow rolling down into the line with the line dipping, over and over without a pause. It is not stopped
//               when the download finishes, so the arrow does not jump.
//   at the end  (the status can only become "downloaded" after 900) the icon shrinks and fades while the check circle animated icon plays.
// With a `progress` the button also fills left to right behind its content, and the fill fades when the download is done.

const A = "data-iqon-download-button";

export const DOWNLOAD_BUTTON_CSS = minifyCss(`
${baseCss({ attr: A, prefix: "dl", working: "downloading", done: "downloaded", icon: "dl-icon" })}

[${A}] {
  isolation: isolate;
}

[${A}] [data-part="dl-icon"] {
  flex-shrink: 0;
  width: var(--iq-dl-icon-size, 1.5rem);
  height: var(--iq-dl-icon-size, 1.5rem);
  translate: calc(min(var(--iq-t), var(--iq-dl-centre, 0)) * 1px) 0;
}

/* the progress fill sits behind the content (isolation above makes the button its own stacking context, so -1 is above its background) */
[${A}] [data-part="fill"] {
  position: absolute;
  inset: 0;
  z-index: -1;
  background: currentColor;
  opacity: 0;
  transform: scaleX(var(--iq-dl-progress, 0));
  transform-origin: left center;
  transition: transform 260ms cubic-bezier(0.2, 0.7, 0.3, 1), opacity 200ms cubic-bezier(0.37, 0, 0.63, 1);
  pointer-events: none;
}

[${A}][data-progress="true"][data-status="downloading"] [data-part="fill"] {
  opacity: 0.18;
}

[${A}][data-status="downloaded"] [data-part="fill"] {
  opacity: 0;
}

[${A}][data-status="downloading"],
[${A}][data-status="downloaded"] {
  animation: iqon-dl-wipe 420ms cubic-bezier(0.4, 0, 0.2, 1) both;
}

/* done: the icon shrinks and fades as the check pops in */
[${A}][data-status="downloaded"] [data-part="dl-icon"] {
  animation: iqon-dl-icon-out 160ms cubic-bezier(0.37, 0, 0.63, 1) both;
}

@keyframes iqon-dl-wipe {
  from { --iq-t: 0; }
  to   { --iq-t: var(--iq-dl-travel, 0); }
}

@keyframes iqon-dl-icon-out {
  from { opacity: 1; scale: 1; }
  to   { opacity: 0; scale: 0.7; }
}

${reducedCss(A)}

@media (prefers-reduced-motion: reduce) {
  [${A}][data-status="downloading"] [data-part="dl-icon"],
  [${A}][data-status="downloading"] [data-part="char"] {
    opacity: 0;
  }
}
`);

"use client";

import { useEffect, useRef, useState } from "react";
import type { ElementType, ReactElement } from "react";
import { ApproveButton, DownloadButton, SendButton } from "@iq/iqons/buttons";
import { prefersReducedMotion } from "../lib/motion";
import { Chip } from "./Chip";
import { DemoButton } from "./DemoButton";
import type { DemoButtonVariant } from "./DemoButton";

type Kind = "send" | "download" | "approve";
type Stage = string;

interface Spec {
  kind: Kind;
  title: string;
  /** The three statuses, in order: at rest, working, done. */
  stages: [Stage, Stage, Stage];
  label: string;
  /** How long the fake job takes, and how long the check stays before the button resets. */
  workMs: number;
  doneMs: number;
  description: string;
  code: string;
  notes: string[];
  Button: ElementType;
}

// The buttons the tab lists. Each is one frame, with its own demo.
const SPECS: Spec[] = [
  {
    kind: "send",
    title: "Send button",
    stages: ["idle", "sending", "sent"],
    label: "Send",
    workMs: 1400,
    doneMs: 2400,
    Button: SendButton,
    description:
      "Wraps your design system button. On send, the paper plane squeezes thin and flies right across the button, wiping the label out letter by letter in front of it, and leaves through the right edge; a check in a circle then pops in. The button never changes size. The app owns the status, the button only plays the motion.",
    code: `import { SendButton } from "@iq/iqons/buttons";
import { Button } from "@/components/ui/button";

const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");

async function send() {
  setStatus("sending");
  await postMessage();   // the plane takes ~0.4s to leave; "sent" waits for it
  setStatus("sent");
  setTimeout(() => setStatus("idle"), 2400);
}

<SendButton button={Button} status={status} onClick={send}>
  Send
</SendButton>`,
    notes: [
      "While sending or sent the button ignores clicks but is not disabled, so it does not fade.",
      "Setting sent straight after sending is fine: the check waits until the plane has left.",
      "Back to idle brings the plane and label back.",
    ],
  },
  {
    kind: "download",
    title: "Download button",
    stages: ["idle", "downloading", "downloaded"],
    label: "Download",
    workMs: 2600,
    doneMs: 2400,
    Button: DownloadButton,
    description:
      "The icon moves to the centre of the button, wiping the label out in front of it. There it plays the Download animation for as long as the download goes on: the arrow rolls down into the line, which dips as the head lands, and comes back in from the top, again and again without a pause. When the download is complete the icon gives way to the check circle animated icon. Give it a progress and the button also fills from the left as it goes.",
    code: `import { DownloadButton } from "@iq/iqons/buttons";
import { Button } from "@/components/ui/button";

const [status, setStatus] = useState<"idle" | "downloading" | "downloaded">("idle");
const [progress, setProgress] = useState(0);

<DownloadButton
  button={Button}
  status={status}
  progress={status === "downloading" ? progress : undefined}  // optional
  onClick={startDownload}
>
  Download
</DownloadButton>`,
    notes: [
      "progress is optional, 0 to 1. Leave it out for a download with no known length: the arrow just keeps rolling until you set downloaded.",
      "The fill is the button's own text colour at low opacity, so it works on any variant.",
      "The icon is the library's own DownloadAnimation, so the button and the icon always move the same way.",
      "downloaded straight after downloading is fine: the check waits about 0.9s, long enough for the icon to reach the centre and the arrow to drop into the line once.",
    ],
  },
  {
    kind: "approve",
    title: "Approve button",
    stages: ["idle", "approving", "approved"],
    label: "Approve",
    workMs: 900,
    doneMs: 2800,
    Button: ApproveButton,
    description:
      "No icon. The label is wiped out, left to right, letter by letter. Then the check circle animated icon plays in the centre of the button: it starts empty, the circle pops in past its size and settles, and the tick draws in.",
    code: `import { ApproveButton } from "@iq/iqons/buttons";
import { Button } from "@/components/ui/button";

const [status, setStatus] = useState<"idle" | "approving" | "approved">("idle");

<ApproveButton button={Button} status={status} onClick={approve}>
  Approve
</ApproveButton>`,
    notes: [
      "The check is the library's own CheckCircleAnimation, so the button and the icon always confirm the same way.",
      "It plays on an empty button: the label has already been wiped by the time the circle appears.",
      "approved straight after approving is fine: the check waits until the wipe is over.",
    ],
  },
];

/** How many animated buttons the tab lists. */
export const ANIMATED_BUTTON_COUNT = SPECS.length;

// The Send demo's timings, exported for tests.
export const SENDING_MS = SPECS[0].workMs;
export const SENT_MS = SPECS[0].doneMs;

// Module-level on purpose: a component made inside render would be a new type every time, and React would remount the button on every
// status change, restarting the animation.
const VARIANT_BUTTONS: Record<DemoButtonVariant, (props: Record<string, unknown>) => ReactElement> = {
  default: (p) => <DemoButton variant="default" {...p} />,
  outline: (p) => <DemoButton variant="outline" {...p} />,
};

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

function ButtonDemo({ spec, variant }: { spec: Spec; variant: DemoButtonVariant }) {
  const [idle, working, done] = spec.stages;
  const [status, setStatus] = useState<Stage>(idle);
  const [progress, setProgress] = useState(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const ticker = useRef<ReturnType<typeof setInterval>>(undefined);
  const clear = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    clearInterval(ticker.current);
  };
  useEffect(() => clear, []);

  // Clicking the button runs the whole job, as a real app would; the download also grows its progress while it runs.
  const run = () => {
    clear();
    setStatus(working);
    setProgress(0);
    if (spec.kind === "download") {
      const start = Date.now();
      ticker.current = setInterval(() => setProgress(Math.min(1, (Date.now() - start) / spec.workMs)), 80);
    }
    timers.current.push(
      setTimeout(() => {
        clearInterval(ticker.current);
        setProgress(1);
        setStatus(done);
      }, spec.workMs),
      setTimeout(() => setStatus(idle), spec.workMs + spec.doneMs),
    );
  };
  const set = (s: Stage) => {
    clear();
    setProgress(s === working ? 0.6 : 0);
    setStatus(s);
  };

  const Button = spec.Button;
  const extra = spec.kind === "download" ? { progress: status === working ? progress : undefined } : {};

  return (
    <div className="flex flex-col items-center gap-4" data-testid={`${spec.kind}-demo-${variant}`}>
      <div className="flex items-center justify-center" style={{ minHeight: 56 }}>
        <Button button={VARIANT_BUTTONS[variant]} status={status} onClick={run} {...extra}>
          {spec.label}
        </Button>
      </div>
      <div className="flex items-center gap-1.5" role="group" aria-label={`${variant} status`}>
        {spec.stages.map((s) => (
          <Chip key={s} active={status === s} onClick={() => set(s)}>
            {cap(s)}
          </Chip>
        ))}
      </div>
      <span className="text-xs" style={{ color: "var(--text-muted)" }}>{variant === "default" ? "Default variant" : "Outline variant"}</span>
    </div>
  );
}

function ButtonFrame({ spec }: { spec: Spec }) {
  return (
    <section
      data-testid={`${spec.kind}-button-section`}
      className="rounded-2xl"
      style={{ padding: 24, background: "var(--surface)", border: "1px solid var(--border-default)", color: "var(--text-primary)" }}
    >
      <h2 className="text-base font-semibold">{spec.title}</h2>
      <p className="text-sm mt-1" style={{ color: "var(--text-secondary)", maxWidth: 640 }}>{spec.description}</p>

      <div className="grid gap-8 mt-6" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))" }}>
        <ButtonDemo spec={spec} variant="default" />
        <ButtonDemo spec={spec} variant="outline" />
      </div>

      <h3 className="text-sm font-semibold mt-8">Use</h3>
      <pre
        className="text-xs mt-2 overflow-x-auto rounded-lg"
        style={{ padding: 16, background: "var(--surface-raised)", border: "1px solid var(--border-default)", color: "var(--text-primary)" }}
      >
        <code>{spec.code}</code>
      </pre>
      <ul className="text-xs mt-4 flex flex-col gap-1.5" style={{ color: "var(--text-secondary)", listStyle: "disc", paddingLeft: 18 }}>
        <li>Pass the design system Button as <code>button</code>. It needs to forward className, style, aria-* and data-* props to the DOM button; a ShadCN Button does.</li>
        {spec.notes.map((n) => (
          <li key={n}>{n}</li>
        ))}
      </ul>
    </section>
  );
}

// The content of the "Animated buttons" tab. The header and the tabs belong to Browser.
export function ButtonsPanel({ initial = "send" }: { initial?: Kind }) {
  const [kind, setKind] = useState<Kind>(initial);
  const [reduced, setReduced] = useState(false);
  useEffect(() => setReduced(prefersReducedMotion()), []);
  const spec = SPECS.find((s) => s.kind === kind)!;

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <div className="flex items-center justify-between shrink-0" style={{ paddingTop: 24 }}>
        <h1 className="text-xl font-semibold" style={{ color: "var(--text-primary)" }}>
          Animated buttons
          <span className="ml-3 text-sm font-normal tabular-nums" style={{ color: "var(--text-muted)" }}>{ANIMATED_BUTTON_COUNT} buttons</span>
        </h1>
      </div>

      <nav className="flex gap-1.5 shrink-0" style={{ paddingTop: 16 }} aria-label="Animated buttons">
        {SPECS.map((s) => (
          <Chip key={s.kind} active={kind === s.kind} onClick={() => setKind(s.kind)}>
            {s.label}
          </Chip>
        ))}
      </nav>

      <div className="custom-scroll flex-1 overflow-y-auto" style={{ paddingTop: 24, paddingBottom: 32 }}>
        {reduced && (
          <p className="text-xs mb-4" style={{ color: "var(--text-muted)" }}>
            Reduced motion is on in your system settings, so nothing flies: the label simply goes and the check appears.
          </p>
        )}
        <ButtonFrame key={kind} spec={spec} />
      </div>
    </div>
  );
}

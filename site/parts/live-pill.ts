import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "live-pill",
  name: "Live pill",
  kind: "Component",
  purpose: "Follows one job from start to finish in one small place, while people get on with something else.",
  behaviour:
    "Its outline is the progress. The line goes once round the edge as the work is done, and when it gets back it runs in and becomes the tick. If the job needs an answer, the pill grows to ask.",
  file: "registry/moonlit/live-pill.tsx",
  deps: ["lucide-react"],
  states: [
    { id: "working", label: "Working" },
    { id: "waiting", label: "Waiting for you" },
    { id: "failed", label: "Stopped" },
    { id: "unknown", label: "No end known" },
  ],
  checklist: [
    "The outline and the tick are one line: nothing is swapped for a picture of a tick",
    "Always as big as what it has to say; it changes size from wherever it is, at whatever speed it has",
    "A question holds the line where it had got to, in amber, and puts the buttons beside the words",
    "Once done it stays to be read, then draws in to a circle and goes; a pointer or the focus on it holds it",
    "Each stage is said aloud once. Numbers on the way are not",
    "With more inside, the pill is a button that opens it; Escape shuts it",
    "Out of sight, nothing runs",
    "Reduced motion: sizes, line and tick are simply there",
  ],
  keys: [
    ["Tab", "To the pill, then its buttons"],
    ["Enter · Space", "Open or shut what is inside"],
    ["Esc", "Shut it"],
  ],
  props: [
    ["status", "idle · working · waiting · done · failed", "Where the job is. Idle hides the pill"],
    ["value", "number, 0 to 1", "How far it has got. Leave it out if nobody knows"],
    ["label, detail", "string, ReactNode", "What it is doing, and a small changing fact"],
    ["icon", "ReactNode", "What kind of job it is"],
    ["note", "ReactNode", "The question, or a reason, on a line below"],
    ["actions", "ReactNode", "LivePillAction, one or two of them; `main` for the likely answer"],
    ["children, open, onOpenChange", "ReactNode, boolean", "More about the job, opened by pressing the pill"],
    ["linger, onGone", "number | null = 3600", "How long it stays once done, and when it has left"],
  ],
  motion: [
    ["Line", "follows the value and settles in about 400 ms"],
    ["Tick", "the line leaves the edge and draws the tick over 820 ms, starting slowly and ending slowly"],
    ["Size", "a spring with a pixel of give, about 460 ms"],
    ["Words", "rise 5 px into place over 400 ms when the stage changes; numbers change at once"],
    ["Reduced motion", "none of it"],
  ],
  rules: [
    "One job, one pill. Two jobs that matter equally belong in a list.",
    "Put it where it stays while pages change, such as the top of the app.",
    "Say what is happening in the label (“Sending the notes”) and what happened at the end (“Sent to 2,298 people”).",
    "Ask only when the job can’t go on without an answer.",
  ],
  usage: {
    imports: `import { Send } from "lucide-react";
import { LivePill, LivePillAction } from "@/components/moonlit/live-pill";`,
    code: `<LivePill
  status={job.status}
  value={job.sent / job.total}
  icon={<Send />}
  label={job.status === "done" ? "Sent to everyone" : "Sending the notes"}
  detail={job.status === "working" ? \`\${job.sent} of \${job.total}\` : undefined}
  note={job.status === "waiting" ? "Twelve addresses look wrong. Skip them?" : undefined}
  actions={job.status === "waiting" ? <LivePillAction main onClick={job.skip}>Skip them</LivePillAction> : undefined}
/>`,
  },
};

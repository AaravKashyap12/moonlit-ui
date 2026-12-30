import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "progress",
  name: "Progress",
  kind: "Component",
  purpose: "Shows measured work, or a wait with no known end.",
  behaviour: "An ink hairline fills on a spring and the figure counts with it; batch ticks take ink as it passes, and a tick is drawn only when the job is truly done.",
  file: "registry/moonlit/progress.tsx",
  deps: ["@base-ui/react", "motion"],
  states: [
    { id: "counted", label: "Counted" },
    { id: "ring", label: "Ring" },
    { id: "waiting", label: "Waiting" },
  ],
  checklist: [
    "role=progressbar with aria-valuemin, aria-valuemax and aria-valuenow from Base UI",
    "aria-valuetext reads the count: “1,240 of 4,000 sheets”",
    "value={null} is indeterminate: no aria-valuenow, a quiet gliding segment",
    "The completion tick appears only when value equals max, and is announced once",
    "A new value retargets the spring from where the fill is; nothing restarts",
    "Nothing animates on first render",
    "Reduced motion: the fill jumps, the waiting state is a still dotted rule",
  ],
  keys: [],
  props: [
    ["value", "number | null", "null means no known endpoint"],
    ["min, max", "number = 0, 100", ""],
    ["label", "ReactNode", "Or pass aria-label"],
    ["counter", "“count” | “percent” | “none”", "What the readout shows; default percent"],
    ["unit", "string", "Printed and read after the count, e.g. sheets"],
    ["batch", "number", "A tick every n units of value"],
    ["pendingLabel", "ReactNode", "Readout while value is null"],
    ["doneLabel", "string = “Complete”", "Announced politely at completion"],
    ["ProgressRing", "value, min, max, size = 20", "Compact form; needs aria-label or aria-labelledby"],
  ],
  motion: [
    ["Fill", "scaleX on a 2 px rule · spring k170 c26 (critically damped, no overshoot) · ~700 ms · keeps velocity when retargeted"],
    ["Going back", "spring k260 c32.5 · ~500 ms"],
    ["Count", "read off the line on every frame, so the two always agree"],
    ["Batch tick", "takes ink over the last 3 px of fill · opacity only"],
    ["Done tick", "drawn once as the fill lands · 640 ms · cubic-bezier(.5,0,.12,1), 200 ms in; fades 220 ms if the job restarts"],
    ["Waiting", "22% segment glides · 2.2 s linear, loops while waiting · ring arc turns in 1.5 s"],
    ["Readout swap", "out 220 ms (opacity, scale .985, 2 px blur) · in 400 ms · cubic-bezier(.2,.8,.12,1)"],
  ],
  rules: [
    "Set --moon-progress-ink to give the bar its own colour.",
    "Only pass value={max} when the work is really finished; the tick means done.",
    "Use null rather than a fake value when there is no estimate.",
    "Pick a batch that means something to people: 500 sheets, 10 files, one chapter.",
  ],
  usage: {
    imports: `import { Progress, ProgressRing } from "@/components/moonlit/progress";`,
    code: `<Progress
  label="Printing sheets"
  value={1240}
  max={4000}
  counter="count"
  unit="sheets"
  batch={500}
/>
<ProgressRing value={64} aria-label="Uploading masthead.pdf" />`,
  },
};

import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "meter",
  name: "Capacity meter",
  kind: "Component",
  purpose: "Shows how much of a fixed capacity is used, and by what.",
  behaviour: "One ink bar split into solid, dashed and hatched shares with bare paper for what is left; the shares are laid down left to right the first time it is seen.",
  file: "registry/moonlit/meter.tsx",
  deps: ["@base-ui/react", "@number-flow/react", "motion"],
  states: [
    { id: "storage", label: "Storage" },
    { id: "press", label: "Past the mark" },
  ],
  checklist: [
    "role=\"meter\" (Base UI Meter) with a spoken value: \"172.4 of 200 GB used\"",
    "A legend lists every share and what is left, in figures; texture is never the only cue",
    "\"used / capacity\" printed beside the label; the threshold is named in words, and passing it is said",
    "Shares past capacity are drawn in proportion and called out as over",
    "Textures are clipped, never stretched, at any width",
    "Reduced motion: no entrance, no travel; figures change in place",
  ],
  keys: [],
  props: [
    ["label", "ReactNode", "Names the meter"],
    ["segments", "{ label, value, pattern?: \"solid\" | \"dashed\" | \"hatched\" }[]", "Pattern defaults by position"],
    ["max", "number", "The capacity"],
    ["threshold", "{ value, label }", "A fine rule through the bar, named in the readout"],
    ["unit · format · locale", "string · Intl.NumberFormatOptions · locale", "Used for every figure"],
    ["remainingLabel", "string", "Default \"Free\""],
    ["entrance", "boolean", "Grow in the first time it is seen. Default true"],
  ],
  motion: [
    ["Entrance", "each share grows from its own start edge, 70 ms apart · 640 ms · cubic-bezier(.5,0,.12,1); once, when 60% in view"],
    ["New value", "boundaries move by clip-path · 520 ms · cubic-bezier(.2,.8,.12,1); interruptible"],
    ["Figures", "NumberFlow roll · 520 ms, with the boundaries"],
    ["Reduced motion", "still: no entrance, boundaries and figures change at once"],
  ],
  rules: [
    "Keep to three shares or fewer; group the rest as \"Other\".",
    "Use Progress for work moving toward done; use a meter for a level within a capacity.",
    "Always pass a unit, so the spoken value means something.",
  ],
  usage: {
    imports: `import { Meter } from "@/components/moonlit/meter";`,
    code: `<Meter
  label="Proof storage"
  max={200}
  unit="GB"
  format={{ maximumFractionDigits: 1 }}
  threshold={{ value: 180, label: "Warning level" }}
  segments={[
    { label: "Print-ready PDFs", value: 96.4, pattern: "solid" },
    { label: "Proof scans", value: 48.2, pattern: "dashed" },
    { label: "Archive", value: 27.8, pattern: "hatched" },
  ]}
/>`,
  },
};

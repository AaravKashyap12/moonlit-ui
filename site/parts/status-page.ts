import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "status-page",
  name: "Status page",
  kind: "Section",
  wide: true,
  purpose: "What works, what didn’t, and what that was to the person reading.",
  behaviour:
    "Under each time that something was wrong are the things they were doing then, each a mark, with the ones it touched standing up and an arch for how long each was held. The number is how many of theirs that was, and whether any was lost. Turn it over to see how it was for everybody.",
  file: "registry/moonlit/status-page.tsx",
  deps: ["@base-ui/react", "motion"],
  states: [
    { id: "well", label: "All well" },
    { id: "now", label: "Something is wrong now" },
    { id: "untouched", label: "Nothing touched them" },
    { id: "never", label: "Nothing was ever wrong" },
  ],
  checklist: [
    "Says first whether anything was lost",
    "While it is going on, says not to send it again",
    "Faults are named by what people saw, and not by what broke",
    "What went through is shown beside what didn’t",
    "“You were asleep” is an answer too",
  ],
  keys: [["← →", "You, or everybody"]],
  props: [
    ["parts", "{ name, ok }[]", "What there is, and whether it works"],
    ["faults", "StatusFault[]", "what, from, to, why, how many it touched, and what they were doing around it"],
    ["now, days, checked", "Date, number = 90, number", ""],
    ["locale", "string", ""],
  ],
  motion: [
    ["Everybody else", "comes up behind the marks · 620 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Reduced motion", "they are there"],
  ],
  rules: [
    "Keep it somewhere that doesn’t break when you do.",
    "Send yours for a while before and after as well, so that they can see what went right.",
  ],
  usage: {
    imports: `import { StatusPage } from "@/components/moonlit/status-page";`,
    code: `<StatusPage
  parts={[{ name: "Sending", ok: true }, { name: "Files", ok: true }]}
  faults={[{
    id: "1",
    what: "Letters went out slowly",
    from: new Date("2026-12-22T14:10"),
    to: new Date("2026-12-22T14:52"),
    why: "A queue filled up.",
    everybody: 41200,
    yours: [{ at: new Date("2026-12-22T14:16"), what: "a letter to Ines", went: new Date("2026-12-22T14:47") }],
  }]}
/>`,
  },
};

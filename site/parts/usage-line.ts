import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "usage-line",
  name: "Usage line",
  kind: "Component",
  purpose: "Says when your allowance will run out, and what would make it last.",
  behaviour:
    "The line so far is carried on at the pace it’s going, so where it meets the limit is a day and an hour, and the days without are there to see. Take hold of that end and pull it to when it has to last, and it switches on the fewest changes that would do it. Or switch one on yourself, and see the end move.",
  file: "registry/moonlit/usage-line.tsx",
  deps: ["@base-ui/react"],
  states: [
    { id: "short", label: "Runs out early" },
    { id: "lasts", label: "Lasts" },
    { id: "gone", label: "All used" },
    { id: "plain", label: "Nothing to change" },
    { id: "new", label: "Just begun" },
    { id: "long", label: "Long" },
    { id: "rtl", label: "Right to left" },
  ],
  checklist: [
    "The end is worked out from what goes in a day now, and not from the average, when you give it that",
    "Pulled, it finds the fewest changes that reach, and lets go to where they truly get to",
    "If nothing reaches that far, it says so",
    "Each change says how much longer it gives, with the others as they are",
    "Nothing under the sentence moves as it changes",
  ],
  keys: [
    ["Tab", "To the end, then the switches"],
    ["← →", "To the next end there is, sooner or later"],
    ["Space", "Switch a change on or off"],
  ],
  props: [
    ["from, until, now", "Date", "When it began, when it starts again, and the time"],
    ["used, limit", "number", "In whatever you count in"],
    ["so", "{ at, used }[]", "The line so far"],
    ["daily", "number", "What goes in a day now · the average so far"],
    ["changes", "{ id, label, saves }[]", "saves is how much less would go, from 0 to 1"],
    ["on, defaultOn, onChange", "string[]", "Ids of the changes that are on"],
    ["usageStops, toLast", "", "The working out, from usage-rules, without React"],
    ["words", "Partial<Words>", "Every word in it, and how days are written"],
  ],
  motion: [
    ["Held", "the end stays under the finger, frame for frame"],
    ["Let go, or switched", "goes to where it truly ends, slowing · about 500 ms"],
    ["Reduced motion", "at once"],
  ],
  rules: ["Only offer changes you can really make for them, and measure what each one saves.", "Save what’s on in onChange. It’s called as they pull, so wait for it to settle first."],
  usage: {
    imports: `import { UsageLine } from "@/components/moonlit/usage-line";`,
    code: `<UsageLine
  title="This week"
  from={monday} until={nextMonday} now={new Date()}
  used={1240} limit={2000} daily={360}
  changes={[
    { id: "quick", label: "Tidy notes with the quick model", saves: 0.22 },
    { id: "night", label: "Check the inbox hourly, not every 5 minutes", saves: 0.3 },
  ]}
  onChange={save}
/>`,
  },
};

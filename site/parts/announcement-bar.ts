import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "announcement-bar",
  name: "Announcement bar",
  kind: "Component",
  purpose: "Tells everybody that something will happen, when, and for how long.",
  behaviour:
    "The wait, the length and now itself are drawn to scale on one line, in the reader’s own hours. The words change by themselves when it begins and when it is over. Put the words away and the line stays.",
  file: "registry/moonlit/announcement-bar.tsx",
  deps: ["lucide-react"],
  wide: true,
  states: [
    { id: "before", label: "Before" },
    { id: "during", label: "While it lasts" },
    { id: "after", label: "Afterwards" },
    { id: "away", label: "Words put away" },
  ],
  checklist: [
    "The hours are the reader’s own, and it says so",
    "How long until it begins, and how long it lasts, are to scale on one line",
    "The words change by themselves when it begins, and again when it is over",
    "Put away, it is still a line that says how long is left; press it and the words come back",
    "Afterwards it goes by itself",
    "How long is left always has its words: ahead of now, or behind it when there is no more room ahead",
    "A screen reader hears the same in a sentence, and is told once when it begins and once when it ends",
    "Nothing jumps as the page loads: the hours come into room kept for them",
  ],
  keys: [
    ["Tab", "The link, then the button"],
    ["Enter · Space", "Put the words away, or bring them back"],
  ],
  props: [
    ["from, until", "Date | number | string", "When it begins and when it is over"],
    ["before, during, after", "ReactNode", "What to say, each in its own time"],
    ["action", "ReactNode", "One link or button after the words"],
    ["open, defaultOpen, onOpenChange", "boolean", "Whether the words are there"],
    ["since", "Date | number | string", "Where the line begins; otherwise when the page was opened"],
    ["linger", "number", "Minutes it stays when it is over; 60 if not given"],
    ["now", "Date | number | string", "Holds the clock still, for a test or a picture"],
    ["locale", "string", "How hours and days are written"],
  ],
  motion: [
    ["Words put away", "400 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Now", "moves on as each minute turns, with no show about it"],
    ["Reduced motion", "none of it"],
  ],
  rules: [
    "Give all three wordings. The last one, that it is over, is the one people wait for.",
    "Say what they can’t do, not what you are doing: “Orders wait until it is over”.",
    "Give the time with its zone, `2026-06-18T22:00+01:00`, and let the bar do the sum.",
    "One notice at a time. For news without a time, use Notifications.",
  ],
  usage: {
    imports: `import { AnnouncementBar } from "@/components/moonlit/announcement-bar";`,
    code: `<AnnouncementBar
  from="2026-06-18T22:00+01:00"
  until="2026-06-19T01:00+01:00"
  before="We are moving the shop tonight. You can’t order while we do."
  during="We are moving the shop. Orders wait until it is over."
  after="The shop is open again."
  action={<a href="/why">Why</a>}
/>`,
  },
};

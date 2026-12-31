import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "call-to-action",
  name: "Call to action",
  kind: "Section",
  wide: true,
  purpose: "The end of a page: what somebody could have by a certain minute today.",
  behaviour:
    "It reads the reader’s own clock and works it out: start now and it’s sent by 14:31, with what happens at each minute on the way. Choose tomorrow and every time turns over to the morning, and the button puts it in their calendar.",
  file: "registry/moonlit/call-to-action.tsx",
  deps: ["@base-ui/react", "@number-flow/react", "class-variance-authority", "lucide-react", "motion"],
  states: [
    { id: "now", label: "Now" },
    { id: "live", label: "Your own clock" },
  ],
  checklist: [
    "The time is the reader’s own, told once a minute and never guessed on the server",
    "Before the clock is known it says how many minutes, so there is always a sentence to read",
    "Tomorrow saves a plain calendar file, with no account and nothing sent anywhere",
    "Minutes run along on a wide screen and down on a narrow one",
  ],
  keys: [["← →", "Now or tomorrow"]],
  props: [
    ["steps", "{ after, label, text?, picture? }[]", "after is minutes from the start. A picture is a few lines of your product"],
    ["done", "string = \"it’s sent\"", "What will have happened by the last step"],
    ["action", "{ label, href }", "The button for now"],
    ["tomorrowAt", "number = 9", "The hour that tomorrow means"],
    ["reminder", "{ title, url? }", "What the calendar entry says"],
    ["now", "Date", "Fix the time, for a picture or a test"],
  ],
  motion: [
    ["The line", "is drawn along the minutes the first time it is seen · about 1.3 s, and each step arrives as it gets there"],
    ["Times", "digits turn over · 620 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Reduced motion", "everything is there at once"],
  ],
  rules: [
    "The minutes must be true. Time somebody who has never used it, and use that.",
    "Three to five steps, each something the reader will have, not something they must do.",
  ],
  usage: {
    imports: `import { CallToAction } from "@/components/moonlit/call-to-action";`,
    code: `<CallToAction
  done="you're live"
  action={{ label: "Start now", href: "/start" }}
  reminder={{ title: "Set up my shop", url: "https://company.com/start" }}
  steps={[
    { after: 0, label: "You're in" },
    { after: 4, label: "Your things are here" },
    { after: 12, label: "The shop is open" },
  ]}
/>`,
  },
};

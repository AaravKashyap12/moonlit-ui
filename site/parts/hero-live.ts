import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "hero-live",
  name: "Hero with a live app",
  kind: "Section",
  wide: true,
  purpose: "The top of a page: a headline whose words work the product under it.",
  behaviour:
    "Each phrase of the headline is a button, and the app beneath does what it says. Work the app instead and the headline follows. It plays through once by itself the first time it is seen, with a line under each phrase to show how long is left; touch anything and it is yours.",
  file: "registry/moonlit/hero-live.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react", "motion"],
  states: [
    { id: "live", label: "Playing" },
    { id: "still", label: "By hand" },
  ],
  checklist: [
    "One heading for a screen reader, with a pressed state on the phrase in hand",
    "Plays only while it is on screen, once, and stops at the first touch, key or press of Pause",
    "The app is one element that changes, not three pictures, so things move instead of swapping",
    "The shop in it works: it finds the smallest box by trying, and says what the next size down would leave out",
    "Press a pot on the shelf and it is in the order; one more while it’s packed goes straight in, and the box grows if it has to",
    "Reduced motion: nothing plays by itself; the words still work",
  ],
  keys: [
    ["Tab", "From phrase to phrase, then into the app"],
    ["Enter · Space", "Make the app do it"],
  ],
  props: [
    ["words", "string[]", "The headline, a phrase to a step"],
    ["heading", "h1 · h2 · h3 = h1", "The level of the headline. h1, because it opens a page"],
    ["children", "(step, go) => ReactNode", "Your app, drawn for the step in hand. Call go(step) from inside it"],
    ["sub, actions", "ReactNode, { label, href }[]", "The line under the headline, and the links. The first is the one that matters, and only it is solid"],
    ["play, stay", "boolean = true, number = 3800", "Play through once, and how long to stay on each step in ms"],
    ["onStepChange", "(step) => void", "The step it has gone to"],
  ],
  motion: [
    ["The line under a phrase", "fills over the time the step stays · linear"],
    ["The pots", "hop to where they’re wanted, one after another · 860 ms each, 130 ms apart"],
    ["The box", "comes up from flat in 520 ms; shut, its front rises, its flaps come over, and then the tape and the address"],
    ["Reduced motion", "each step is in place at once"],
  ],
  rules: [
    "Use verbs, and make each one true: the app must visibly do what the phrase says.",
    "Show real things being done, not a picture of a screen. If the words could stand over somebody else’s app, it’s the wrong app.",
    "Two to four phrases. Keep each to three words.",
    "Give your app a steady height, so the page below never moves.",
  ],
  usage: {
    imports: `import { HeroLive } from "@/components/moonlit/hero-live";`,
    code: `<HeroLive
  words={["Plan it.", "Build it.", "Ship it."]}
  sub="One place for the whole job."
  actions={[{ label: "Start for free", href: "/start" }]}
>
  {(step, go) => <YourApp step={step} onShipped={() => go(2)} />}
</HeroLive>`,
  },
};

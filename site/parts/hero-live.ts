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
  deps: ["@base-ui/react", "@number-flow/react", "class-variance-authority", "lucide-react", "motion"],
  states: [
    { id: "live", label: "Playing" },
    { id: "still", label: "By hand" },
  ],
  checklist: [
    "One heading for a screen reader, with a pressed state on the phrase in hand",
    "Plays only while it is on screen, once, and stops at the first touch, key or press of Pause",
    "The app is one element that changes, not three pictures, so things move instead of swapping",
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
    ["sub, actions", "ReactNode, { label, href }[]", "The line under the headline, and the links. The first is the main one"],
    ["play, stay", "boolean = true, number = 3800", "Play through once, and how long to stay on each step in ms"],
    ["onStepChange", "(step) => void", "The step it has gone to"],
  ],
  motion: [
    ["The line under a phrase", "fills over the time the step stays · linear"],
    ["Words put right", "struck out in 420 ms, and the new ones arrive after 320 ms"],
    ["Checks", "tick one after another · 420 ms apart"],
    ["Reduced motion", "each step is in place at once"],
  ],
  rules: [
    "Use verbs, and make each one true: the app must visibly do what the phrase says.",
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

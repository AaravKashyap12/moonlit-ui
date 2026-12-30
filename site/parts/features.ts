import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "features",
  name: "Features you can take away",
  kind: "Section",
  wide: true,
  purpose: "What a product does, as switches on one working thing.",
  behaviour:
    "Every feature is a switch, and they all work on the same badly typed table. It is put right one feature at a time as you arrive, and then the switches are yours: take away “Puts it in order” and the rows go back to where they were typed. You find out what a feature does by going without it.",
  file: "registry/moonlit/features.tsx",
  deps: ["@base-ui/react", "motion"],
  states: [
    { id: "play", label: "Playing" },
    { id: "all", label: "All on" },
    { id: "none", label: "All off" },
  ],
  checklist: [
    "Real switches with their names and what they do, in any combination",
    "Turns them on once, when it is first seen, and stops the moment somebody touches one",
    "What is hidden from the eye is hidden from a screen reader too",
    "Reduced motion: everything is on from the start, and nothing travels",
  ],
  keys: [["Space", "Turn a feature on or off"]],
  props: [
    ["features", "{ id, name, text }[]", "What the switches say"],
    ["children", "(on) => ReactNode", "The thing they work on. on is { [id]: boolean }"],
    ["title, sub", "ReactNode", ""],
    ["play", "boolean = true", "Turn them on one by one the first time it is seen"],
    ["on, defaultOn, onOnChange", "string[]", "Which are on, by id"],
  ],
  motion: [
    ["One feature to the next", "900 ms apart, once"],
    ["Rows", "travel to their places · 700 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Bars", "760 ms, and their column opens with them"],
    ["Reduced motion", "nothing plays and nothing travels"],
  ],
  rules: [
    "Three to six features, each with one plain effect somebody can see.",
    "Every combination has to make sense, because people will try them all.",
    "Use one thing your reader has made themselves, on a bad day.",
  ],
  usage: {
    imports: `import { Features } from "@/components/moonlit/features";`,
    code: `<Features
  title="Take one away"
  features={[
    { id: "spell", name: "Checks the spelling", text: "As you go." },
    { id: "plain", name: "Makes it plainer", text: "Shorter words, shorter lines." },
  ]}
>
  {(on) => <YourPage spell={on.spell} plain={on.plain} />}
</Features>`,
  },
};

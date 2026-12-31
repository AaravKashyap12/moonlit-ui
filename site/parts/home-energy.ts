import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "home-energy",
  name: "What your home uses",
  kind: "Section",
  wide: true,
  purpose: "A week of power, and the part of it that is never turned off.",
  behaviour:
    "The week is drawn standing on its floor: what is on day and night, whether anybody is there or not. The floor is made of the things it is made of, with what each one costs in a year. Turn one off and the whole week comes down by so much, and a dashed line stays where the floor was.",
  file: "registry/moonlit/home-energy.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "motion"],
  states: [
    { id: "was", label: "As it is" },
    { id: "off", label: "Without what can be off" },
    { id: "lost", label: "Some of it not found" },
  ],
  checklist: [
    "Finds the floor from the week itself, so what nobody has named is shown as well",
    "What has to be on is paler, and has no switch",
    "Everything is priced for a year, because a watt means nothing to anybody",
    "Tall things run off the top, so that the floor can be seen, and the key says how high they went",
    "Point at any half hour to hear how much of it was for something",
  ],
  keys: [
    ["← →", "Half an hour, on the picture"],
    ["Page up · Page down", "A day"],
    ["Space", "Turn something off, or on"],
  ],
  props: [
    ["week", "number[]", "Watts in each of 336 half hours"],
    ["always", "AlwaysOn[]", "id, name, watts, note, and must if it has to be on"],
    ["price", "number = 0.26", "Of one unit"],
    ["ceiling", "number = 1300", "Watts above this run off the top"],
    ["from", "Date", "The Monday"],
    ["onChange", "(off: string[]) => void", ""],
    ["currency, locale", "string", ""],
  ],
  motion: [
    ["The floor", "sinks a layer at a time, and the week comes down on it · 1.1 s · quartic out"],
    ["Reduced motion", "it is down"],
  ],
  rules: [
    "Get the watts by switching each one off for half an hour, and looking.",
    "Don’t add the shower and the oven. They are not what this is about.",
  ],
  usage: {
    imports: `import { HomeEnergy } from "@/components/moonlit/home-energy";`,
    code: `<HomeEnergy
  week={halfHours}
  price={0.26}
  always={[
    { id: "fridge", name: "Fridge", watts: 34, must: true },
    { id: "freezer", name: "Old freezer in the garage", watts: 71, note: "There are some peas in it" },
    { id: "rail", name: "Heated towel rail", watts: 58 },
  ]}
/>`,
  },
};

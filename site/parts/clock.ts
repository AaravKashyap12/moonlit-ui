import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "clock",
  name: "Clock",
  kind: "Component",
  purpose: "The time somewhere, on an engraved face whose lines swell where the hands are.",
  behaviour:
    "No hands are drawn. The face is ruled with level lines, and they are thicker where a hand is, so the hand moves and the lines stay. Each face has the light of its own place: blue by day, dark by night, with tonight’s moon in the middle.",
  file: "registry/moonlit/clock.tsx",
  deps: [],
  states: [
    { id: "cities", label: "Four cities, now" },
    { id: "june", label: "An evening in June" },
    { id: "one", label: "One" },
  ],
  checklist: [
    "When the hands come together the hour hand goes a tone darker under the other, so there are always two to be seen",
    "Read out as the place and the time. Nothing is announced as it ticks",
    "The time in figures underneath, the reader’s way, and how far ahead or behind them it is",
    "Any number on a page share one WebGL context",
    "Drawn once a second while it is on screen, and not at all when it is not",
    "The same on a server and in a browser: the time is put in once the page is alive",
    "Reduced motion: the second hand steps without a bounce. Without WebGL: plain hands",
  ],
  keys: [],
  props: [
    ["timeZone", "string", "\"Asia/Tokyo\". The reader’s own when left out"],
    ["label", "string", "What is under it"],
    ["at", "Date | string | number", "The moment to show. Now, and it keeps up, when left out"],
    ["seconds", "boolean = true", "The second hand"],
    ["figures", "boolean = true", "The time in figures, and the difference"],
    ["daylight", "[number, number] = [6.5, 18.5]", "When it gets light and dark there, in hours"],
    ["locale", "string", "How the time is written. The reader’s own when left out"],
  ],
  motion: [
    ["Each second", "the hand passes its mark and comes back · 260 ms"],
    ["Reduced motion", "it steps"],
  ],
  rules: [
    "At least 96 px across, or the lines run together.",
    "For a time people have to read exactly, keep the figures on.",
    "To compare many places at once use Globe; to find a time for a call use Hours.",
  ],
  usage: {
    imports: `import { Clock } from "@/components/moonlit/clock";`,
    code: `<Clock label="Osaka" timeZone="Asia/Tokyo" />`,
  },
};

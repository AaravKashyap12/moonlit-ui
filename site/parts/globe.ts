import type { Part } from "./types";

export const part: Part = {
  id: "globe",
  name: "Globe",
  purpose: "The Earth as the sun is lighting it now, with your places on it and who is awake.",
  behaviour:
    "The day is where it really is day, and on the dark side the cities are lit. Move the time and night crosses your places, with their own clocks. Turn it by hand and it runs on a little; press a place and it comes round to you.",
  file: "registry/moonlit/globe.tsx",
  deps: ["lucide-react"],
  states: [
    { id: "team", label: "A team, now" },
    { id: "dusk", label: "An evening in June" },
    { id: "bare", label: "On its own" },
  ],
  checklist: [
    "The sun’s place is worked out from the date and time, to within a fraction of a degree",
    "Every place is a button with its name and its own time. Tab goes round them, and the globe turns to each",
    "Arrow keys turn it; the time is an ordinary slider, in quarter hours",
    "Names keep out of each other’s way, and show when you point at them if there is no room",
    "It keeps up with the clock, and is drawn only when something changes",
    "Nothing is downloaded: the coastline is in the file, about 3,700 letters",
    "Reduced motion: it goes straight to a place. Without WebGL: a plain globe, with the places on it",
  ],
  keys: [
    ["→ ← ↑ ↓", "Turn it, with the globe focused"],
    ["Tab", "Place to place, even on the far side: it comes round. In Safari, Option and Tab"],
    ["Enter", "Choose a place, or let it go"],
    ["→ ←", "On the slider: fifteen minutes"],
  ],
  props: [
    ["label", "string", "What it shows"],
    ["places", "{ name, lat, lon, timeZone? }[]", "What is marked. timeZone gives a place its clock"],
    ["links", "[from, to][]", "Lines between places, by their position in the list"],
    ["defaultView", "{ lat, lon }", "What faces you to begin with"],
    ["at", "Date | string | number", "The moment to light it for. Now, and it keeps up, when left out"],
    ["time", "boolean = true", "The slider and the words"],
    ["hours, state", "[number, number] = [8, 22], string = \"awake\"", "Who counts: [9, 18] and \"at work\", say"],
    ["onPlaceChange", "(index | null) => void", "A place was chosen, or let go"],
    ["ref", "{ turnTo({ lat, lon }) }", "Turn it from outside"],
    ["sunAt", "(date) => { lat, lon }", "Where the sun is overhead"],
  ],
  motion: [
    ["First seen", "comes round about a fifth of a turn and stops · about 900 ms"],
    ["To a place", "about 800 ms, quick off the mark and slow to rest"],
    ["Turned by hand", "one to one, then runs on for up to two seconds"],
    ["Reduced motion", "no travelling"],
  ],
  rules: [
    "Up to eight places have room for their names.",
    "Give each place its timeZone, or nothing can be said about who is awake.",
    "To plan a meeting across time zones use Hours; to compare numbers by country use a map.",
    "The sea stays blue in any theme. The lines are --moon-globe-link over it, and --moon-globe-link-clear where they rise past its edge: set either in className.",
  ],
  usage: {
    imports: `import { Globe } from "@/components/moonlit/globe";`,
    code: `<Globe
  label="Where our team is"
  places={[
    { name: "Lisbon", lat: 38.7, lon: -9.1, timeZone: "Europe/Lisbon" },
    { name: "Osaka", lat: 34.7, lon: 135.5, timeZone: "Asia/Tokyo" },
  ]}
  links={[[0, 1]]}
/>`,
  },
};

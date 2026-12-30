import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "weather",
  name: "Weather",
  kind: "Component",
  purpose: "A day's forecast as a small landscape you can drag through, hour by hour.",
  behaviour:
    "The sun crosses the hill between the times it really rises and sets, and the moon is in tonight's phase. Cloud thickens the lines of the sky, wind leans on the rain and the tree, snow settles. A hare sits on the hill, and goes under the tree when it rains.",
  file: "registry/moonlit/weather.tsx",
  deps: ["lucide-react"],
  states: [
    { id: "turning", label: "Rain, then snow" },
    { id: "wet", label: "A wet day" },
    { id: "night", label: "A clear night" },
  ],
  checklist: [
    "The hours are one slider: arrow keys an hour, Page Up and Page Down six, Home and End the ends",
    "Each hour is read out in full: the time, the temperature, what falls and the wind",
    "A sentence says what is coming next: \"Rain from 22:00.\", \"Dry by 04:00.\"",
    "The moon's phase and the paths of sun and moon come from the dates you give",
    "Times are written the reader's way, in the time zone of the place",
    "It moves only while there is weather to move and it is on screen. A still, clear hour is drawn once",
    "Reduced motion: each hour is a still picture. Without WebGL: a plain sky, and everything else works",
  ],
  keys: [
    ["→ ←", "The next · last hour"],
    ["Page Up · Page Down", "Six hours"],
    ["Home · End", "Now · the last hour there is"],
  ],
  props: [
    ["place", "string", "The name of the place"],
    ["hours", "{ at, temp, cloud?, rain?, wind?, snow?, fog? }[]", "The hours ahead, in order. cloud is 0 to 1, rain in millimetres, wind in km/h"],
    ["sunrise, sunset", "Date | string | number", "For the sun's path. The day doesn't matter, only the time"],
    ["unit", "\"C\" | \"F\"", "What your temperatures are in"],
    ["locale, timeZone", "string", "How times are written, and where. The reader's own when left out"],
    ["lying", "number = 0", "Snow on the ground already, 0 to 1"],
    ["onHourChange", "(index) => void", "The hour being looked at"],
  ],
  motion: [
    ["Between hours", "a critically damped spring, so the sun follows your hand and settles"],
    ["Rain, snow, cloud", "thirty frames a second; speed and slant come from the wind"],
    ["The hare", "three hops to the tree in 800 ms; an ear every few seconds"],
    ["Reduced motion", "nothing moves"],
  ],
  rules: [
    "Give it real numbers. The picture is only as honest as they are.",
    "Twelve to twenty-four hours read best.",
    "It is wide enough at 280 px; below that use a line of text.",
  ],
  usage: {
    imports: `import { Weather } from "@/components/moonlit/weather";`,
    code: `<Weather
  place="Ferrow"
  hours={forecast.map((h) => ({ at: h.time, temp: h.temperature, cloud: h.cloud / 100, rain: h.rain, wind: h.wind }))}
  sunrise={today.sunrise}
  sunset={today.sunset}
/>`,
  },
};

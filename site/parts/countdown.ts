import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "countdown",
  name: "Countdown",
  kind: "Component",
  purpose: "Counts down to a day with a picture that is engraved a line at a time, and finished when it comes.",
  behaviour:
    "The picture is cut from the top in level lines, thick where it is dark. How many have been cut is how much of the wait is over, so there is a little more to see every day. When the moment comes the last line is finished and the picture is printed in its own colours.",
  file: "registry/moonlit/countdown.tsx",
  deps: [],
  states: [
    { id: "days", label: "Eleven days" },
    { id: "last", label: "The last few seconds" },
    { id: "over", label: "The day itself" },
  ],
  checklist: [
    "Any picture. Yours is engraved in the browser",
    "Days, hours, minutes and seconds in figures, and when the next line begins",
    "The figures are a timer that is not read out every second. The end is announced once",
    "Changes once a second, and only on screen. The tool moves when there is a pixel to move by",
    "By night the lines are the light parts, so the picture is the right way round",
    "Reduced motion: the lines are simply there, and so is the colour",
  ],
  keys: [],
  props: [
    ["to, from", "Date | string | number", "The moment it is for, and when the counting began"],
    ["src, alt, width, height", "string, string, number, number", "The picture. The words are said when it is finished"],
    ["label", "string", "What is being waited for: \"Until we fly\""],
    ["done", "ReactNode = \"It is here.\"", "What to say when it is over"],
    ["onDone", "() => void", "The moment has come while somebody was looking"],
    ["lines", "number = 84", "How many lines the picture is cut in"],
    ["at", "Date | string | number", "The moment to show. The present when left out"],
  ],
  motion: [
    ["When first seen", "the lines cut so far, in 1500 ms"],
    ["The end", "the colour comes down over the picture in 1800 ms"],
    ["Reduced motion", "none of these"],
  ],
  rules: [
    "Put the thing people are waiting for low in the picture. The sky comes first.",
    "The picture is in the page from the start, so somebody who looks for it will find it.",
    "Give from the day you announced it, not the day somebody arrives.",
  ],
  usage: {
    imports: `import { Countdown } from "@/components/moonlit/countdown";`,
    code: `<Countdown
  label="Until we fly"
  from="2027-03-01" to="2027-04-02T06:00:00Z"
  src="/balloon.avif" alt="A hot-air balloon over a valley" width={1500} height={1000}
/>`,
  },
};

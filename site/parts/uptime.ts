import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "uptime",
  name: "Uptime bars",
  kind: "Component",
  purpose: "Shows how each service has been, a bar a day, and opens any day into its hours.",
  behaviour:
    "Press a day and it widens into its 24 hours in every service at once, while the days beside it draw in. The red bar closes down to the minutes it was about, and what failed together lines up.",
  file: "registry/moonlit/uptime.tsx",
  deps: ["@number-flow/react", "motion"],
  states: [
    { id: "days", label: "Ninety days" },
    { id: "open", label: "A day open" },
    { id: "one", label: "One service" },
  ],
  checklist: [
    "Worked out from a list of incidents with a start and an end; the days, minutes and percentages are not yours to add up",
    "The day opens in all services together, so a shared cause shows as one column",
    "Under the bars are the latest troubles, each a way into its day, so nothing jumps when one opens",
    "Arrow keys read the days; with a day open they go through its hours, and on past midnight",
    "What happened is written in words under the bars, with times; colour is never the only sign",
    "An incident past midnight is split between its days; one with no end is still going on",
    "A narrow box shows as many of the latest days as can be told apart",
    "Reduced motion: the day is simply open",
  ],
  keys: [
    ["← →", "Day by day; in an open day, a quarter of an hour"],
    ["Page Up / Down", "A week; in an open day, the day before or after"],
    ["Enter / Space", "Open or close the day"],
    ["Home / End", "First day, today"],
    ["Esc", "Close the day"],
  ],
  props: [
    ["services", "UptimeService[]", "id, name, incidents (start, end, kind, note)"],
    ["end", "string = today", "The last day, as 2026-12-30"],
    ["days", "number = 90", "How many"],
    ["openDay / defaultOpenDay / onOpenDayChange", "string | null", "The day that is open"],
    ["label", "string", "Names the figure"],
  ],
  motion: [
    ["Laid down", "left to right, 900 ms, rows 70 ms apart, once, when first seen"],
    ["Opening", "the day widens and its neighbours draw in together on a spring (k150 c24, about 600 ms); going to another day slides the opening along"],
    ["Percentages", "roll to that day’s figure and back"],
    ["The rule", "there in 90 ms, lets go over 440 ms"],
  ],
  rules: [
    "Say what is true now in words above it. The bars are the history.",
    "Write the note for the people who were affected, not for the people who fixed it.",
    "Times are UTC; say so near by if your readers are not used to it.",
  ],
  usage: {
    imports: `import { Uptime } from "@/components/moonlit/uptime";`,
    code: `<Uptime
  end="2026-12-30"
  services={[
    {
      id: "api",
      name: "API",
      incidents: [
        { start: "2026-12-08T14:05Z", end: "2026-12-08T17:20Z", kind: "down", note: "A certificate ran out" },
      ],
    },
    { id: "web", name: "Website" },
  ]}
/>`,
  },
};

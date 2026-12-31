import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "footer",
  name: "Footer",
  kind: "Section",
  wide: true,
  purpose: "The foot of a site: the links, and whether anyone is there to answer.",
  behaviour:
    "It says what time it is where you work and what you are doing, and along the bottom is your street at that hour: smoke at breakfast, windows dark by midnight, and one house lit while somebody is at work. Take hold of the day and run it along, and the sun and the moon come with you, to find an hour that suits you both.",
  file: "registry/moonlit/footer.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react"],
  states: [
    { id: "now", label: "Now" },
    { id: "night", label: "At night" },
    { id: "day", label: "By day" },
  ],
  checklist: [
    "The time is told in the page, never guessed on the server, so the two can’t disagree",
    "Knows weekends, summer time and the next hour somebody will be in",
    "The day is a slider: arrow keys move it by a quarter of an hour, and both times are said aloud",
    "The picture is still unless something changes: once a minute, or under your hand",
    "The moon is at tonight’s real phase",
  ],
  keys: [
    ["← →", "A quarter of an hour back or on"],
    ["Page Up · Page Down", "Three hours"],
    ["Home · End", "One midnight · the next"],
  ],
  props: [
    ["place", "{ city, timeZone, opens?, closes?, days? }", "Where you work, and when. timeZone is a name such as Europe/Lisbon"],
    ["contact", "{ label, href }", "The button beside the hour"],
    ["columns, legal", "{ title, links }[], { label, href }[]", "The links"],
    ["name, mark", "string, ReactNode", ""],
    ["themes", "boolean = true", "Show the light and dark switch"],
    ["now", "Date", "Fix the time, for a picture or a test"],
    ["Street", "hour, open?, moon?", "The picture by itself, from the same install"],
  ],
  motion: [
    ["The street", "1400 ms to a new hour, 260 ms behind a hand, quick at first and slow to settle"],
    ["Reduced motion", "the street changes at once"],
  ],
  rules: [
    "Be truthful about the hours. The point is that people can rely on them.",
    "Three columns of up to five links. More belongs on a page of its own.",
  ],
  usage: {
    imports: `import { Footer } from "@/components/moonlit/footer";`,
    code: `<Footer
  name="Fieldnotes"
  place={{ city: "Lisbon", timeZone: "Europe/Lisbon", opens: 9, closes: 18 }}
  contact={{ label: "Write to us", href: "mailto:hello@company.com" }}
  columns={columns}
/>`,
  },
};

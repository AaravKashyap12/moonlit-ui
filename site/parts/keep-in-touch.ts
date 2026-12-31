import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "keep-in-touch",
  name: "Keep in touch",
  kind: "Section",
  wide: true,
  purpose: "Who somebody hasn’t spoken to for longer than the two of them usually leave it.",
  behaviour:
    "Each person is a thread through the year, tied at every time you spoke. It sags between the knots, and the end since the last hangs loose, lower the later it is by their own measure and not by anybody else’s. Say you have spoken, and the end is picked up and tied to today.",
  file: "registry/moonlit/keep-in-touch.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react", "motion"],
  states: [
    { id: "quiet", label: "Three have gone quiet" },
    { id: "well", label: "Nobody has" },
  ],
  checklist: [
    "Two months is nothing for one friend and a long time for another: each is measured against themselves",
    "Whoever is most overdue is at the top, and stays there when you say you’ve spoken",
    "A slip can be put right from the same button",
    "Point at a knot for the day, and what the last time was about",
    "Each thread is told in a sentence to anybody listening",
  ],
  keys: [
    ["Tab", "From one person to the next"],
    ["Enter · Space", "You’ve spoken, or you haven’t after all"],
  ],
  props: [
    ["people", "Friend[]", "id, name, who, picture, every day you spoke, and what it was about"],
    ["patience", "number = 1.6", "How many times longer than usual is quiet"],
    ["onSpoke", "(friend, spoke) => void", ""],
    ["now, locale", "Date, string", ""],
  ],
  motion: [
    ["The loose end", "is picked up, goes a little past, and comes to rest · a spring, 170 and 9.5"],
    ["Reduced motion", "it is tied"],
  ],
  rules: [
    "Never send anything for them. The whole of it is to make somebody ring.",
    "Leave out people they have chosen not to speak to. Ask, don’t guess.",
  ],
  usage: {
    imports: `import { KeepInTouch } from "@/components/moonlit/keep-in-touch";`,
    code: `<KeepInTouch
  now={new Date()}
  people={[
    { id: "1", name: "Marek", who: "From the old office", spoke: ["2026-08-30", "2026-09-14", "2026-10-02", "2026-10-23"], about: "a chair to give away" },
    { id: "2", name: "Aunt Vera", who: "Writes letters", spoke: ["2026-03-01", "2026-06-02", "2026-11-26"] },
  ]}
  onSpoke={(friend) => remember(friend.id)}
/>`,
  },
};

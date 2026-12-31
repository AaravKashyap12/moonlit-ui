import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "pull-to-refresh",
  name: "Pull to refresh",
  kind: "Component",
  purpose: "Fetches what is new when the list is pulled down, and says first whether there is anything.",
  behaviour:
    "While you pull, a small row is drawn for each new thing and the number is said. With nothing new it says so and doesn’t load. Afterwards a line is left where you had read to.",
  file: "registry/moonlit/pull-to-refresh.tsx",
  deps: ["lucide-react"],
  states: [
    { id: "pulled", label: "Just pulled" },
    { id: "some", label: "Three waiting" },
    { id: "none", label: "Nothing new" },
  ],
  checklist: [
    "Asks how many before it fetches them, so a pull for nothing costs nothing",
    "Says what letting go will do: “Let go for 3 new notes”",
    "The line stands between the new and what had been read, and stays while you scroll",
    "Pulls with a mouse as well as a finger, and only from the very top",
    "Without pulling: Tab into the list, and there is a button",
    "The page behind doesn’t move, and the browser’s own refresh doesn’t start",
    "How many came is said aloud",
    "Reduced motion: the band is there or not there",
  ],
  keys: [
    ["Tab", "Into the list, then to “Look for new ones”"],
    ["Enter", "Look, and fetch them if there are any"],
  ],
  props: [
    ["check", "() => number | Promise<number>", "How many are new. Asked at the start of a pull, and again after 15 s"],
    ["onRefresh", "() => Promise<void>", "Fetch them and put them at the top"],
    ["words", "[one, many]", "What they are called: [\"new letter\", \"new letters\"]"],
    ["lineLabel", "string = \"You had read to here\"", "Said at the line"],
    ["unread", "number", "How many at the top are new as it opens; the line is there from the start"],
    ["row", "string = \"li, [data-row]\"", "What counts as one row"],
    ["children", "ReactNode", "The list. This is what scrolls, so give it a height"],
  ],
  motion: [
    ["Pull", "follows the hand, and gives less the further it goes; less again with nothing new"],
    ["Let go", "settles in about 300 ms"],
    ["Fetching", "the small rows breathe, 90 ms apart"],
    ["Line", "comes 260 ms after the new rows, over 520 ms"],
    ["Reduced motion", "none of it"],
  ],
  rules: [
    "Make check cheap: a number, not the list.",
    "Put new things in without moving what is being read, if the list isn’t at the top.",
    "Say what they are: “3 new letters”, not “3 items”.",
    "If things arrive by themselves, you don’t need this.",
  ],
  usage: {
    imports: `import { PullToRefresh } from "@/components/moonlit/pull-to-refresh";`,
    code: `<PullToRefresh
  className="h-dvh"
  check={() => countSince(letters[0].id)}
  onRefresh={loadNew}
  words={["new letter", "new letters"]}
>
  <ul>
    {letters.map((l) => <li key={l.id}>{l.about}</li>)}
  </ul>
</PullToRefresh>`,
  },
};

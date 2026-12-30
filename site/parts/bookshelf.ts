import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "bookshelf",
  name: "Unread books",
  kind: "Section",
  wide: true,
  purpose: "The books somebody owns and hasn't read, and the month they would have read them all.",
  behaviour:
    "They stand on the shelf in the order they would be read, each spine as thick as the book, with the years marked along the edge where they would come. Slide the pages you read in a night, and the years move along. Pick one out to read it next or give it away, and the rest close up. If you buy faster than you read, it says so.",
  file: "registry/moonlit/bookshelf.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react", "motion"],
  states: [
    { id: "was", label: "As it stands" },
    { id: "given", label: "The oldest given away" },
    { id: "few", label: "Six books" },
  ],
  checklist: [
    "A month in plain words, which counts its way there",
    "Doesn't pretend: at two books a month the shelf never empties",
    "Drawn from the title and the pages alone, and a book looks the same every time",
    "Every spine is a button, and says when you'd finish it",
    "Any number of books, on as many shelves as they need",
  ],
  keys: [
    ["← →", "Along the shelf, or a page more or less"],
    ["Home · End", "The first book, the last"],
    ["Enter · Space", "Pick one out, or put it back"],
  ],
  props: [
    ["books", "Book[]", "id, title, pages, since, cloth, in the order they mean to read them"],
    ["defaultPace", "number = 18", "Pages a night"],
    ["buys", "number = 2", "How many come home in a month"],
    ["years", "number = 5", "What has waited this long is offered to be given away"],
    ["onChange", "({ order, given, pace }) => void", ""],
    ["now, locale", "Date, string", ""],
  ],
  motion: [
    ["A book", "is lifted out · 330 ms"],
    ["The rest", "close up from where they stood · 620 ms · cubic-bezier(.2,.8,.12,1)"],
    ["The years", "slide along the edge, and keep up with a hand"],
    ["Reduced motion", "everything is in its new place at once"],
  ],
  rules: [
    "Leave the order to them. It is the only part of this that is theirs.",
    "Work out the pages a night from what they read last month, not from what they hope.",
  ],
  usage: {
    imports: `import { Bookshelf } from "@/components/moonlit/bookshelf";`,
    code: `<Bookshelf
  now={new Date()}
  defaultPace={18}
  buys={2}
  books={[
    { id: "1", title: "Salt and Other Weather", pages: 312, since: "2025-11" },
    { id: "2", title: "How to Fold a Map", pages: 176, since: "2019-05" },
    { id: "3", title: "A History of Tuesday", pages: 602, since: "2016-04" },
  ]}
/>`,
  },
};

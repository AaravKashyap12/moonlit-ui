import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "kanban",
  name: "Kanban board",
  kind: "Component",
  purpose: "Work in columns, with cards you can carry or throw across.",
  behaviour:
    "Let go of a card while it is moving and it flies on to the column it was heading for, further the harder it was thrown. A column that is full bounces it back and says why.",
  file: "registry/moonlit/kanban.tsx",
  deps: ["@base-ui/react", "@number-flow/react", "class-variance-authority", "lucide-react", "motion"],
  states: [
    { id: "release", label: "A release" },
    { id: "own", label: "Your own cards" },
    { id: "tall", label: "A long column" },
  ],
  checklist: [
    "Carry a card and the rest make room where it would land",
    "Flick it and it goes at least one column the way it was thrown, and further with more speed",
    "A limit is a limit: a full column sends the card back and says how to make room",
    "Every move can be undone from the line under the board",
    "All of it by keyboard: arrows walk the cards, Space picks one up, arrows carry it, Space puts it down, Escape takes it back",
    "Each card also has a menu that moves it, for anyone who would rather not drag",
    "On a phone, rest a finger on a card to lift it; the page still scrolls",
    "Near an edge, the board slides along under the card",
    "A long column scrolls by itself, and at its end the page scrolls on",
    "What moved, and where to, is read out",
    "Reduced motion: cards change place at once, with no flight and no bounce",
  ],
  keys: [
    ["↑ ↓ ← →", "Walk from card to card"],
    ["Space", "Pick up, and put down"],
    ["↑ ↓ ← →", "While carrying: move within the column, or to the next"],
    ["Esc", "Put it back where it was"],
    ["Enter", "Open the card, if onOpen is set"],
    ["Home / End", "First or last card in the column"],
  ],
  props: [
    ["columns", "KanbanColumn[]", "id, title, limit, phase"],
    ["cards / defaultCards / onCardsChange", "KanbanCard[]", "id, column, title, and code, tag, due, late, who if you have them"],
    ["label", "string", "Names the board"],
    ["children", "(card) => ReactNode", "Your own card face"],
    ["onOpen", "(card) => void", "A click, or Enter"],
    ["onAdd", "(column) => void", "Puts an Add button on each column"],
    ["maxHeight", "number | string", "How tall a column may be before its cards scroll"],
    ["hint", "ReactNode | false", "The line under the board; false hides it, and Undo with it"],
  ],
  motion: [
    ["In the hand", "1:1; it comes up 2.5% with its shadow in 240 ms"],
    ["Making room", "420 ms, no bounce, from wherever each card is"],
    ["Thrown", "keeps the hand's speed into a 500 ms spring, leans up to 5 degrees and lands straight"],
    ["Bounced", "meets the edge, the column gives 5 px, and it comes home"],
    ["Keyboard", "300 ms to each place"],
  ],
  rules: [
    "Three to five columns. More, and nobody sees the whole.",
    "Use a limit where work piles up; that is the column it is for.",
    "Keep the title to what will be different when it's done.",
  ],
  usage: {
    imports: `import { Kanban } from "@/components/moonlit/kanban";`,
    code: `<Kanban
  label="Release 4.2"
  columns={[
    { id: "next", title: "Next" },
    { id: "doing", title: "Doing", limit: 3 },
    { id: "done", title: "Done" },
  ]}
  defaultCards={[
    { id: "118", column: "next", title: "Let people choose quiet hours", due: "9 Jan" },
    { id: "109", column: "doing", title: "Search as you type", who: { name: "Amira Osei" } },
  ]}
  onCardsChange={(cards, move) => save(move)}
/>`,
  },
};

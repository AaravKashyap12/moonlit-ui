import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "swipe-cards",
  name: "Swipe cards",
  kind: "Component",
  purpose: "Goes through things one at a time, sending each one way or the other.",
  behaviour:
    "What you have decided isn’t gone. It lands small and face up in a pile on its side, with the number, and any one you can see can be pressed to take it back.",
  file: "registry/moonlit/swipe-cards.tsx",
  deps: ["lucide-react"],
  states: [{ id: "table", label: "Seven photographs" }],
  checklist: [
    "Both piles stay in sight, with how many are in each and how many are left",
    "Any card you can see in a pile can be taken back, not only the last",
    "The word for where it is going shows on the card before you let go",
    "A flick is enough; so is a slow pull; so are the two buttons and the arrow keys",
    "Letting go early puts it back where it was",
    "The pack shows its thickness, so the end isn’t a surprise",
    "Each decision is said aloud, with how many are left",
    "Reduced motion: cards are in one place and then the other",
  ],
  keys: [
    ["←", "Send the top one left"],
    ["→", "Send it right"],
    ["Backspace", "Take the last one back"],
    ["Tab", "To the cards in the piles; Enter takes one back"],
  ],
  props: [
    ["label", "string", "What is being gone through"],
    ["cards", "{ id, label }[]", "Yours, with anything else you like on them"],
    ["children", "(card) => ReactNode", "Draws one"],
    ["left, right", "string", "What the two sides mean"],
    ["onChange", "({ left, right }) => void", "Everything decided so far, each time it changes"],
    ["end", "ReactNode", "Shown when there are none left"],
    ["ratio", "number = 0.78", "The shape of a card, width over height"],
  ],
  motion: [
    ["In the hand", "follows it exactly, and leans"],
    ["To a pile, and back", "520 ms · cubic-bezier(.2,.8,.12,1), from wherever it is"],
    ["Pack", "closes up over 520 ms"],
    ["Reduced motion", "none of it"],
  ],
  rules: [
    "Use words for the two sides that couldn’t be mistaken for each other: “Keep” and “Leave out”.",
    "Do nothing that can’t be undone until the reader says they have finished.",
    "Twenty at a time at most.",
    "If people need to compare them, show them side by side instead.",
  ],
  usage: {
    imports: `import { SwipeCards } from "@/components/moonlit/swipe-cards";`,
    code: `<SwipeCards
  label="Photographs for the book"
  cards={photos}
  left="Leave out"
  right="Keep"
  onChange={({ right }) => setKept(right)}
  className="h-[480px]"
>
  {(photo) => <img src={photo.src} alt="" />}
</SwipeCards>`,
  },
};

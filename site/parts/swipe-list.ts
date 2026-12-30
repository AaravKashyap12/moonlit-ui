import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "swipe-list",
  name: "Swipe list",
  kind: "Component",
  purpose: "Rows you pull aside to act on, one at a time or many at once.",
  behaviour:
    "Pull a row aside, keep hold, and move down: the rows you pass come too, and it counts them. Move back and they let go. You know how many before you lift your hand.",
  file: "registry/moonlit/swipe-list.tsx",
  deps: ["lucide-react"],
  states: [{ id: "post", label: "Seven letters" }],
  checklist: [
    "One movement for one row or for all of them, with the number shown under the hand",
    "It says what will happen in words, and changes colour when it is far enough to happen",
    "Pull back and let go, and nothing has",
    "Undo stands where the rows were, for as long as you say; the callback comes after that",
    "Sideways only, so the page still scrolls under a finger",
    "By keyboard: Shift and the arrows gather rows, a letter acts on them",
    "Buttons at the end of the row under a mouse, for people who don’t know it can be pulled",
    "How many are gathered, and what was done, is said aloud",
  ],
  keys: [
    ["↑ ↓", "From row to row"],
    ["Shift ↑ · Shift ↓", "Gather the next one too"],
    ["Your letters", "Do it: E and L in the example"],
    ["Esc", "Let them all go"],
  ],
  props: [
    ["SwipeList", "label, start, end, undoFor = 5200", "start is what a pull to the right does, end to the left"],
    ["start, end", "{ label, done, icon, letter, tone, onAct }", "tone: good, wait or danger"],
    ["onAct", "(ids) => void", "When it can no longer be undone. Take the rows out of your list"],
    ["SwipeRow", "id, onOpen, children", "One row. onOpen is a press, not a pull"],
  ],
  motion: [
    ["The row in hand", "follows the pointer exactly"],
    ["Its neighbours", "follow a little later, the further the later"],
    ["Let go", "out over 380 ms, 32 ms apart, and the list closes up over 400 ms"],
    ["Put back", "about 300 ms"],
    ["Reduced motion", "rows go and come back without sliding"],
  ],
  rules: [
    "At most one action each way. Two on a side can’t be told apart by feel.",
    "Put the one people do most on the right, and never put “Delete” where “Archive” was.",
    "Give the word as well as the icon.",
    "Offer the same actions somewhere people can see.",
  ],
  usage: {
    imports: `import { Archive, Clock3 } from "lucide-react";
import { SwipeList, SwipeRow } from "@/components/moonlit/swipe-list";`,
    code: `<SwipeList
  label="Post"
  start={{ label: "Archive", done: "Archived", icon: <Archive />, letter: "e", tone: "good", onAct: archive }}
  end={{ label: "Later", done: "Put off", icon: <Clock3 />, letter: "l", tone: "wait", onAct: putOff }}
>
  {letters.map((l) => (
    <SwipeRow key={l.id} id={l.id} onOpen={() => read(l)}>
      <Letter letter={l} />
    </SwipeRow>
  ))}
</SwipeList>`,
  },
};

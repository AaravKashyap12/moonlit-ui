import type { PartMeta } from "@/site/parts/types";

export const part: PartMeta = {
  id: "swipe",
  name: "Swipe to confirm",
  kind: "Component",
  purpose: "Asks for a deliberate slide before something that can’t be undone, and shows what it does on the way.",
  behaviour:
    "The track is a door. Slide it and the small print is behind it, a fact at a time: who it goes to, what it leaves you, whether it can be taken back. It won’t be flicked, and nothing happens until you let go at the end.",
  file: "registry/moonlit/swipe-confirm.tsx",
  deps: ["lucide-react"],
  states: [
    { id: "pay", label: "Paying" },
    { id: "delete", label: "Deleting" },
    { id: "fails", label: "When it fails" },
  ],
  checklist: [
    "You can’t reach the end without passing each fact",
    "The door follows the hand but takes at least 0.6 s, so a careless flick does nothing",
    "Acts when it is let go at the end, never on arrival; slide back and nothing has happened",
    "By keyboard each press uncovers one fact and reads it out; at the end Enter does it",
    "A press without a slide opens it a crack, to show which way it goes",
    "Waits for your promise, and closes again if that fails",
    "Scrolling the page with a thumb on it doesn’t move it",
    "Runs the other way in right-to-left languages",
    "Reduced motion: by keyboard the door is simply open that far",
  ],
  keys: [
    ["→ · Enter · Space", "Uncover the next fact"],
    ["←", "Cover it again"],
    ["Enter · Space, at the end", "Do it"],
    ["Escape", "Close the door"],
  ],
  props: [
    ["children", "ReactNode", "On the door: Slide to pay £1,250"],
    ["facts", "{ label, value, warn }[]", "Required. What is behind it, three at most. warn prints it in red"],
    ["onConfirm", "() => void | Promise", "Required. Runs once it is let go at the end"],
    ["letGo, done, failed", "string", "What it says at the end, afterwards, and if it fails"],
    ["tone", "“normal” · “danger”", "Red for what can’t be got back"],
    ["onReset, disabled", "", "onReset offers to start again"],
  ],
  motion: [
    ["Being slid", "the door is under the hand, up to its own top speed: the whole way in no less than 620 ms"],
    ["Let go early", "closes in about 420 ms"],
    ["A fact", "comes up from faint in 260 ms as it is uncovered"],
  ],
  rules: [
    "Save it for money, deletion and sending to many people. For anything else, use a Button and offer Undo.",
    "Put what people most often get wrong first, and what can’t be undone last.",
    "Say the same facts in words nearby if the law needs them seen: a picture of a door is not consent.",
  ],
  usage: {
    imports: `import { SwipeConfirm } from "@/components/moonlit/swipe-confirm";`,
    code: `<SwipeConfirm
  facts={[
    { label: "To", value: "Ines Moreau" },
    { label: "Leaves you", value: "£2,570.40" },
    { label: "Undo", value: "Not possible", warn: true },
  ]}
  letGo="Let go to pay"
  done="Paid"
  onConfirm={pay}
>
  Slide to pay £1,250
</SwipeConfirm>`,
  },
};

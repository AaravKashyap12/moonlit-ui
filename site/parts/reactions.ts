import type { PartMeta } from "@/site/parts/types";

export const part: PartMeta = {
  id: "reactions",
  name: "Reaction bar",
  kind: "Component",
  purpose: "Reacts to a message, or to the very words you mean.",
  behaviour:
    "Press a reaction and it goes to the whole message. Pick it up and set it down on a phrase, and the phrase is underlined with the reaction at the end of it, so whoever wrote it knows which part landed.",
  file: "registry/moonlit/reaction-bar.tsx",
  deps: ["lucide-react"],
  states: [
    { id: "message", label: "A message" },
    { id: "none", label: "No reactions yet" },
    { id: "long", label: "A longer one" },
  ],
  checklist: [
    "Set it on a phrase by dragging, or by keyboard: up arrow picks it up, arrows choose the words, Enter sets it down",
    "No word moves when a reaction arrives: it hangs in the space between the lines",
    "Under a finger the reaction rides above, so you can see what it will land on",
    "The same reaction on the same words is counted together, and says who",
    "Press one of your own again to take it back",
    "Phrases are cut at the stops, and before a long “and”, “but” or “so”. A time, a price or a web address is kept whole",
    "Drawn icons, the same on every device. Give your own if you would rather have emoji",
    "Each says its name, its words and its people",
    "Reduced motion: reactions are simply there",
  ],
  keys: [
    ["Enter · Space", "The whole message"],
    ["↑", "Pick it up"],
    ["Arrow keys, holding one", "Choose the words"],
    ["Enter, holding one", "Set it down"],
    ["Escape", "Put it back"],
  ],
  props: [
    ["text", "string", "Required. The message"],
    ["from", "ReactNode", "Above it: who, and when"],
    ["value, defaultValue, onValueChange", "{ kind, by, on }[]", "on is the words, or nothing for the whole message"],
    ["me", "string = “You”", "Your own name, as it is in by"],
    ["kinds", "{ id, label, icon, color }[]", "Five of our own if left out"],
    ["phrasesOf", "(text) => string[]", "How a message is cut, for your own drawing"],
  ],
  motion: [
    ["Picking one up", "grows from .6 in 220 ms, and leaves a faint one behind"],
    ["Over a phrase", "lights in 90 ms, and lets go in 280"],
    ["Set down", "lands with a small thud in 390 ms, and the underline is drawn in 420"],
  ],
  rules: [
    "Store the words, not their place, so that an edit elsewhere doesn’t move the reaction.",
    "Keep to five or six. A long tray turns a reply into a search.",
    "Tell the writer the words in the notification: Theo loved “the hare in the margin”.",
  ],
  usage: {
    imports: `import { ReactionBar } from "@/components/moonlit/reaction-bar";`,
    code: `<ReactionBar
  text="The proofs came back this morning, and the hare in the margin is perfect."
  defaultValue={[{ kind: "heart", by: "Theo", on: "the hare in the margin is perfect" }]}
  onValueChange={save}
/>`,
  },
};

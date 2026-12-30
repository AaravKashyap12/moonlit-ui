import type { PartMeta } from "@/site/parts/types";

export const part: PartMeta = {
  id: "transfer",
  name: "Transfer list",
  kind: "Component",
  purpose: "Moves things between two lists, and shows what will change before you save.",
  behaviour:
    "Press a row and it flies across, leaving its outline in the old list. Press the outline to put it back. The tray says what you have done in a sentence, and saving closes up the gaps.",
  file: "registry/moonlit/transfer-list.tsx",
  deps: ["lucide-react"],
  states: [
    { id: "changed", label: "Two changes" },
    { id: "start", label: "Nothing changed" },
    { id: "empty", label: "Nobody in it" },
    { id: "long", label: "A long list" },
  ],
  checklist: [
    "One press moves a row. No boxes to tick first, and no arrows in between",
    "What has just come is at the top and tinted, however long the list",
    "The count says what it was: “6, was 5”",
    "Undo takes back all of it, and every row flies home",
    "A row can be locked, and says why when it is pressed",
    "Find, then “Add these”, for all that match",
    "If saving fails the changes are still there, and it says so",
    "Each list is one stop for the Tab key",
    "One above the other on a phone",
    "Reduced motion: rows are simply in the other list",
  ],
  keys: [
    ["↑ ↓", "Along the list"],
    ["← →", "To the other list"],
    ["Enter · Space", "Move it. Again to put it back"],
  ],
  props: [
    ["items", "{ id, label, detail, locked }[]", "Required. locked is the reason it can’t be moved"],
    ["value, defaultValue", "string[]", "The ids on the right"],
    ["onValueChange", "(value, { added, removed }) => void", "At every move"],
    ["saved", "string[]", "What was last saved, if it isn’t what it starts with"],
    ["onSave", "(value, { added, removed }) => void | Promise", "Give back a promise and it waits"],
    ["from, to", "string = “Not chosen”, “Chosen”", "The names of the two lists"],
    ["note", "({ added, removed }) => ReactNode", "After the sentence: what the change comes to"],
    ["empty", "string", "What to say when the right list is empty"],
  ],
  motion: [
    ["A row", "flies across in 480 ms and lands as the others make room"],
    ["Many at once", "leave 38 ms apart, and only the first seven fly"],
    ["Saved", "outlines close up in 380 ms"],
  ],
  rules: [
    "For fewer than eight things, use checkboxes.",
    "Say what it comes to on the tray: “£24 a month more”.",
    "Send your server what was added and removed, not the whole list. Someone else may be editing it too.",
  ],
  usage: {
    imports: `import { TransferList } from "@/components/moonlit/transfer-list";`,
    code: `<TransferList
  items={people}
  defaultValue={["kofi", "sara"]}
  from="No key"
  to="Has a key"
  onSave={(value, { added, removed }) => update(added, removed)}
/>`,
  },
};

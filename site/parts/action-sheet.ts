import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "action-sheet",
  name: "Action sheet",
  kind: "Component",
  purpose: "Asks what to do with one thing, from the bottom of the screen.",
  behaviour:
    "The thing itself is at the top. Slide a finger down the actions and it shows what each would do to it, who it would touch, and whether it can be undone. Let go on the one you want.",
  file: "registry/moonlit/action-sheet.tsx",
  deps: ["@base-ui/react", "lucide-react"],
  states: [
    { id: "open", label: "Open" },
    { id: "page", label: "Before" },
  ],
  checklist: [
    "What would happen is shown before it happens, and nothing happens until you let go",
    "Slide off the list and lift: nothing is done",
    "Every action can say whether it can be undone, and for how long",
    "The lines keep their place, so no row moves under a finger",
    "A mouse and the arrow keys show the same as a finger does",
    "What each would do is read aloud as you come to it",
    "A real dialog: the focus stays in it and goes back afterwards; Escape and a press outside leave it",
    "Reduced motion: the sheet and the lines are simply there",
  ],
  keys: [
    ["↑ ↓", "From action to action"],
    ["Enter · Space", "Do it"],
    ["Esc", "Leave"],
  ],
  props: [
    ["title, about", "string", "The name of the thing, and a line about it"],
    ["subject", "(action | null) => ReactNode", "The thing, showing what the action being pointed at would do"],
    ["actions", "SheetAction[]", "{ id, label, icon, says, undo, tone, disabled, onSelect }"],
    ["says, undo", "string, string | false", "What it will do; how long it can be undone for, or false"],
    ["onSelect", "(id) => void", "One was chosen"],
    ["open, defaultOpen, onOpenChange", "boolean", "Whether it is there"],
    ["trigger", "ReactElement", "The button that opens it"],
    ["container", "HTMLElement", "Keeps it inside one element"],
  ],
  motion: [
    ["Sheet", "520 ms in, 300 ms out · cubic-bezier(.32,.72,0,1)"],
    ["Row", "marked at once, with the finger"],
    ["Line", "rises 4 px over 340 ms when it changes"],
    ["Reduced motion", "none of it"],
  ],
  rules: [
    "Say whom it touches: “Priya, Tom and Kofi will see it”, not “Share with group”.",
    "Always say so when something can’t be undone, and put it last.",
    "Keep to five or six actions.",
    "If there is only one question, use a Confirm dialog.",
  ],
  usage: {
    imports: `import { Send, Trash2 } from "lucide-react";
import { ActionSheet } from "@/components/moonlit/action-sheet";`,
    code: `<ActionSheet
  title={photo.name}
  about="4.1 MB, taken on Tuesday"
  subject={(action) => <Photo photo={photo} as={action?.id} />}
  trigger={<button>More</button>}
  actions={[
    { id: "send", label: "Send to the group", icon: <Send />, says: "Three people will see it", undo: "for a minute" },
    { id: "delete", label: "Delete for good", icon: <Trash2 />, says: "Here, and on your phone", undo: false, tone: "danger" },
  ]}
  onSelect={(id) => run(id, photo)}
/>`,
  },
};

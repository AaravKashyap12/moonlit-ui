import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "inbox",
  name: "Inbox",
  kind: "Section",
  wide: true,
  purpose: "A whole mail screen: places, letters, the letter in hand and its reply.",
  behaviour:
    "Every question in a letter is marked where it stands and lifted out beside the reply with its likely answers. Press one and its sentence is written into the reply on a line of its own. A moon beside the letter in the list fills as its questions are answered.",
  file: "registry/moonlit/inbox.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react", "motion"],
  states: [
    { id: "letters", label: "Letters" },
    { id: "empty", label: "Empty" },
  ],
  checklist: [
    "The reply is an ordinary text field: change, delete or ignore anything an answer wrote",
    "Changing your mind swaps that one sentence and leaves the rest of the reply alone",
    "Filing and putting off can be undone from the foot of the list, where they happened",
    "Three panes from 1040 px, two from 720 px, and one below that, by the width of the block and not of the window",
    "Shortcuts stay quiet while you type and while the page is busy with something else",
    "Nothing moves when you go from letter to letter",
  ],
  keys: [
    ["J · K", "Next and previous letter"],
    ["E", "File it, and open the next"],
    ["R", "Write a reply"],
    ["/", "Search"],
    ["⌘ Enter", "Send"],
  ],
  props: [
    ["letters", "InboxLetter[]", "id, from, email, subject, at, body, and asks: the questions in it"],
    ["letters[].asks", "{ id, quote, answers }[]", "quote is the exact words in the letter; each answer has a label and the sentence it writes"],
    ["owner", "{ name, email, tint? }", "Whose inbox it is. The first name signs the replies"],
    ["onSend", "(letter, text, files) => void | Promise", "Sends a reply. Reject it and the draft is kept"],
    ["onMove", "(letter, place) => void", "Filed, put off, or put back"],
    ["onCompose", "(letter) => void | Promise", "Sends a new letter"],
    ["defaultOpen", "string", "The letter open at first"],
  ],
  motion: [
    ["An answer", "its sentence is written in over 180 to 620 ms by length; typing takes over at once"],
    ["The moon", "its lit part grows with each answer, over the badge’s own time"],
    ["Filing", "the row slides away and the rest close up · 420 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Reduced motion", "words appear at once and rows fade"],
  ],
  rules: [
    "Give it a fixed height, or let it fill the screen with className=\"h-svh\".",
    "Quotes must match the letter word for word, or they are listed but not marked.",
    "Offer two or three answers. Anything longer belongs in the reply.",
  ],
  usage: {
    imports: `import { Inbox } from "@/components/moonlit/inbox";`,
    code: `<Inbox
  letters={letters}
  owner={{ name: "Ada Okafor", email: "ada@company.com" }}
  onSend={(letter, text) => reply(letter.id, text)}
  onMove={(letter, place) => move(letter.id, place)}
/>`,
  },
};

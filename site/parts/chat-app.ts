import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "chat-app",
  name: "Chat",
  kind: "Section",
  wide: true,
  purpose: "A team's rooms, where a talk can be settled and folded away.",
  behaviour:
    "Press “Settle it” on the message that did it. The talk that led there is bracketed in the margin, and folds up behind one line that says what was decided. Anyone can open it again to see why. So a room reads as what has been agreed, with only the talk still going left open.",
  file: "registry/moonlit/chat-app.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react", "motion"],
  states: [
    { id: "talk", label: "Talking" },
    { id: "faces", label: "With their pictures" },
    { id: "new", label: "A new room" },
  ],
  checklist: [
    "It guesses where the talk began, at the last question, and lets you move that",
    "Two people who agree is enough for it to offer to settle",
    "Each room in the list says the last thing that was decided in it",
    "Nothing is deleted: a folded talk is one press away, for everyone",
    "One column on a phone, two from 720 px and three from 1040 px, by the width of the block",
  ],
  keys: [
    ["Enter", "Send, or settle"],
    ["Shift Enter", "A new line"],
    ["Esc", "Not yet"],
  ],
  props: [
    ["rooms", "ChatRoom[]", "id, name, messages, decided and unread"],
    ["people", "{ id, name, tint?, src? }[]", "Everyone who can be named by a message. src is their picture; without one, their initials"],
    ["you", "string", "Whose screen it is"],
    ["onSend", "(room, text, files) => void | Promise", "Reject it and the draft is kept"],
    ["onSettle", "(room, decision) => void", "decision has the words, and the first and last message behind it"],
    ["onAgree", "(room, message, agree) => void", ""],
  ],
  motion: [
    ["Folding", "the talk closes up by its own height · 520 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Messages", "are simply there; nothing moves on something people do all day"],
    ["Reduced motion", "it is folded at once"],
  ],
  rules: [
    "Write a decision so that somebody who wasn't there can use it: “Thursday at 10”, not “Yes”.",
    "Let anyone settle, and anyone open it again. It is a habit, not a permission.",
  ],
  usage: {
    imports: `import { ChatApp } from "@/components/moonlit/chat-app";`,
    code: `<ChatApp
  you={me.id}
  people={people}
  rooms={rooms}
  onSend={(room, text) => send(room.id, text)}
  onSettle={(room, decision) => save(room.id, decision)}
/>`,
  },
};

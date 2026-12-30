import type { PartMeta } from "@/site/parts/types";

export const part: PartMeta = {
  id: "mention",
  name: "Mention field",
  kind: "Component",
  purpose: "Names people in a message, and says who will see it and when.",
  behaviour:
    "Type @ and choose somebody. Under the message it says who sees it now, who sees it when their morning comes, and who won’t see it at all, so nothing about it is a surprise after you press Send.",
  file: "registry/moonlit/mention-field.tsx",
  deps: ["lucide-react"],
  states: [
    { id: "reach", label: "Three people" },
    { id: "group", label: "A group" },
    { id: "empty", label: "Empty" },
  ],
  checklist: [
    "It says how long: “Jun in 9 h”. A time would leave you wondering whose",
    "A group is opened up and everyone in it counted once, however often they are named",
    "Someone who can’t open the page is underlined in red before you send, not after",
    "And there is a way out: “Let them in”, beside it",
    "The value is plain text, so it can be pasted, mended and searched",
    "Backspace takes a name out whole",
    "Find by first name, last name or what they do: “@bind” finds the binder",
    "Escape shuts the list, and it stays shut for that @",
    "Works with keyboards that compose, such as Japanese",
    "To a screen reader it is a text field with a list, and who it reaches is said as it changes",
    "Reduced motion: things are simply there",
  ],
  keys: [
    ["@", "Name someone"],
    ["↑ ↓", "Along the list"],
    ["Enter · Tab", "Take the one that is lit"],
    ["Escape", "Shut the list"],
    ["Backspace", "After a name: take it out whole"],
    ["Enter", "Send. Shift and Enter for a new line"],
  ],
  props: [
    ["people", "{ id, name, detail, zone, hours, away, blocked, members }[]", "Required. A group has members"],
    ["value, defaultValue", "string", "The message"],
    ["onValueChange, onSend", "(text, mentioned) => void", "The message, and those named in it"],
    ["onLetIn", "(who) => void | Promise", "Lets in somebody who was blocked. Without it there is no button"],
    ["label, placeholder", "string", "“Message”"],
    ["findMentions", "(text, people) => { at, end, who }[]", "The same reading, for your server"],
  ],
  motion: [
    ["The list", "comes in from 4 px above in 160 ms"],
    ["Who it reaches", "each line rises 5 px into place in 340 ms"],
  ],
  rules: [
    "Give hours only if people have set them. A guess about somebody’s working day is worse than none.",
    "Blocked is a reason, finished: “can’t open this page”.",
    "Say on your own page what letting them in opens to them: this page, or all of it.",
  ],
  usage: {
    imports: `import { MentionField } from "@/components/moonlit/mention-field";`,
    code: `<MentionField
  people={[
    { id: "ines", name: "Ines Moreau", detail: "Design", zone: "Europe/Paris" },
    { id: "jun", name: "Jun Okada", detail: "Printing", zone: "Asia/Tokyo" },
    { id: "studio", name: "studio", detail: "Everyone", members: ["ines", "jun"] },
  ]}
  onSend={(text, mentioned) => post(text, mentioned)}
/>`,
  },
};

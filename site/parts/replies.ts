import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "replies",
  name: "How long people waited",
  kind: "Section",
  wide: true,
  purpose: "Your own week of answers, and the same week if you had only looked three times a day.",
  behaviour:
    "Each message is a line, from the hour it came at the top to the hour you answered at the foot. Look three times a day, and the lines gather into three; the number is how often you would have stopped, and the sentence is what it would have cost the people waiting. Slide the three hours along the day to find better ones. Whoever is waiting still is underneath.",
  file: "registry/moonlit/replies.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react", "motion"],
  states: [
    { id: "was", label: "As it was" },
    { id: "three", label: "Three times a day" },
    { id: "none", label: "Nobody waiting" },
  ],
  checklist: [
    "Counts answers within ten minutes of each other as one stop",
    "Says the longest anybody waited, and not only the middle",
    "Something that comes after the last look is answered at the first one the day after",
    "Point near a line and it says who it was, what about, and how long",
    "The hours are three sliders that can't pass each other",
  ],
  keys: [
    ["← →", "Between messages, or an hour by thirty minutes"],
    ["Tab", "To each of the hours, and to whoever is waiting"],
  ],
  props: [
    ["replies", "Reply[]", "id, from, about, came, and answered unless they are waiting"],
    ["looks", "number[] = [9, 13, 17]", "What the button chooses"],
    ["onAnswer", "(reply) => void", ""],
    ["hours", "[from, to] = [7, 24]", "The hours that are drawn"],
    ["now, locale", "Date, string", ""],
  ],
  motion: [
    ["The lines", "lean over to their new hours, one after another · 1.3 s · quartic out"],
    ["Under a hand", "they keep up with it"],
    ["Reduced motion", "they are at once where they would be"],
  ],
  rules: [
    "A week is enough. Past two hundred lines it is a cloud.",
    "Leave out what nobody expected an answer to: receipts, news, builds.",
  ],
  usage: {
    imports: `import { Replies } from "@/components/moonlit/replies";`,
    code: `<Replies
  replies={[
    { id: "1", from: "Ines", about: "the harbour film", came: new Date("2027-01-11T09:12"), answered: new Date("2027-01-11T09:20") },
    { id: "2", from: "Marek", about: "a chair to give away", came: new Date("2027-01-11T10:20") },
  ]}
  now={new Date()}
  onAnswer={(reply) => open(reply.id)}
/>`,
  },
};

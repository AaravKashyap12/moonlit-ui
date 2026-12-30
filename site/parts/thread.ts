import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "thread",
  name: "Thread",
  kind: "Component",
  purpose: "Lets someone find their way back in a long conversation.",
  behaviour:
    "Stand back, and every answer folds away under the question that asked for it, with what came of it in a line, while the one you were reading stays where it was. Choose another and it opens there. Pinch with two fingers, and it folds as they close. To look for something, type it: what’s found is shown under each question, in its own words.",
  file: "registry/moonlit/thread.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react"],
  states: [
    { id: "reading", label: "Reading" },
    { id: "back", label: "Standing back" },
    { id: "short", label: "Just begun" },
    { id: "empty", label: "Nothing yet" },
    { id: "long", label: "Long" },
    { id: "rtl", label: "Right to left" },
  ],
  checklist: [
    "What you were reading doesn’t move as the rest folds round it",
    "It opens at the latest, and follows new answers only if you’re at the end",
    "Pinching follows your fingers, and a third of the way is enough",
    "Folded answers can’t be reached by Tab or by a screen reader",
    "Accents and capitals make no difference to what’s found",
    "With reduced motion it folds at once, and still keeps your place",
  ],
  keys: [
    ["Tab", "To the search, Stand back, then the conversation"],
    ["↑ ↓", "From question to question, standing back"],
    ["Enter", "Go in at that question; from the search, at the latest it found"],
    ["Escape", "Clear the search"],
  ],
  props: [
    ["turns", "ThreadItem[]", "id, asked, answer, short, text, time, day"],
    ["short", "string", "What came of it, in a line, for when it’s folded"],
    ["text", "string", "What to search, if answer isn’t a string"],
    ["defaultBack, onBackChange", "boolean", ""],
    ["children", "ReactNode", "Under it: where the next question is written"],
    ["findIn", "(asked, answer, look) => ThreadHit | null", "From thread-find, without React"],
    ["words", "Partial<Words>", "Every word in it"],
  ],
  motion: [
    ["Folding", "520 ms, quick to answer and slow to settle, round what you were reading"],
    ["Pinched", "with your fingers, frame for frame"],
    ["Where you came in", "in the live colour, going to ink · 2200 ms"],
    ["Reduced motion", "at once"],
  ],
  rules: ["Give it a height. It scrolls inside itself.", "Write short as what came of it, and not what it’s about: “Wrote the reminder”, not “Reminders”."],
  usage: {
    imports: `import { Thread } from "@/components/moonlit/thread";`,
    code: `<Thread
  className="h-dvh"
  turns={messages.map((m) => ({
    id: m.id, asked: m.question, answer: <Answer {...m} />, text: m.plain,
    short: m.outcome, time: m.time, day: m.day,
  }))}
>
  <PromptBox />
</Thread>`,
  },
};

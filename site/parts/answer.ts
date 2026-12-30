import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "answer",
  name: "Answer",
  kind: "Component",
  purpose: "Shows a streamed reply that keeps still while it's written, and checks its own sources.",
  behaviour:
    "Words land in colour and dry to ink, and none ever moves. As each sourced sentence is finished, the words it quotes are looked for in the source: the foot keeps a mark for each, and pressing one draws a line to the proof, or to a question mark where there isn't any.",
  file: "registry/moonlit/answer.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react"],
  states: [
    { id: "writing", label: "Being written" },
    { id: "done", label: "Finished" },
    { id: "inset", label: "In a narrow column" },
    { id: "failed", label: "Breaks off" },
    { id: "stopped", label: "Stopped" },
    { id: "code", label: "Code and a table" },
    { id: "unsourced", label: "No source" },
    { id: "long", label: "Long words" },
    { id: "rtl", label: "Right to left" },
  ],
  checklist: [
    "No letter moves once it's on the page: tested on every frame, in three browsers, at two widths",
    "Whole words at an even pace, however unevenly they arrive; after a long time away it catches up at once",
    "Markdown marks never show, finished or not; tables wait for their head and rows come whole",
    "The page is never pulled along. The foot stays in sight with the way to the end",
    "Quotations are looked for in the passage itself, so a mark says only what can be shown",
    "Stopped or broken off, it keeps what it had and carries on from there",
    "Code is coloured by a small reader of our own, and can be copied",
    "Links that would run a script lose their address",
    "Announced once, when it's finished; reduced motion has no fades",
  ],
  keys: [
    ["Tab", "Each claim in the text, the sources, then the marks"],
    ["Enter / Space", "On a claim or a mark: show its proof, or put it away"],
    ["Escape", "Put the proof away"],
  ],
  props: [
    ["parts", "{ text, cites? }[]", "Markdown as it comes, in pieces of any length. cites are the words a piece rests on; an empty list means it should have had some"],
    ["sources", "{ id, title, passage, detail?, icon?, href? }[]", "The texts the quotations are looked for in"],
    ["state", "writing · done · stopped · failed", "Default done"],
    ["reason", "ReactNode", "Why it broke off"],
    ["onStop · onCarryOn · onRetry", "() => void", "Given, the foot offers them"],
    ["actions", "ReactNode", "More buttons for the foot"],
    ["layout", "auto · margin · inset", "Where a source opens: beside the text, or out from under the line"],
    ["words", "Partial<Words>", "Every word in it, to change or translate"],
  ],
  motion: [
    ["A word", "fades in over 260 ms and dries from the live colour to ink over 1100 ms"],
    ["A mark under a sentence", "rises from below the line once its quotation has been looked up · 400 ms · ease-quiet"],
    ["The proof", "Witness's line, in the colour of its mark"],
    ["Reduced motion", "words are simply there"],
  ],
  rules: [
    "Pass the exact words your model quoted as quote; never a paraphrase.",
    "Give a claim that should have a source and hasn't an empty cites, so it's marked.",
    "Append to parts as text arrives. Never rewrite what's already been given.",
  ],
  usage: {
    imports: `import { Answer } from "@/components/moonlit/answer";`,
    code: `<Answer
  state={state}
  parts={[
    { text: "Halden Press is the one to chase. " },
    { text: "Their invoice was due on 9 December.", cites: [{ source: "invoice", quote: "Due 9 December 2026." }] },
  ]}
  sources={[{ id: "invoice", title: "INV-2039", passage: "£4,800.00 in all. Due 9 December 2026." }]}
  onStop={stop}
/>`,
  },
};

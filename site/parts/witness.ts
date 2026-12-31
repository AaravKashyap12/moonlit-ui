import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "witness",
  name: "Witness",
  kind: "Component",
  purpose: "Shows what each claim on a page rests on: for AI answers, reports and decision memos.",
  behaviour:
    "Choose a sourced phrase and its source opens in the margin at once, while a single pencil line runs under the words, turns through the gutter and closes a bracket round the sentence that proves it. If the words aren’t there, the line ends in a question mark.",
  file: "registry/moonlit/witness.tsx",
  deps: [],
  states: [
    { id: "memo", label: "Decision memo" },
    { id: "answer", label: "AI answer" },
    { id: "source", label: "From a source" },
  ],
  checklist: [
    "Only ever one line; choose again while it’s travelling and the tip swings to the new source from where it is",
    "The words never move: the sheet keeps room for its tallest source, and on a phone the source is a slip laid over the lines below",
    "Quotations are looked for in the passage; one that isn’t there is shown beside the nearest sentence, with a question mark",
    "A claim with nothing cited has an open dot, and says so when chosen",
    "Choose a source to go the other way, to every claim that rests on it",
    "Every claim is a button in the line of text, announced with its source; choosing one reads the quotation out",
    "The page’s text can still be selected, from inside a claim too",
    "On a long page the sources stay beside what’s being read, and the line follows",
    "Nothing runs once the line has landed, or when it’s off screen",
    "Reduced motion: the line is simply there, after a short fade",
  ],
  keys: [
    ["Tab", "Next claim, then the sources"],
    ["Enter / Space", "Show a claim’s source; again for its next source, then to let go. On a source: every claim that rests on it"],
    ["→", "On a claim: follow the line to its source"],
    ["←", "On a source: back to the claim"],
    ["Escape", "Let go of the line"],
  ],
  props: [
    ["sources", "{ id, title, passage, detail?, href? }[]", "In the order they’re numbered. The passage is the source’s own text; long ones are trimmed round the quotation"],
    ["children", "ReactNode", "Ordinary prose, with Claim round each sourced phrase"],
    ["claim · defaultClaim", "string | null", "The claim whose source is showing"],
    ["defaultSource", "string", "Start from a source instead"],
    ["onClaimChange", "(claim: string | null) => void", ""],
    ["layout", "auto · margin · inset", "auto uses the margin from 540 px; inset always lays the source over the page"],
    ["label", "string = “Sources”", "Names the column to assistive tech"],
    ["Claim: source · quote", "string", "The source’s id, and the words in its passage that prove the claim"],
    ["Claim: cites", "{ source, quote }[]", "For more than one source. Leave out source, quote and cites when nothing was cited"],
    ["Claim: id", "string", "A stable name for claim and onClaimChange"],
    ["findQuote", "(passage, quote) => [start, end] | null", "The same check the component makes, to run on your server"],
    ["--witness-size · -leading · -small · -margin · -gutter · -top", "CSS lengths", "Type of the page and of the sources, the column, the gutter, and where the column sticks"],
  ],
  motion: [
    ["Source", "readable from the first frame; uncovered over 560 ms as the ones below make room · ease-quiet"],
    ["Line", "sets off in the frame it’s chosen; 0.8–1.5 px/ms across the gutter, half as fast again under the words, slower round corners · about 880–1200 ms in all"],
    ["From a source", "back through the gutter, the brace opening both ways, then each claim underlined from its far end · 450–900 ms"],
    ["Bracket", "shut last, in about 250 ms; its closing stroke is the slowest"],
    ["Landing", "the sentence comes up to full ink and the rest steps back · 640 ms"],
    ["Change of mind", "every point of the line is a critically damped spring, home in about 450 ms; the tip keeps its speed"],
    ["Letting go", "rubbed out in 260 ms, 130 ms out in the margin"],
    ["On a phone", "the slip is drawn out from under the line of type · 560 ms, and goes back in 340 ms"],
    ["Reduced motion", "no travel; the line and the source fade in over 120 ms"],
  ],
  rules: [
    "Quote the source word for word. The component forgives case, spacing and the shape of quotes and dashes, and nothing else.",
    "Wrap the words that make the claim, not the whole sentence: “four in five still had it”, not “We found that…”.",
    "Leave a claim in with no source rather than dropping its mark. An open dot is honest, and tells the reader where to be careful.",
    "Answers that arrive in blocks with citations map straight across: one Claim to a block, cited text as quote.",
    "Give the passage, not a summary of it. The sentences round the quotation are what let someone judge it.",
    "Keep claims to about one in each sentence, so there’s plain text to rest on between them.",
  ],
  usage: {
    imports: `import { Claim, Witness } from "@/components/moonlit/witness";`,
    code: `<Witness
  sources={[
    {
      id: "cards",
      title: "Reply cards",
      detail: "Ines Marlow, 15 Jan 2027",
      passage: "We had 96 back, every one with a stamp on it. Of those, 77 people still had their copy.",
      href: "https://example.com/reply-cards",
    },
  ]}
>
  <p>
    A month later,{" "}
    <Claim source="cards" quote="Of those, 77 people still had their copy.">
      four in five of those who wrote back still had it
    </Claim>
    . <Claim>Nobody has asked for a PDF.</Claim>
  </p>
</Witness>`,
  },
};

import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "skim",
  name: "Skim",
  kind: "Component",
  purpose: "A long text you can read by its important sentences. The rest thins to lines, and any of it opens again.",
  behaviour:
    "You mark the sentences that matter. Skimming leaves those and turns everything between them into fine dashes, a dash to a word, so you can see how much is folded away. The words that stay walk to their new places, so your eye can go with them.",
  file: "registry/moonlit/skim.tsx",
  deps: [],
  states: [
    { id: "notes", label: "Notes from a meeting" },
    { id: "terms", label: "Small print" },
  ],
  checklist: [
    "Your own words, never a summary: put two asterisks round the sentences that matter",
    "How long each way takes to read, on the buttons",
    "Press any of the lines to read what is there, and the rest stays folded",
    "Ordinary paragraphs when all of it is shown: selected, copied, searched and read aloud",
    "A screen reader is told how many sentences are folded away, and can open them",
    "Reduced motion: it changes at once",
  ],
  keys: [["Tab", "To the next folded part"], ["Enter, Space", "Opens it"]],
  props: [
    ["text", "string", "The text. A blank line parts two paragraphs, and **these** go round the sentences that matter"],
    ["skim, defaultSkim, onSkimChange", "boolean, boolean, (skim) => void", "Whether it is skimmed. Its own when left out"],
    ["pace", "number = 230", "Words read in a minute, for the times on the buttons"],
  ],
  motion: [
    ["Skimming", "720 ms: words walk, lines of print thin to dashes"],
    ["Opening one part", "the same, and everything under it makes room"],
    ["Reduced motion", "none of this"],
  ],
  rules: [
    "One sentence to a paragraph, or none. If everything matters, nothing does.",
    "The marked sentences should make sense one after another, with nothing between them.",
    "In small print, mark what people would be cross to have missed.",
  ],
  usage: {
    imports: `import { Skim } from "@/components/moonlit/skim";`,
    code: `<Skim text={\`Two builders have been to look at it. **It will cost £18,400.** That includes the slates.

**The hall will be shut from 4 to 22 May.** Yoga goes to the school.\`} />`,
  },
};

import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "reword",
  name: "Reword",
  kind: "Component",
  purpose: "Changes one word in a headline: it thins to lines, and they slide along into the next word.",
  behaviour:
    "The word becomes level lines, as in an engraving. They slide, stretch and part until they are where the next word needs them, and thicken into it, while the rest of the sentence makes room. Then it is ordinary text again, and one line stays under it.",
  file: "registry/moonlit/reword.tsx",
  deps: [],
  states: [
    { id: "headline", label: "A headline" },
    { id: "yours", label: "When you say" },
  ],
  checklist: [
    "Real text whenever it is still: it can be selected, copied and read aloud, and takes its style from the sentence",
    "Any typeface, any size, any alphabet, from either side",
    "Goes through the words three times, then rests on the first, so the sentence can be read",
    "Waits while a pointer is on it, and when it is out of sight or the tab is",
    "Change your mind halfway and it goes on to the last word you asked for",
    "Reduced motion: the word is simply another word",
  ],
  keys: [],
  props: [
    ["words", "string[]", "What it changes between"],
    ["index, onIndexChange", "number, (index) => void", "Which one, if you change it yourself"],
    ["hold", "number = 2100", "Milliseconds each word stays"],
    ["duration", "number = 980", "Milliseconds a change takes"],
    ["rounds", "number = 3", "Times through before it rests. 0 goes on for ever"],
    ["rule", "boolean = true", "Leaves one line under the word, as long as the word is"],
    ["--moon-reword-ink", "CSS colour", "What the lines are drawn in. The live blue"],
  ],
  motion: [
    ["A change", "980 ms: thins for a quarter, slides for a half, fills for a quarter, the top line a little ahead of the foot"],
    ["The sentence", "makes room over the same time"],
    ["Reduced motion", "no movement"],
  ],
  rules: [
    "One a page. Put it at the end of a line, so nothing after it has to move.",
    "Words of about the same kind and length read best, and the sentence must be true with each.",
    "For figures that go up and down use RunningTotal or Stat.",
  ],
  usage: {
    imports: `import { Reword } from "@/components/moonlit/reword";`,
    code: `<h1>A better place for your <Reword words={["letters", "photographs", "plans"]} /></h1>`,
  },
};

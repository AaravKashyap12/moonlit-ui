import type { Part } from "./types";

export const part: Part = {
  id: "reword",
  name: "Reword",
  purpose: "Changes one word in a headline: it’s sewn in with thread, and the needle is still in it.",
  behaviour:
    "The word is one length of thread, and the needle lies under it, so you can see which word isn’t finished with even while it stands still. To change it the thread is pulled out from the end back to the beginning, and the same needle sews the next word, while the rest of the sentence makes room. Writing the thread has no letters for is woven on a label instead, in your own typeface.",
  file: "registry/moonlit/reword.tsx",
  deps: [],
  states: [
    { id: "headline", label: "A headline" },
    { id: "yours", label: "When you say" },
    { id: "other", label: "Other writing" },
    { id: "plain", label: "Left as it is" },
  ],
  checklist: [
    "Real text whenever it is still: it can be selected, copied and read aloud",
    "Sews any word in the Latin alphabet, with capitals, figures and accents. Other writing is woven on a label, from either side",
    "As big as the sentence it stands in, at any size",
    "Goes through the words three times, then rests on the first, so the sentence can be read",
    "Waits while a pointer is on it, and when it is out of sight or the tab is",
    "Change your mind halfway and it goes on to the last word you asked for",
    "Reduced motion: the word is simply another word",
  ],
  keys: [],
  props: [
    ["words", "string[]", "What it changes between"],
    ["index, onIndexChange", "number, (index) => void", "Which one, if you change it yourself"],
    ["look", '"sewn" | "woven" | "plain"', "Sewn with thread, woven on a label, or left in your own typeface with a line under it. Left out, it’s sewn, or woven if one of the words can’t be"],
    ["hold", "number = 2400", "Milliseconds each word stays"],
    ["duration", "number", "Milliseconds a change takes: 2100 when it’s sewn, 980 when it isn’t"],
    ["rounds", "number = 3", "Times through before it rests. 0 goes on for ever"],
    ["rule", "boolean = true", "The needle and the end of the thread under the word, or in a plain one a line"],
    ["--moon-reword-ink", "CSS colour", "The thread, and the label. Your own live colour, if left out"],
    ["--moon-reword-paper", "CSS colour = var(--card)", "What it’s sewn on. Where one stitch lies over another there’s a hair of it between them"],
    ["--moon-reword-line", "CSS colour", "The line in a plain one. Your own live colour, if left out"],
  ],
  motion: [
    ["Sewn", "2.1 s: out in 0.8, in again in 1.3, and the needle slows down for the last of it"],
    ["Woven, plain", "980 ms: the word thins to level lines, they slide along, and thicken into the next"],
    ["The sentence", "makes room over the same time"],
    ["Reduced motion", "no movement"],
  ],
  rules: [
    "One a page. Put it at the end of a line, so nothing after it has to move.",
    "Give the sentence a line height of 1.15 or more: the needle lies under the word.",
    "Words of about the same kind and length read best, and the sentence must be true with each.",
    "For figures that go up and down use RunningTotal or Stat.",
  ],
  usage: {
    imports: `import { Reword } from "@/components/moonlit/reword";`,
    code: `<h1>A better place for your <Reword words={["letters", "photographs", "plans"]} /></h1>`,
  },
};

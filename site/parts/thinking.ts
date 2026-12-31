import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "thinking",
  name: "Thinking",
  kind: "Component",
  purpose: "Shows a model’s reasoning, and where it changed its mind.",
  behaviour:
    "The thought is a line. Wherever the model says “Wait” or “Actually”, what it had just said steps aside and becomes a dead end, and the line goes on without it. Closed, the same line is a small twig with a side shoot for every idea it dropped.",
  file: "registry/moonlit/thinking.tsx",
  deps: ["lucide-react"],
  states: [
    { id: "thinking", label: "Thinking" },
    { id: "watching", label: "Watched as it thinks" },
    { id: "done", label: "Finished" },
    { id: "open", label: "Opened" },
    { id: "straight", label: "No change of mind" },
    { id: "rtl", label: "Right to left" },
  ],
  checklist: [
    "Changes of mind are found in the text itself; pass thoughts instead where you know them",
    "Closed, it says the thought it’s on, one sentence at a time and never faster than it can be read",
    "A thought that’s dropped steps aside without breaking its lines again",
    "Open, it follows the writing until you scroll up to read",
    "Dropped thoughts are announced as dropped",
    "Reduced motion: things are simply in their places",
  ],
  keys: [["Enter / Space", "Open or close it"], ["↑ ↓", "Scroll, when it’s open and long"]],
  props: [
    ["text", "string", "The reasoning so far, as it comes"],
    ["thoughts", "{ text, dropped? }[]", "Instead of text, where you know which were given up"],
    ["state", "thinking · done", "Default done"],
    ["ms", "number", "How long it took. Left out, it’s timed"],
    ["turn", "RegExp", "What a change of mind looks like, for other languages"],
    ["open · defaultOpen · onOpenChange", "boolean", ""],
    ["readThoughts", "(text, turn?) => Thought[]", "The same reading, to use on your server"],
    ["words", "Partial<Words>", "Every word in it"],
  ],
  motion: [
    ["Changing its mind", "the thought steps 14 px aside · 520 ms, greys · 640 ms, and its dead end is drawn beside it"],
    ["The twig", "a shoot is drawn · 640 ms · ease-quiet"],
    ["Opening", "520 ms · ease-quiet"],
    ["Reduced motion", "none"],
  ],
  rules: ["Show the reasoning your model gives you, not one you’ve made up.", "Leave it closed. Most people want the answer."],
  usage: {
    imports: `import { Thinking } from "@/components/moonlit/thinking";`,
    code: `<Thinking text={reasoning} state={answer ? "done" : "thinking"} />`,
  },
};

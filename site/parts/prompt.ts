import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "prompt",
  name: "Prompt box",
  kind: "Component",
  purpose: "Takes a question for an AI: the words, files, tools and which model.",
  behaviour:
    "Its switches read what you write. Say “latest” and Search comes on, and the word that did it lights up in the same blue. Point at a switch and only its own words stay lit. Turn one off and it stays off, whatever you write next.",
  file: "registry/moonlit/prompt-box.tsx",
  deps: ["@base-ui/react", "lucide-react"],
  states: [
    { id: "ask", label: "Ready" },
    { id: "lit", label: "Words that switch things on" },
    { id: "files", label: "With files" },
    { id: "busy", label: "While it answers" },
    { id: "failed", label: "Send fails" },
    { id: "long", label: "Long" },
    { id: "rtl", label: "Right to left" },
  ],
  checklist: [
    "A native textarea: undo, spelling, dictation and input methods all work",
    "What you set by hand wins over what the words say, until the question is sent",
    "Each switch tells a screen reader which words turned it on",
    "Enter sends, Shift+Enter is a new line, and nothing is sent while an input method is composing",
    "Files can be chosen, pasted or dropped; very long pasted text becomes a file",
    "A failed send keeps everything and says why",
    "Under 480 px a switch shows its name only while it’s on",
  ],
  keys: [
    ["Enter", "Send"],
    ["Shift + Enter", "New line"],
    ["Tab", "Files, each switch, the model, Send"],
    ["Space", "Turn a switch on or off"],
  ],
  props: [
    ["onSend", "({ text, files, tools, model }) => void | Promise", "Reject to keep it all and show the reason"],
    ["tools", "{ id, label, icon?, cues? }[]", "cues are the words that switch it on: strings are whole words, or give a pattern"],
    ["defaultTools · onToolsChange", "string[]", "Which are on"],
    ["models", "{ id, label, note? }[]", "Leave out for no picker"],
    ["model · defaultModel · onModelChange", "string", ""],
    ["value · defaultValue · onValueChange", "string", "The words"],
    ["busy · onStop", "boolean · () => void", "Send becomes Stop"],
    ["attach · accept · pasteAsFile", "boolean · string · number = 2000", ""],
    ["words", "Partial<Words>", "Every word in it, to change or translate"],
  ],
  motion: [
    ["A word lights", "colour and ground · 640 ms · ease-quiet, in the frame the word is finished"],
    ["Its switch", "the icon lands · 390 ms · ease-thud"],
    ["Growth", "none: a line is added as you type"],
    ["Reduced motion", "colours change at once"],
  ],
  rules: [
    "Give cues only for words that plainly need the tool. A switch that comes on for nothing is worse than none.",
    "Say what a model is for in its note, not how large it is.",
    "Use Composer for messages to people; this is for questions to a model.",
  ],
  usage: {
    imports: `import { Globe } from "lucide-react";\nimport { PromptBox } from "@/components/moonlit/prompt-box";`,
    code: `<PromptBox
  tools={[{ id: "search", label: "Search", icon: <Globe />, cues: ["latest", "today", "news"] }]}
  models={[
    { id: "quick", label: "Quick", note: "Everyday questions" },
    { id: "deep", label: "Deep", note: "Slower, for hard ones" },
  ]}
  onSend={({ text, tools, model }) => ask(text, { tools, model })}
/>`,
  },
};

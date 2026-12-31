import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "voice",
  name: "Voice",
  kind: "Component",
  purpose: "Lets someone speak to an AI, and put right a word it misheard.",
  behaviour:
    "Every word stands under its own sound. Words it wasn’t sure of are amber. Press one, or draw across several, and say only those again: the new sound goes in where they stood, and the rest is left alone. A reply is spoken from the same line, each word lighting as it’s said.",
  file: "registry/moonlit/voice.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react"],
  states: [
    { id: "try", label: "Try it" },
    { id: "listening", label: "Listening" },
    { id: "done", label: "One word unsure" },
    { id: "speaking", label: "Speaking a reply" },
    { id: "mic", label: "Your microphone" },
    { id: "long", label: "Long" },
    { id: "rtl", label: "Right to left" },
  ],
  checklist: [
    "It draws what you give it: use any speech service, and useMicrophone for how loud it is",
    "The microphone is asked for only when it’s started, and let go of when it stops",
    "Sound that hasn’t been made out yet runs on at the end, in blue",
    "A drag across words holds them all; so does Shift and Enter",
    "Words it’s unsure of are named as such to a screen reader, not only coloured",
    "What it heard is read out once, when it’s done",
    "Reduced motion: words are simply there",
  ],
  keys: [
    ["Tab", "Each word, then the buttons"],
    ["Enter / Space", "Hold a word to say it again; Shift to hold all up to it"],
    ["Escape", "Let go of the words"],
  ],
  props: [
    ["state", "idle · listening · done · speaking", ""],
    ["words", "{ text, levels, sure? }[]", "What it made out: levels are that word’s own loudness, 0 to 1"],
    ["live", "number[]", "Loudness that hasn’t been made out yet"],
    ["at", "number", "While it speaks: the word it’s on"],
    ["onStart · onStop · onSend", "() => void", ""],
    ["onAgain", "(from, to) => void", "Listen again for these words, and put the new ones in their place"],
    ["labels", "Partial<Words>", "Every word in it"],
    ["useMicrophone", "() => { levels, start, stop, error }", "How loud the microphone is, 20 times a second"],
  ],
  motion: [
    ["A word made out", "comes down from its sound · 400 ms · ease-quiet"],
    ["Speaking", "each word lights at once, and stays lit"],
    ["Reduced motion", "none"],
  ],
  rules: ["Give sure for each word if your speech service does. It’s what makes a mistake easy to find.", "Never send while words are being said again."],
  usage: {
    imports: `import { Voice } from "@/components/moonlit/voice";\nimport { useMicrophone } from "@/components/moonlit/use-microphone";`,
    code: `const mic = useMicrophone();

<Voice
  state={state}
  words={heard}
  live={mic.levels}
  onStart={mic.start}
  onStop={mic.stop}
  onAgain={(from, to) => listenFor(from, to)}
  onSend={send}
/>`,
  },
};

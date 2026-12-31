import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "ensemble",
  name: "Ensemble",
  kind: "Component",
  purpose: "Plays the parts of a piece together. Each is a braid of lines that opens as it sounds; press one to hear it alone.",
  behaviour:
    "The whole piece can be read before it is played: who comes in when, and who carries the tune. As it plays each braid turns where it is being heard. Press a name and everyone else falls quiet; press another and the two play together.",
  file: "registry/moonlit/ensemble.tsx",
  deps: ["lucide-react"],
  states: [
    { id: "four", label: "Four parts" },
    { id: "two", label: "Two" },
  ],
  checklist: [
    "The parts start on the same instant of the same clock, so they can't drift apart",
    "Names are buttons that say whether they are picked out. Pick everyone and it is everyone again",
    "The lines are one slider: arrow keys go two seconds, Page Up and Page Down ten, Space plays",
    "Silent, and nothing fetched, until Play is pressed",
    "Give peaks and the lines are there from the start; otherwise they are worked out as it loads",
    "Plays on in a background tab, and draws nothing there or off screen",
    "With nothing to hear it on, it says so and stops",
    "Reduced motion: the braids don't turn",
  ],
  keys: [
    ["→ ←", "Two seconds on · back"],
    ["Page Up · Page Down", "Ten seconds"],
    ["Home · End", "The beginning · the end"],
    ["Space", "Play · pause, with the lines focused"],
  ],
  props: [
    ["title, by", "string", "The piece, and whose it is"],
    ["parts", "{ name, src, peaks? }[]", "Two to eight recordings, all the same length. src is an address, or a function that fetches one"],
    ["seconds", "number", "How long it is"],
    ["parts[].peaks", "number[]", "Loudness from 0 to 1, about ten a second"],
    ["parts[].color", "string", "Its colour, once played. One of four when left out"],
    ["volume", "number = 0.8", "0 to 1"],
    ["onPlayingChange", "(playing) => void", "It has started or stopped"],
    ["onHeardChange", "(heard) => void", "Who is being heard, by their place in the list"],
  ],
  motion: [
    ["A part picked out", "the rest thin and fade over about 350 ms, and their sound over 150 ms"],
    ["A braid, sounding", "turns within about 90 px of where it is being heard, as far as it is loud"],
    ["Reduced motion", "no turning"],
  ],
  rules: [
    "Every recording is held in memory while it is open: for songs, not for concerts.",
    "Order them as a score does, highest first.",
    "For one recording use Score; for an album use Turntable.",
  ],
  usage: {
    imports: `import { Ensemble } from "@/components/moonlit/ensemble";`,
    code: `<Ensemble
  title="Together"
  seconds={182}
  parts={[
    { name: "Voice", src: "/together-voice.mp3" },
    { name: "Piano", src: "/together-piano.mp3" },
    { name: "Bass", src: "/together-bass.mp3" },
  ]}
/>`,
  },
};

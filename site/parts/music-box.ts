import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "music-box",
  name: "Music box",
  kind: "Component",
  purpose: "Punches what you write into a paper strip and plays it when you turn the crank.",
  behaviour:
    "The holes spell the letters, and every hole plucks the tooth above it. The comb has five notes over three octaves that never clash, so any word is a tune. Turn the crank as fast or as slowly as you like, or let it turn itself.",
  file: "registry/moonlit/music-box.tsx",
  deps: ["lucide-react"],
  states: [
    { id: "words", label: "Your words" },
    { id: "gift", label: "A message" },
    { id: "tune", label: "A tune" },
  ],
  checklist: [
    "Silent until someone turns the crank or presses Play. The sound is made in the browser; nothing is downloaded",
    "The crank by keyboard: arrows a column at a time, Page Up a whole turn, Space to start and stop",
    "Any alphabet: letters it has no holes for are drawn small and read off dot by dot",
    "Press the paper to punch a hole or patch one. By keyboard, write the words instead",
    "Turned backwards the paper goes back in silence, as in a real one",
    "Stops when the tab is put away, and draws nothing once it has rung out",
  ],
  keys: [
    ["→ ←", "On · back a column, with the crank focused"],
    ["Page Up · Page Down", "A whole turn"],
    ["Space", "Start and stop"],
    ["Home", "Back to the beginning"],
    ["Enter", "In the words: play them"],
  ],
  props: [
    ["words, defaultWords, onWordsChange", "string", "What is punched in the paper"],
    ["strip", "number[]", "A tune of your own instead: a number for each column, whose lowest bit is the top row"],
    ["onStripChange", "(strip) => void", "The strip as it is now, to keep or send"],
    ["editable", "boolean = true", "Lets people write words and punch holes"],
    ["maxLength", "number = 24", "The most letters"],
    ["color", "string", "The enamel of the box"],
    ["volume", "number = 0.7", "0 to 1"],
    ["onPlayingChange", "(playing) => void", "It has started, or stopped, turning itself"],
    ["punchWords", "(words) => number[]", "The strip some words make"],
  ],
  motion: [
    ["Crank", "one to one with your hand, eight columns to a turn; let go and it runs down within half a second"],
    ["Playing itself", "5.4 columns a second, about a turn and a half every two seconds"],
    ["A tooth", "bends as it is plucked and rings for about a second"],
  ],
  rules: [
    "For a moment worth marking: a thank-you page, an invitation, a birthday, a page that isn’t there.",
    "One to three words. Longer ones take a while to go round.",
    "Never start it by yourself: no page should make a sound nobody asked for.",
  ],
  usage: {
    imports: `import { MusicBox } from "@/components/moonlit/music-box";`,
    code: `<MusicBox defaultWords="Thank you" />`,
  },
};

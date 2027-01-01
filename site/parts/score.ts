import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "score",
  name: "Score",
  kind: "Component",
  purpose: "Plays a recording you can read: a voice note, a podcast clip or a sample, with its passages named.",
  behaviour:
    "The sound is one pen line: dry pencil ahead, wet ink behind, laid stroke by stroke as it plays. Strokes lean toward your hand as you scrub, and the passage you’re in comes forward under its brace.",
  file: "registry/moonlit/score.tsx",
  deps: ["@base-ui/react", "class-variance-authority"],
  states: [
    { id: "sketch", label: "With passages" },
    { id: "note", label: "Voice note" },
    { id: "trouble", label: "Loading, failed" },
  ],
  checklist: [
    "Never plays until asked; starting one pauses any other",
    "Peaks are worked out in the browser when they aren’t given; measurePeaks does it once, at upload",
    "Drag, flick or tap with a mouse, pen or finger; the playhead stays exactly under it, and the page still scrolls up and down",
    "A slider to assistive tech, read as “10 seconds of 21 seconds, The long table”; it never counts aloud while playing",
    "Each passage is a button; a name that has no room steps aside, then hides, and its button stays",
    "Escape, or a cancelled gesture, puts the recording back where it was",
    "Loading and failed states, with Try again; a file that plays but can’t be read is drawn as an even line",
    "Nothing runs while it’s idle, and nothing is drawn off screen",
    "Reduced motion: no lean, swing or soaking; the ink is simply where the sound is",
  ],
  keys: [
    ["Space / Enter", "Play or pause, on the line"],
    ["← →", "Back or on 1 second (5 in recordings over a minute)"],
    ["Shift + ← →", "Five times as far"],
    ["Page Up / Page Down", "Previous or next passage"],
    ["Home / End", "Start or end"],
    ["Escape", "While dragging: back to where it was"],
  ],
  props: [
    ["src", "string | () => string | Promise<string>", "The recording, or a function that fetches its URL when first needed"],
    ["label", "string", "Required. What the recording is: “Piano sketch 2”"],
    ["peaks", "number[]", "Loudness from start to end, 0–1. Worked out from the file when left out"],
    ["duration", "number", "Seconds. Give it with peaks, so nothing loads before Play"],
    ["passages", "{ name, start, end?, id? }[]", "Seconds. A passage ends at the next one unless you say otherwise"],
    ["defaultTime", "number = 0", "Where to start, in seconds"],
    ["size", "md · sm", "A sheet with named passages, or one row for a message or a list"],
    ["speeds", "number[] = [1, 1.25, 1.5, 2]", "[] takes the speed button away. Pitch is kept"],
    ["audibleScrub", "boolean = true", "Hear it under your hand when you scrub while it’s playing (up to 4 minutes long)"],
    ["onPlayingChange · onTimeChange · onPassageChange", "callbacks", "onTimeChange runs about four times a second, and on every seek"],
    ["ScoreLine", "component", "The drawing alone: peaks, progress, pace, breaks, size"],
    ["measurePeaks", "(file: ArrayBuffer, count?) => Promise", "Returns { peaks, duration } to store with the file"],
  ],
  motion: [
    ["Ink", "laid at the speed of the sound, up and down every stroke; soaks in over 1500 ms"],
    ["Jump", "the playhead is there at once and the ink runs after it · critically damped, about 500 ms"],
    ["Lean", "a spring per stroke, stiffness 330 to 160, damping ratio 0.59; tall strokes are slower and settle last"],
    ["Throw", "keeps the speed it was let go with, over 0.35 px/ms · decays in 150 ms · can be caught"],
    ["Past an end", "the playhead stays put and bends up to 24 px toward the hand · spring 300/19"],
    ["Passage", "strokes stand 13% taller; the brace is inked in 680 ms; the name grows from 56% over 520 ms · ease-quiet"],
    ["Pause", "the resting pen leaves a small blot · 1100 ms"],
    ["End", "the closing bar is inked, thin then thick, and the playhead fades · 560 ms"],
    ["Arrival", "strokes stand up from the line, left to right · 720 ms each, 460 ms apart end to end"],
    ["Reduced motion", "positions change at once; names and tones fade in about 100 ms"],
  ],
  rules: [
    "Store peaks and duration with the file (measurePeaks at upload). Without them the whole file is downloaded and decoded to draw it, so always give them for long recordings.",
    "Say what the recording is in label: who, or what, not “Audio”.",
    "Name passages in a word or three. Put descriptions beside the player, not in the name.",
    "Use size=\"sm\" in threads and lists, and give passages only at size=\"md\", where they are named.",
    "Give a transcript beside spoken recordings; the drawing shows loudness, not words.",
    "Load Newsreader, with its italic, as --font-newsreader for passage names. Without it, a serif such as Georgia stands in.",
  ],
  usage: {
    imports: `import { Score } from "@/components/moonlit/score";`,
    code: `<Score
  label="Piano sketch 2"
  src="/audio/piano-sketch-2.mp3"
  passages={[
    { name: "First frost", start: 0 },
    { name: "The long table", start: 6.4 },
    { name: "Lamps out", start: 12.9 },
  ]}
/>

<Score size="sm" label="Voice note from Ines" src={() => getSignedUrl(note.id)} />`,
  },
};

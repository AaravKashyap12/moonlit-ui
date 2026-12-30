import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "turntable",
  name: "Turntable",
  kind: "Component",
  purpose: "Plays a few songs from a record you can read: put the needle where it looks loud.",
  behaviour:
    "The grooves are cut from the sound itself, so loud parts are wide and bright, quiet parts are dark, and songs have a smooth band between them. Lift the arm and put it down anywhere, hold the record and turn it by hand, or press Stop and hear it slow down. A second side can be turned over to.",
  file: "registry/moonlit/turntable.tsx",
  deps: [],
  states: [
    { id: "deck", label: "Deck" },
    { id: "compact", label: "No list" },
    { id: "plain", label: "Plain label" },
  ],
  checklist: [
    "One turn is 1.8 seconds, as on a real record, so the needle is always over the groove you are hearing",
    "The needle is a slider: arrow keys move it five seconds, Page Up and Page Down fifteen, Home and End to the first and last song, Escape puts it back on its rest",
    "Start, Stop, speed and every song are buttons with names; the song that starts is said once",
    "Silent until asked. No sound is fetched before the first press, and one song is held at a time with its neighbours",
    "Works in a background tab; stops drawing when it is off screen, and stops completely when the record does",
    "A song that can't be loaded says so, and the rest still play",
    "Reduced motion: the record stands still and the arm goes straight to its place",
  ],
  keys: [
    ["→ ←", "Five seconds on or back, with the needle focused"],
    ["Page Up · Page Down", "Fifteen seconds"],
    ["Home · End", "First · last song"],
    ["Esc", "Arm back on its rest"],
  ],
  props: [
    ["title, artist", "string", "Printed on the label and shown underneath"],
    ["tracks", "{ title, src, seconds, peaks? }[]", "The songs on this side, in order. src is a URL, or a function that fetches one"],
    ["tracks[].peaks", "number[]", "Loudness from 0 to 1, about twenty a second. Without it the grooves are even until the song has loaded"],
    ["label", "ReactNode", "Your own label, drawn to fill a circle: an <img> or an SVG"],
    ["labelColor", "string", "Colour of the plain label"],
    ["flip, flipLabel", "tracks, ReactNode", "The songs on the other side, and its label. Puts in a button that turns the record over"],
    ["side", "string = \"A\"", "Goes in front of each number"],
    ["volume, crackle", "0 to 1 = 0.8, boolean = true", "Loudness, and the small noise between songs"],
    ["list", "boolean = true", "The songs, listed under the deck"],
    ["onPlayingChange, onTrackChange", "(playing) => void, (index | null) => void", "Follow it from outside"],
    ["onFlip", "(over) => void", "The record has been turned over"],
    ["ref", "{ play, stop, flip, cue(track, seconds?) }", "Work it from outside"],
  ],
  motion: [
    ["Platter", "0 to 33⅓ in 550 ms, and down in 950 ms; the pitch goes with it"],
    ["Arm", "lifts in 130 ms, crosses on a critically damped spring of about 600 ms, comes down in 220 ms"],
    ["Turned over", "comes up off the platter, over, and down · 1050 ms, once the arm is clear"],
    ["A hand on the record", "one to one, forwards and backwards; let go and the motor takes it again"],
    ["Dots on the platter's edge", "spaced so that at 33⅓ they stand still on a 60 Hz screen, as they do under a strobe lamp"],
    ["Reduced motion", "nothing turns or swings"],
  ],
  rules: [
    "Three to eight songs read best; with more, the bands get too thin to aim at.",
    "Give peaks, so people can see the record before anything is downloaded.",
    "For a voice note or one long recording use Score instead.",
  ],
  usage: {
    imports: `import { Turntable } from "@/components/moonlit/turntable";`,
    code: `<Turntable
  title="The Long Table"
  artist="Ada Okafor"
  tracks={[
    { title: "Low water", src: "/low-water.mp3", seconds: 214 },
    { title: "Lanterns", src: "/lanterns.mp3", seconds: 187 },
  ]}
/>`,
  },
};

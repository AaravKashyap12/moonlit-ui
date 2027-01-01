import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "prints",
  name: "Prints",
  kind: "Component",
  purpose: "A handful of pictures on a table: for a gallery, a moodboard, a team page or the photographs in a message.",
  behaviour:
    "They lie crooked, where they were put down. The one under your hand lifts, squares up and comes forward, and the prints it was lying against give way a little. Gather them and they are knocked into a pile, or lay them out in rows; every print remembers its place.",
  file: "registry/moonlit/prints.tsx",
  deps: ["lucide-react"],
  states: [
    { id: "night", label: "Six prints" },
    { id: "team", label: "A team" },
    { id: "message", label: "In a message" },
  ],
  checklist: [
    "Takes ordinary images: a URL, what it shows, and a few words for the foot",
    "Drag a print anywhere and it stays there, at the angle it was let go; onPlacesChange gives you the places to keep",
    "The point you take hold of stays under your finger, and the paper swings and tips behind it",
    "Any move can be caught, reversed or changed halfway; a print carries on from where it is",
    "Choose one to hold it up at the size of the table: step through the rest, turn it over, select what is written on it",
    "On a phone, a swipe up or down scrolls the page; sideways, or after a short hold, moves a print. Held up, a swipe shows the next",
    "One tab stop, then arrow keys. Focus returns to the print you were holding",
    "A picture that never arrives is described on the paper in its place",
    "The first arrangement is plain CSS, so it is there before any script; nothing runs once the prints are still, or while they are off screen",
    "Reduced motion: every change is immediate, with a 120 ms fade",
  ],
  keys: [
    ["← → ↑ ↓", "Next or previous print; laid out, ↑ ↓ move by a row"],
    ["Enter / Space", "Hold the print up, or put it back"],
    ["← → while one is held up", "The one before or after"],
    ["Shift + ← → ↑ ↓", "Push the print aside, an eighth of its width at a time"],
    ["Home / End", "First or last print"],
    ["Escape", "Put it back; while dragging, back to where it was"],
  ],
  props: [
    ["prints", "Print[]", "Required. { id, src, alt, caption?, back?, x?, y?, turn? }. back is written on the other side and adds Turn over"],
    ["x · y · turn", "number", "On a print: where it was put down, in print widths from the middle, and its angle in degrees. Later prints lie on top. Scattered for you when left out, the same way every time"],
    ["label", "string", "Required. Names the set: “One night at Ferrow”"],
    ["arrangement · defaultArrangement · onArrangementChange", "table · pile · sheet", "Starts on the table"],
    ["onPlacesChange", "(places: Record<string, { x, y, turn }>) => void", "Runs when a print is moved on the table. Store it, and give it back on each print"],
    ["onChoose", "(print, event) => void", "event.preventDefault() leaves it on the table, to open it your own way"],
    ["ratio", "number = 1", "Width over height of the pictures. All are cropped to it"],
    ["printWidth", "number = 200", "The widest a print gets, in pixels. They shrink to fit"],
    ["columns", "[narrow, wide]", "Prints across when laid out, under and over 520 px. Worked out when left out"],
    ["controls", "boolean = true", "The row underneath. Without it, set arrangement yourself"],
    ["--prints-ground", "CSS colour", "What the prints lie on, if it isn’t --card. The others fade towards it while one is held up"],
  ],
  motion: [
    ["Under the hand", "rises 5 px and 3%, and squares up · spring k150, damping ratio 0.9; the turn is looser (k135, 0.74) and settles last"],
    ["Neighbours", "give way by a ninth of the overlap, 9 px at most, and turn by up to 1.1°"],
    ["In the hand", "1:1 at the point you hold. Swings on k105, ratio 0.6, and tips up to 11° with its speed"],
    ["Let go", "slides on for 150 ms of its speed · k58, close to critically damped"],
    ["Past the edge of the table", "follows at a third of the distance"],
    ["Gathering", "k50 to k84, a different one for each print, so they come in one after another; then pushed square from the side, raised, and knocked down once · about 1.2 s in all"],
    ["Laying out, going back", "the same springs; each print rises on the way and lands"],
    ["Held up", "k78 to k88, about 90% there in 350 ms"],
    ["Turning over", "k46, ratio 0.86, darkening as it leaves the light"],
    ["Reduced motion", "changes are immediate, with a 120 ms fade"],
  ],
  rules: [
    "Between four and twelve prints. For more, use a Lightbox, which is built for looking through a long set.",
    "Say what each picture shows in alt; the caption is for what you’d pencil on it, in two or three words. A long one is cut short.",
    "Don’t put anything on the back that people need. It’s for a note, a date, a credit.",
    "Pictures of one shape sit best together. Set ratio to suit them, and keep faces away from the edges.",
    "Give images at about twice the size they’re held up at; on a wide table that is around 900 px.",
    "Load Newsreader, with its italic, as --font-newsreader for the pencil. Without it, a serif such as Georgia stands in.",
  ],
  usage: {
    imports: `import { Prints } from "@/components/moonlit/prints";`,
    code: `<Prints
  label="One night at Ferrow"
  prints={[
    { id: "gate", src: "/ferrow/gate.jpg", alt: "A field gate standing ajar in new snow", caption: "First snow, 3.40" },
    { id: "mere", src: "/ferrow/mere.jpg", alt: "The moon over black water, a boat full of snow", caption: "Moon on the mere" },
    { id: "fog", src: "/ferrow/fog.jpg", alt: "Telegraph poles going away into fog", caption: "Fog, six o'clock", back: "Could hear the wires." },
  ]}
/>

// keep where people put them
<Prints
  label="Moodboard"
  prints={board.map((p) => ({ ...p, ...places[p.id] }))}
  onPlacesChange={setPlaces}
/>`,
  },
};

import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "trip",
  name: "Journey",
  kind: "Section",
  wide: true,
  purpose: "A journey with its changes, and how late any part of it can be before the rest falls down.",
  behaviour:
    "Each part is a bar on one length of time, with the room for changing between them. Make one of them late, and everything after it is pushed along, until something goes without you and you are on the next one. It says the minute at which that happens, and what time you’d be there if it did. Leave earlier, and see how much room that buys.",
  file: "registry/moonlit/trip.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react", "motion"],
  states: [
    { id: "plan", label: "As planned" },
    { id: "late", label: "Forty minutes late" },
    { id: "lost", label: "When there isn’t another" },
  ],
  checklist: [
    "Finds the breaking minute for any part, and not only the first",
    "Counts how long it takes to change, and not only the gap",
    "The one you missed stays, in outline",
    "If there’s no later one, it says tomorrow",
    "Every part is read out with its new times",
  ],
  keys: [
    ["← →", "A minute more or less late"],
    ["Tab · Enter", "Make another part of it the late one"],
  ],
  props: [
    ["legs", "TripLeg[]", "by, from, to, name, leaves, arrives, minutes to change, and the later ones"],
    ["earlier", "{ leaves, arrives }", "The first one before the first one"],
    ["defaultLate, most", "number = 0, 90", ""],
    ["locale", "string", ""],
  ],
  motion: [
    ["The rest of it", "is pushed along, one part after another · 620 ms, or 160 ms under a hand · cubic-bezier(.2,.8,.12,1)"],
    ["Reduced motion", "it is there"],
  ],
  rules: [
    "Use the real time it takes to change there, with a bag.",
    "Give the later ones for every part that has any. They are what this is for.",
  ],
  usage: {
    imports: `import { Trip } from "@/components/moonlit/trip";`,
    code: `<Trip
  legs={[
    { id: "1", by: "train", from: "Home", to: "Port of Aske", name: "the train", leaves: new Date("2027-03-12T09:10"), arrives: new Date("2027-03-12T13:40") },
    { id: "2", by: "boat", from: "Port of Aske", to: "Norhavn", name: "the boat", change: 20, leaves: new Date("2027-03-12T14:30"), arrives: new Date("2027-03-12T17:45"),
      later: [{ leaves: new Date("2027-03-12T18:30"), arrives: new Date("2027-03-12T21:45") }] },
  ]}
/>`,
  },
};

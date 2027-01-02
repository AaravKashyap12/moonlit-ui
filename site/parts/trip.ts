import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "trip",
  name: "Journey",
  kind: "Section",
  wide: true,
  purpose: "A journey with its changes, and how late any part of it can be before the rest falls down.",
  behaviour:
    "The day is the picture, from the morning on the left to the night on the right, and every train, boat and bus stands at the minute it gets in. Take hold of one and pull it along. The platform after it closes up, until something goes without you and the rest of the day slides on into the dark. It says the minute at which that happens, and what time you’d be there if it did. Leave earlier, and see how much room that buys.",
  file: "registry/moonlit/trip.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react", "motion"],
  states: [
    { id: "plan", label: "As planned" },
    { id: "late", label: "Forty minutes late" },
    { id: "lost", label: "When there isn’t another" },
    { id: "air", label: "On foot, by bus, by air and by car" },
  ],
  checklist: [
    "Finds the breaking minute for any part, and not only the first",
    "Counts how long it takes to change, and not only the gap",
    "A platform is exactly as long as the wait on it, and the one you missed is seen going",
    "If there’s no later one, it says tomorrow, and you are on the pier all night",
    "The sun sets when it does on that date, and the moon is the one there is that night",
    "Every part is read out with its new times, and the picture is never the only way to know",
  ],
  keys: [
    ["← →", "On the ruler: a minute more or less late"],
    ["Tab · Enter", "Make another part of it the late one"],
  ],
  props: [
    ["legs", "TripLeg[]", "by, from, to, name, leaves, arrives, minutes to change, and the later ones"],
    ["earlier", "{ leaves, arrives }", "The first one before the first one"],
    ["defaultLate, most", "number = 0, 90", ""],
    ["sun", "{ rises, sets }", "For the sky. Left out, it’s worked out from the date, for about as far north as London"],
    ["locale", "string", ""],
  ],
  motion: [
    ["The rest of the day", "slides along to where it would be, and lights its lamps as it gets dark · 1.25 s, slowing all the way"],
    ["Under a hand", "what you hold keeps up with it · 260 ms"],
    ["Reduced motion", "it is there"],
  ],
  rules: [
    "Use the real time it takes to change there, with a bag.",
    "Give the later ones for every part that has any. They are what this is for.",
    "It can be a train, a boat, a bus, a plane, a car, or you on foot. Each is drawn as what it is.",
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

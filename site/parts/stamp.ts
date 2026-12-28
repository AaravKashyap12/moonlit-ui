import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "stamp",
  name: "Stamp",
  kind: "Component",
  purpose: "Marks a final status on a document: Paid, Approved, Received, Void.",
  behaviour: "Struck like a postmark: its shadow gathers as it comes down, the ink lands wet and slowly dries, and the moon above the word is in the phase it had on that date.",
  file: "registry/moonlit/stamp.tsx",
  deps: [],
  states: [
    { id: "invoice", label: "Mark as paid" },
    { id: "inks", label: "Inks" },
    { id: "sizes", label: "Sizes" },
  ],
  checklist: [
    "Read as a status in its own words: “Paid, 14 Dec 2026, Northfield Studio”",
    "The moon is worked out from the date, right to within about half a day",
    "On dark paper the pale ink draws the moon’s light instead of the night",
    "Lands again whenever the word, date or ink changes",
    "The pressure is seeded from the words, so the ink never shifts or crawls",
    "Small still badge for tables, in the same ink and lettering",
    "Impression simply appears under reduced motion",
  ],
  keys: [],
  props: [
    ["children", "string", "The status word, written normally"],
    ["date", "string | Date", "Printed under the word; also sets the moon"],
    ["around", "string | [top, bottom]", "Words round the ring, such as a name and a reference"],
    ["waves", "boolean", "The wavy lines of a cancelled letter, off to the right; they take no room"],
    ["ink", "oxblood · green · blue · graphite", "Defaults from the word: paid, overdue, void → oxblood; approved → green; received → blue"],
    ["size", "badge · sm · md · lg", "96, 132 or 188 px across; badge is for tables and never animates"],
    ["rotate", "number = −8", "Degrees"],
    ["appear", "boolean = true", "Land on first mount; false lands only on change"],
    ["animate", "boolean = true", "false never animates"],
    ["delay", "number", "ms before landing, to stagger several"],
  ],
  motion: [
    ["Shadow", "gathers and sharpens over 190 ms, then lifts away by 400"],
    ["Contact", "the ink is there at 190 ms; the rubber gives 3% and settles on --moon-ease-thud"],
    ["Drying", "wet and dark at contact, down to its own colour over 1.5 s"],
    ["Reduced motion", "the impression is simply there"],
  ],
  rules: [
    "Use a stamp for a final state only: Paid, Approved, Received, Void.",
    "Keep it to one word. Put detail in the date or round the ring, not in the word.",
    "Place it over the document it marks, not in a toolbar.",
    "Use size=\"badge\" in tables and lists; it does not animate.",
    "Set appear={false} on pages that load already stamped, so only real changes land.",
  ],
  usage: {
    imports: `import { Stamp } from "@/components/moonlit/stamp";`,
    code: `<Stamp date="14 Dec 2026" around={["Northfield Studio", "INV-2041"]}>Paid</Stamp>
<Stamp size="badge">Approved</Stamp>`,
  },
};

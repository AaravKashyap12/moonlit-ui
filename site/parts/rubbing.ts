import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "rubbing",
  name: "Rubbing",
  kind: "Component",
  purpose: "Hides a few words under a sheet of paper. Rub it with the pencil and they come up, like a coin.",
  behaviour:
    "Lead catches on what stands up, and most of all on its edges, so one pass gives a grey hint and three give the words. When enough can be read the code is written out underneath, ready to copy.",
  file: "registry/moonlit/rubbing.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react"],
  states: [
    { id: "code", label: "A code" },
    { id: "coin", label: "A coin" },
    { id: "answer", label: "An answer" },
  ],
  checklist: [
    "A mouse, a finger or a pen. What is rubbed stays rubbed",
    "A button that does the rubbing, for anybody who can't or would rather not",
    "A screen reader is told what it says once it has been found, and is given the button until then",
    "The first strokes are made by themselves, so people see what to do",
    "White paper and lead by day, black paper and white wax by night",
    "Without WebGL the words are printed when they are found. Reduced motion: rubbed all at once",
  ],
  keys: [["Enter", "On the button: rubs all of it"]],
  props: [
    ["says", "string", "What is under the paper"],
    ["small", "string", "A line in small letters: under the words on a plate, round the rim of a coin"],
    ["picture", "string", "A picture in the middle of a coin. Its darkness is what stands up"],
    ["shape", "\"plate\" | \"coin\" = \"plate\"", "What is under there"],
    ["invitation", "string", "The words to begin with"],
    ["reward", "ReactNode", "Said when it has been found"],
    ["copy", "boolean = true", "A button to copy the words"],
    ["onFound", "() => void", "Enough has been rubbed to read it"],
    ["hint", "boolean = true", "Makes the first strokes by itself"],
    ["ref.rub()", "() => void", "Rubs all of it"],
  ],
  motion: [
    ["The pencil", "is where your hand is, with nothing in between"],
    ["Rub it for me", "2.3 s, to and fro across the sheet. Take hold of it and it is yours"],
    ["Reduced motion", "no movement"],
  ],
  rules: [
    "For something nice to find: a code, an answer, a small secret. Never for a price or a term people must see.",
    "The words are in the page, so this keeps a surprise, not a secret.",
    "Up to about twelve letters.",
  ],
  usage: {
    imports: `import { Rubbing } from "@/components/moonlit/rubbing";`,
    code: `<Rubbing says="SPRING20" small="20% off until June" />`,
  },
};

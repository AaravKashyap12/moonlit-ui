import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "variations",
  name: "Picture variations",
  kind: "Component",
  purpose: "Shows four generated pictures, and asks for more in between them.",
  behaviour:
    "The cross where the four meet is the handle. Drag it and the one you like grows as the others give way, and the next four are made in just those proportions. It says what you can see but would find hard to put into words.",
  file: "registry/moonlit/picture-variations.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react"],
  states: [
    { id: "four", label: "Four to choose from" },
    { id: "wide", label: "Wide" },
    { id: "busy", label: "Making more" },
    { id: "rtl", label: "Right to left" },
  ],
  checklist: [
    "How much of each is shown as a number and said in words as it’s dragged",
    "At the end of its travel, what’s been pushed aside counts for nothing",
    "Any one of the four can be used as it is",
    "Moves by arrow key, both ways; Home puts it back in the middle",
    "New pictures start even again",
    "Pictures can be addresses, or drawn by you",
  ],
  keys: [
    ["Arrow keys", "Move the cross"],
    ["Home / Escape", "Back to the middle"],
    ["Enter", "On a picture: use it"],
  ],
  props: [
    ["pictures", "4 × { id, alt, src? | node? }", "Top left, top right, bottom left, bottom right"],
    ["onMore", "(mix) => void", "Four numbers that come to 1, in the same order"],
    ["onUse", "(id) => void", ""],
    ["busy", "boolean", ""],
    ["ratio", "number = 1", "Width over height"],
    ["words", "Partial<Words>", "Every word in it"],
  ],
  motion: [
    ["Dragging", "one to one with the hand"],
    ["Going back to the middle", "700 ms · ease-glide"],
    ["A new picture", "laid down from the top · 900 ms, 110 ms apart · ease-quiet"],
    ["Reduced motion", "none"],
  ],
  rules: ["Use the proportions: as weights on the four seeds or image prompts, not as a hint in the words.", "Describe each picture in alt; it’s how someone who can’t see them chooses."],
  usage: {
    imports: `import { PictureVariations } from "@/components/moonlit/picture-variations";`,
    code: `<PictureVariations pictures={four} busy={busy} onMore={(mix) => generate({ images: four, weights: mix })} onUse={use} />`,
  },
};

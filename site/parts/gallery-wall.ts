import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "gallery-wall",
  name: "Gallery wall",
  kind: "Component",
  purpose: "Hangs pictures of any shape together without cropping them. Brush past and they swing on their nails.",
  behaviour:
    "The first picture goes in the middle, and each of the rest in the place that keeps the group closest, with the same gap all round. Take a frame by its edge and it turns under your hand. One of them hangs a little crooked, until somebody straightens it.",
  file: "registry/moonlit/gallery-wall.tsx",
  deps: [],
  states: [
    { id: "wall", label: "Eight pictures" },
    { id: "white", label: "A pale wall" },
  ],
  checklist: [
    "Nothing is cropped, whatever shape it is",
    "Wide on a wide wall, tall on a phone, and rehung only when the wall changes a good deal",
    "A list of pictures, each with your alt text, in the order you give",
    "Keyboard: Tab goes round them, left and right turn one on its nail, Enter opens it if it can be opened",
    "Pictures are loaded as they are needed, and their places are kept from the start",
    "Nothing runs once the last frame is still",
    "Reduced motion: they don't swing, and can still be turned",
  ],
  keys: [
    ["Tab", "To the next picture"],
    ["← →", "Turn it a little on its nail"],
    ["Enter", "Choose it, when there is onChoose"],
  ],
  props: [
    ["pictures", "{ src, alt, width, height, title?, weight? }[]", "Two to twenty. The first hangs in the middle, and largest"],
    ["label", "string", "What they are of, or whose"],
    ["pictures[].weight", "number", "How large it hangs beside the others: 2 has twice the area"],
    ["frames", "(\"black\" | \"white\" | \"steel\" | \"blue\")[]", "The mouldings, used in turn"],
    ["wall", "string = \"#17443f\"", "The colour of the wall"],
    ["gap", "number = 18", "Pixels between frames on a wall 800 wide"],
    ["onChoose", "(picture, index) => void", "Makes each frame a button"],
  ],
  motion: [
    ["Brushed past", "swings as far as you were fast, and is still in about three seconds"],
    ["Turned by hand", "one to one. Let go gently and it stays; on the move, and it swings"],
    ["Level", "within half a degree it goes level by itself"],
    ["Rehung", "640 ms"],
  ],
  rules: [
    "Put the picture that matters first.",
    "Mix shapes. Eight of the same are better in a plain grid.",
    "For pictures people sort and pick up use Prints; to see one large use Lightbox.",
  ],
  usage: {
    imports: `import { GalleryWall } from "@/components/moonlit/gallery-wall";`,
    code: `<GalleryWall
  label="From the studio"
  pictures={[
    { src: "/houses.avif", alt: "Three tall houses at dusk", width: 840, height: 1190 },
    { src: "/lemons.avif", alt: "Lemons in a bowl", width: 1800, height: 1200 },
    { src: "/hare.avif", alt: "A hare on a hill", width: 1260, height: 840 },
  ]}
/>`,
  },
};

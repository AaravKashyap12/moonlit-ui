import type { PartMeta } from "@/site/parts/types";

export const part: PartMeta = {
  id: "crop",
  name: "Crop frame",
  kind: "Component",
  purpose: "Crops a picture for every shape at once. Draw round what matters, and each is cut to keep it.",
  behaviour:
    "Mark the picture as a picture editor would, with a loop round what has to stay. The banner, the post, the story and the avatar all move to it together. A shape that can’t hold it all says how much is lost, and any one can be pulled into place by hand.",
  file: "registry/moonlit/crop-frame.tsx",
  deps: ["lucide-react"],
  states: [
    { id: "one", label: "One thing that matters" },
    { id: "both", label: "Too much for one shape" },
  ],
  checklist: [
    "One loop for every shape: each is cut round it, inside the picture’s edges",
    "Says when a shape can’t hold it all, and how much is cut off",
    "Draw it again whenever you like, or move and stretch the loop you have",
    "Point at a cut to see where it comes from in the picture",
    "Pull any cut into place by hand, and put it back with one press",
    "Close, Medium or Wide: how much room is left round it",
    "Gives plain numbers, 0 to 1, that a server or CSS can use",
    "A slip of the hand is not a loop, and changes nothing",
    "Everything can be done by keyboard: the loop and each cut take the arrow keys",
    "Reduced motion: the cuts change at once",
  ],
  keys: [
    ["Arrow keys, on the loop", "Move it"],
    ["Shift + arrow keys", "Stretch it"],
    ["Arrow keys, on a cut", "Move that cut alone"],
  ],
  props: [
    ["src, alt", "string", "Required. The picture"],
    ["shapes", "{ id, label, ratio, round }[]", "The shapes you need. A banner, a post, a story and an avatar if left out"],
    ["keep, defaultKeep", "{ x, y, w, h }", "What must stay, 0 to 1 across and down"],
    ["onValueChange", "({ keep, crops }) => void", "crops has a box for each shape, 0 to 1"],
    ["ratio", "number", "The picture’s width over its height, so that nothing moves as it loads"],
    ["cropTo", "(keep, picture, shape, room) => Box", "The sum alone, for your server"],
  ],
  motion: [
    ["The cuts", "all go to the new loop together in 760 ms, quick at first"],
    ["The loop", "the shake is taken out of the line as you let go · 300 ms"],
    ["Pulling a cut", "none: the picture is where the hand is"],
    ["Pointing at a cut", "the rest of the picture dims over 340 ms"],
  ],
  rules: [
    "Store what must stay as well as the cuts. When you add a shape next year, it is already cropped.",
    "Offer only shapes you use.",
    "Keep the original. This part never changes the picture itself.",
  ],
  usage: {
    imports: `import { CropFrame } from "@/components/moonlit/crop-frame";`,
    code: `<CropFrame
  src={photo.url}
  alt={photo.alt}
  ratio={photo.width / photo.height}
  shapes={[
    { id: "card", label: "Card", ratio: 4 / 3 },
    { id: "face", label: "Avatar", ratio: 1, round: true },
  ]}
  onValueChange={({ keep, crops }) => save(keep, crops)}
/>`,
  },
};

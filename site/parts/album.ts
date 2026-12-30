import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "album",
  name: "Album",
  kind: "Component",
  purpose: "Photographs set like type: whole, in lines filled from edge to edge, with each day's date as a word in the line.",
  behaviour:
    "A date stands in front of its first picture, so a day with one picture takes one picture's room, not a row and a heading. The lines are broken by looking at all of them at once, so none is much taller than the next. Make them smaller or larger and the pictures run on into their new lines.",
  file: "registry/moonlit/album.tsx",
  deps: ["lucide-react"],
  states: [
    { id: "year", label: "A year" },
    { id: "plain", label: "Without dates" },
  ],
  checklist: [
    "Nothing is cropped, and the order is the order you read in",
    "Buttons, a pinch, or the wheel with Control held. The picture you were looking at stays where it is",
    "A date is never left at the end of a line",
    "Each day is a group with its date and how many pictures, for a screen reader",
    "Pictures load as they come near, in places that are already the right size",
    "Reduced motion: they are simply in their new lines",
  ],
  keys: [["Tab", "Smaller, Larger, and then the pictures if they can be opened"]],
  props: [
    ["pictures", "{ src, alt, width, height, date?, id? }[]", "In the order they should be read. date is \"2027-05-12\""],
    ["label", "string", "What the pictures are of, or whose"],
    ["size, defaultSize, onSizeChange", "number = 3", "How large, from 0 to 5"],
    ["onChoose", "(picture, index) => void", "A picture was chosen: open it. They become buttons"],
    ["gap", "number = 6", "Space between pictures, in pixels"],
    ["controls", "boolean = true", "The name, and the buttons for smaller and larger"],
    ["locale", "string", "How the dates are written"],
  ],
  motion: [
    ["Another size", "640 ms, each picture from where it was to where it is"],
    ["Reduced motion", "none"],
  ],
  rules: [
    "Give every picture its true width and height: the lines are worked out from them before anything has loaded.",
    "For a few pictures that belong together use GalleryWall. This is for many.",
    "Open pictures in Lightbox.",
  ],
  usage: {
    imports: `import { Album } from "@/components/moonlit/album";`,
    code: `<Album
  label="This year"
  pictures={[
    { src: "/gate.avif", alt: "A gate in the snow", width: 960, height: 640, date: "2027-01-16" },
    { src: "/lemons.avif", alt: "Lemons in a bowl", width: 1800, height: 1200, date: "2027-03-02" },
  ]}
/>`,
  },
};

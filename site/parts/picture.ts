import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "picture",
  name: "Picture",
  kind: "Component",
  purpose: "An image that arrives as dots, which divide until they are the photograph.",
  behaviour:
    "Twenty-four dots across stand in for the picture, in its own colours, from a line of text that comes with the page. When the file is here each dot divides into four, and again, until it is sharp. Nothing is blurred and nothing jumps.",
  file: "registry/moonlit/picture.tsx",
  deps: ["lucide-react"],
  states: [
    { id: "one", label: "One picture" },
    { id: "wall", label: "Several" },
    { id: "failed", label: "Didn't load" },
  ],
  checklist: [
    "Keeps its space from the start, so nothing on the page moves",
    "A picture that is already there, or arrives out of sight, is simply shown",
    "A real <img> with your alt text: it can be dragged, saved and searched for",
    "If it can't be loaded it says so, keeps its dots and offers to try again",
    "One WebGL context for the whole page, let go of when every picture is in",
    "Without WebGL, or from a site that can't be read, it fades in over its own colours",
    "Reduced motion: a short fade",
  ],
  keys: [],
  props: [
    ["src", "string?", "The picture. Leave it out while there isn't one yet"],
    ["alt", "string", "What it shows. \"\" if it says nothing"],
    ["width, height", "number", "Its own size, or any two numbers in proportion"],
    ["tiny", "string", "The first dots, about 330 letters. Grey dots without it"],
    ["duration", "number = 1400", "Milliseconds from the first dots to the photograph"],
    ["tinyFrom", "(file | url) => Promise<{ tiny, width, height }>", "Makes tiny in a browser, when someone uploads a picture"],
    ["encodeTiny", "(pixels, across, down) => string", "Makes tiny in a build, from a picture shrunk to 24 across"],
    ["…", "img props", "srcSet, sizes, loading and the rest go to the <img>"],
  ],
  motion: [
    ["Waiting", "a slow swell through the dots, only while it is loading and on screen"],
    ["Dividing", "1400 ms from the middle outwards, each dot in its own time; four or five divisions, whatever the size asks for"],
    ["Reduced motion", "still dots, then a 120 ms fade"],
  ],
  rules: [
    "Make tiny when the picture is saved and keep it beside the address.",
    "Give the box a background close to your page's: the dots are set on it.",
    "For small round portraits use Avatar.",
  ],
  usage: {
    imports: `import { Picture } from "@/components/moonlit/picture";`,
    code: `<Picture
  src="/lemons.avif"
  alt="Lemons in a blue and white bowl"
  width={1800}
  height={1200}
  tiny={photo.tiny}
/>

// once, when it is uploaded
const { tiny, width, height } = await tinyFrom(file);`,
  },
};

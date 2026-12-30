import type { PartMeta } from "@/site/parts/types";

export const part: PartMeta = {
  id: "text-size",
  name: "Text size",
  kind: "Component",
  purpose: "Finds the size somebody can read with ease, by an optician’s chart.",
  behaviour:
    "Press the smallest line you can read. People read with ease at about twice the size of the smallest print they can make out, so the page is set to that. Your eyes, your screen and how far away it is are all in the one press.",
  file: "registry/moonlit/text-size.tsx",
  deps: ["lucide-react"],
  states: [
    { id: "chart", label: "To begin with" },
    { id: "set", label: "Set for somebody" },
  ],
  checklist: [
    "One press, with no small, medium and large to guess between",
    "The page below is set at once, in your own words",
    "Never smaller than the page was. If it was large enough already, it says so",
    "Then a pixel at a time, for taste",
    "The lines are short words that can’t be guessed from one another",
    "Lines keep their true size where a browser won’t set type that small",
    "Twice is what is found for people with ordinary sight. With some conditions of the eye it takes three times or more, which is what Larger is for",
    "It is a reading size, not an eye test",
    "Reduced motion: the page changes at once",
  ],
  keys: [
    ["↑ ↓", "A line larger, a line smaller"],
    ["Tab", "To Smaller and Larger"],
  ],
  props: [
    ["value, defaultValue", "number", "In pixels"],
    ["onValueChange", "(px, times) => void", "The size, and what that is of the page’s own: 1.25"],
    ["base, max", "number = 16, 40", "The page’s own size, and the largest"],
    ["children", "ReactNode", "What they are going to read, to see it in"],
    ["lines", "string[]", "Your own words for the chart, from the largest down"],
  ],
  motion: [["The page", "goes to its new size in 420 ms"]],
  rules: [
    "Set your page in rem, and put times on the root: document.documentElement.style.fontSize.",
    "Keep it for next time, on this device. On another screen they will want to do it again.",
    "Leave the browser’s own zoom working as well.",
  ],
  usage: {
    imports: `import { TextSize } from "@/components/moonlit/text-size";`,
    code: `<TextSize onValueChange={(px, times) => (document.documentElement.style.fontSize = \`\${times * 100}%\`)}>
  <p>The ferry leaves at ten past seven, and again at nine.</p>
</TextSize>`,
  },
};

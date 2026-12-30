import type { PartMeta } from "@/site/parts/types";

export const part: PartMeta = {
  id: "search",
  name: "Search field",
  kind: "Component",
  purpose: "Searches as you type, and shows which letters still lead somewhere.",
  behaviour:
    "An index stands under the field. Letters that lead somewhere are lit, each with a bar for how much lies behind it, and the rest are dim. Type on, or press one. If you leave the road, it marks the letter where you did.",
  file: "registry/moonlit/search-field.tsx",
  deps: ["lucide-react"],
  states: [
    { id: "birds", label: "Empty" },
    { id: "typed", label: "Two letters in" },
    { id: "lost", label: "Off the road" },
  ],
  checklist: [
    "See what is there before you ask: B is a tall bar, X is dim",
    "Slide along the index to see how many each letter would leave, and let go to type it",
    "Words are matched from their beginnings, in any order: “ow ba” finds Barn owl",
    "Accents don’t matter: “sao” finds São",
    "At nothing, it marks the letters that did it, and one press takes them out",
    "The index is made from your own list, so it knows its letters, whatever the alphabet",
    "The index is a help for the hand. To a screen reader the same is said in words: “4 birds. Goes on with a, o”",
    "A list of ten thousand is searched as you type",
    "Reduced motion: bars are simply there",
  ],
  keys: [
    ["/", "Come here from anywhere, if you ask for it"],
    ["Enter", "Send it"],
    ["Escape", "Clear it"],
  ],
  props: [
    ["items", "T[]", "Required. What is searched"],
    ["text", "(item) => string", "The words of an item. Not needed for plain strings"],
    ["onFind", "(found, query) => void", "The ones that match, whenever that changes"],
    ["onSubmit", "(query, found) => void", "Enter"],
    ["value, defaultValue, onValueChange", "string", "What is typed"],
    ["label, placeholder", "string", "“Search”"],
    ["noun", "[string, string]", "What they are called: [“bird”, “birds”]"],
    ["shortcut", "string", "A key that brings you here: “/”"],
  ],
  motion: [
    ["The bars", "grow and shrink to the new count in 420 ms, and a new letter takes over from where they are"],
    ["Pressing", "answers at once"],
  ],
  rules: [
    "It needs the whole list in the page. For millions of things, ask your server for the letters too.",
    "Name what is searched in the placeholder: “Find a bird”.",
    "Show what was found under it, and change it as they type.",
  ],
  usage: {
    imports: `import { SearchField } from "@/components/moonlit/search-field";`,
    code: `const [found, setFound] = useState(birds);

<SearchField items={birds} noun={["bird", "birds"]} placeholder="Find a bird" onFind={setFound} />
<List items={found} />`,
  },
};

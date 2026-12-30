import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "quotes",
  name: "What people say",
  kind: "Section",
  wide: true,
  purpose: "Quotations that begin with the worst, and own up to how many there are.",
  behaviour:
    "It starts with the harshest thing anyone has said, and what was done about it. All of them are on one line from there to the kindest, to be drawn along. It says how many there have been and whether any are missing. With three it shows three, and with none it says so.",
  file: "registry/moonlit/quotes.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react"],
  states: [
    { id: "six", label: "Six" },
    { id: "three", label: "Three" },
    { id: "one", label: "One" },
    { id: "none", label: "None yet" },
    { id: "some", label: "Some of many" },
  ],
  checklist: [
    "Puts them in order by itself, so nobody has to choose which to show",
    "Says “These are all of them” or “These are 6 of 214”, and links to the rest",
    "A complaint can say what was done, that it isn't done yet, or that you don't agree",
    "Fewer than four are simply shown, with no slider to make them look like more",
    "With none, it says so, and asks for the first",
  ],
  keys: [
    ["← →", "Harsher, kinder"],
    ["Home · End", "The harshest, the kindest"],
  ],
  props: [
    ["quotes", "Quote[]", "text, who, role, when, a score from 1 to 5, and after: what came of it"],
    ["total", "number", "How many you have had, if these aren't all of them"],
    ["all, add", "{ label, href }", "Where the rest are, and where to say something"],
    ["since", "string", "When you opened, such as \"on 3 December\", for when there are none"],
    ["title", "ReactNode = \"The worst first\"", ""],
  ],
  motion: [
    ["A quotation", "arrives in place · 520 ms · cubic-bezier(.2,.8,.12,1)"],
    ["The marks", "360 ms"],
    ["Reduced motion", "one fades into the next"],
  ],
  rules: [
    "Never write one yourself. If there are none, there are none, and it is built to say so.",
    "Give the total truthfully. It is the only reason to believe the rest.",
    "Ask before you quote somebody by name.",
  ],
  usage: {
    imports: `import { Quotes } from "@/components/moonlit/quotes";`,
    code: `<Quotes
  total={214}
  all={{ label: "Read them all", href: "/reviews" }}
  quotes={[
    { score: 1, text: "It lost an hour of my work.", who: "Name", after: { kind: "done", text: "Work is kept every few seconds now." } },
    { score: 5, text: "I have stopped writing things on my hand.", who: "Name", role: "a team of two" },
  ]}
/>`,
  },
};

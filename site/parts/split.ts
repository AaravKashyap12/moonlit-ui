import type { PartMeta } from "@/site/parts/types";

export const part: PartMeta = {
  id: "split",
  name: "Split field",
  kind: "Component",
  purpose: "Splits a bill, and shows who is paying for whom.",
  behaviour:
    "What each one had is along the top, and what each one pays along the bottom. Where they differ a ribbon goes across, from whoever is paying to whoever is being paid for. It always adds up, to the last penny.",
  file: "registry/moonlit/split-field.tsx",
  deps: [],
  states: [
    { id: "even", label: "Evenly" },
    { id: "had", label: "By what they had" },
    { id: "two", label: "Two people" },
  ],
  checklist: [
    "“Theo pays £13.71 of what Ines had”, said before anybody agrees",
    "Rest on “By what they had” to look at it, and move away to go back",
    "Pull a join between two people, or type what one pays: the rest share what is left",
    "Whole pennies that add up, and it says who has the odd one",
    "Service goes on in proportion to what they had",
    "Works in money without pennies, such as yen",
    "The picture is for the eye. The list under it says the same in words",
    "Reduced motion: ribbons are simply there",
  ],
  keys: [
    ["← →", "How it is split"],
    ["↑ ↓", "A pound more or less for one person. Ten with Shift"],
  ],
  props: [
    ["people", "{ id, name, had }[]", "Required. Two to eight"],
    ["total", "number", "With everything on it. The sum of what they had, if left out"],
    ["value, defaultValue, onValueChange", "{ [id]: number }", "What each one pays"],
    ["defaultWay", "“even” | “had”", "How it begins"],
    ["currency, locale", "string = “GBP”, “en-GB”", "How money is written"],
    ["shareOut, whoPaysWhom", "functions", "The same sums, for your server"],
  ],
  motion: [["Another way", "the ribbons flow to their new shape in 460 ms. Pulled, they are under the hand"]],
  rules: [
    "Begin evenly, if that is what your people do. The point is to see it, not to argue.",
    "Leave the picture out for more than eight, and keep the list.",
    "Send the shares in pennies.",
  ],
  usage: {
    imports: `import { SplitField } from "@/components/moonlit/split-field";`,
    code: `<SplitField
  total={118.4}
  people={[
    { id: "ines", name: "Ines", had: 41.5 },
    { id: "theo", name: "Theo", had: 14 },
    { id: "sara", name: "Sara", had: 27.5 },
  ]}
  onValueChange={save}
/>`,
  },
};

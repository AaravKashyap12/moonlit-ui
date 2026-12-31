import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "org-chart",
  name: "Org chart",
  kind: "Component",
  purpose: "Shows who somebody is to you, and the way between you.",
  behaviour:
    "Press anybody, or find them by name. It draws the way up from you to the one you both come under, and down to them, folds everybody else away to a number, and says it in words: she reports to your manager’s teammate.",
  file: "registry/moonlit/org-chart.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react", "motion"],
  states: [
    { id: "between", label: "Between you and somebody" },
    { id: "boss", label: "Straight up" },
    { id: "plain", label: "From nobody’s desk" },
  ],
  checklist: [
    "It says who they are to you as a colleague would, up to two steps each way, and counts the steps after that",
    "Everybody not on the way is a number you can press to unfold",
    "The same card moves to its new place, so you never lose anybody",
    "A team with nobody under it stands in a column, so the chart fits a phone",
    "Find anybody by name or by what they do",
    "Arrow keys go up to a manager, down to a report, and along a team",
    "Without me, it is a plain org chart that starts from the top",
    "Reduced motion: everybody is simply in their new place",
  ],
  keys: [
    ["↑ ↓", "Their manager, or their first report"],
    ["← →", "Along the team"],
    ["Enter / Space", "Choose them"],
  ],
  props: [
    ["people", "OrgPerson[]", "id, name, role, manager, src, tint"],
    ["me", "string", "Your own id"],
    ["selected / defaultSelected / onSelectedChange", "string", "Who is chosen"],
    ["label", "string", "Names the chart"],
    ["hideSearch", "boolean", "Leave out the box to find somebody"],
  ],
  motion: [
    ["Rearranging", "every card goes to its new place on a spring (k165 c25, about 500 ms), and can be sent elsewhere on the way"],
    ["Unfolding", "people come out from under whoever they report to"],
  ],
  rules: [
    "Give what they do, not only the title. Search is more use than Senior Engineer II.",
    "One manager each. If somebody answers to two, choose the one who agrees their holidays.",
  ],
  usage: {
    imports: `import { OrgChart } from "@/components/moonlit/org-chart";`,
    code: `<OrgChart
  label="Everybody at work"
  me="amira"
  defaultSelected="mei"
  people={[
    { id: "ada", name: "Ada Whitlock", role: "Runs the company" },
    { id: "kit", name: "Kit Marlow", role: "Design", manager: "ada" },
    { id: "tom", name: "Tom Lindqvist", role: "Engineering", manager: "ada" },
    { id: "amira", name: "Amira Osei", role: "Product designer", manager: "kit" },
    { id: "mei", name: "Mei Tanaka", role: "Web team", manager: "tom" },
  ]}
/>`,
  },
};

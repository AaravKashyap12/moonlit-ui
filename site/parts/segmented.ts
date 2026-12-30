import type { PartMeta } from "@/site/parts/types";

export const part: PartMeta = {
  id: "segmented",
  name: "Segmented control",
  kind: "Component",
  purpose: "Switches between a few views, and lets you look at each before you choose.",
  behaviour:
    "Rest on a segment, or hold a finger on it, and that view is shown. Nothing is chosen yet: the white block stays on what you have. Let go to keep it. Slide off and it is as it was.",
  file: "registry/moonlit/segmented-control.tsx",
  deps: [],
  states: [
    { id: "views", label: "Three views" },
    { id: "price", label: "Two prices" },
    { id: "icons", label: "Icons, full width, one off" },
  ],
  checklist: [
    "A plain press is a plain press. Looking costs nothing extra",
    "Hold and slide along all of them, then let go on the one you want",
    "White is what you have, pale is what you are looking at",
    "Letters change colour exactly at the edge of the block",
    "Nothing changes weight, so nothing changes width",
    "Real radio buttons: arrow keys, forms and screen readers just work",
    "Escape goes back to what it was when you came",
    "Reduced motion: the block is simply there",
  ],
  keys: [
    ["← → · ↑ ↓", "The next one"],
    ["Escape", "What it was when you came"],
  ],
  props: [
    ["options", "string | { value, label, icon, iconOnly, disabled }[]", "Required. Two to five"],
    ["value, defaultValue, onValueChange", "string", "The one chosen"],
    ["onLook", "(value) => void", "What to show now: the one looked at, or the one chosen"],
    ["look", "string | null", "Looks at one for them, to show how it is done"],
    ["hover", "boolean = true", "Resting a mouse on one is looking at it. If not, holding it down is"],
    ["label", "string", "Required. Read out: “View”"],
    ["full", "boolean", "As wide as its place, in equal parts"],
    ["name", "string", "For a form"],
  ],
  motion: [
    ["The block", "its leading edge goes first and the other follows, over about 250 ms"],
    ["First look", "after the mouse has rested 110 ms. After that, at once"],
    ["The pale block", "slides between segments in 220 ms"],
  ],
  rules: [
    "Draw the view from onLook, and save from onValueChange.",
    "Leave onLook out if a view takes time to fetch. Then it is an ordinary control.",
    "More than five, or long words: use a select.",
  ],
  usage: {
    imports: `import { SegmentedControl } from "@/components/moonlit/segmented-control";`,
    code: `const [view, setView] = useState("Week");

<SegmentedControl
  label="View"
  options={["Day", "Week", "Weekday"]}
  defaultValue="Week"
  onLook={setView}
  onValueChange={save}
/>
<Chart by={view} />`,
  },
};

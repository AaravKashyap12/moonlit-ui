import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "select",
  name: "Select",
  kind: "Component",
  purpose: "Picks one option from a short list.",
  behaviour: "The list opens as a ruled card with the chosen row exactly over the trigger and a pen tick in the margin; the row you pick is filed into the trigger.",
  file: "registry/moonlit/select.tsx",
  deps: ["@base-ui/react", "lucide-react"],
  states: [
    { id: "invoice", label: "Invoice" },
    { id: "placeholder", label: "Placeholder and disabled" },
  ],
  checklist: [
    "Chosen row lines up over the trigger when there is room; falls back below on touch or near edges",
    "Type-ahead, arrow keys, Home and End",
    "Groups with headings, option descriptions, disabled options",
    "Shows the label, not the value (pass items)",
    "The value commits at once; the flight is decoration",
    "Reduced motion: no flight, the card fades",
  ],
  keys: [
    ["Space / Enter / ↓", "Open the card"],
    ["↑ ↓", "Move"],
    ["Enter", "Choose and file it"],
    ["Type", "Jump to an option"],
    ["Esc", "Close"],
  ],
  props: [
    ["items", "Record<value, label> on Select", "So the trigger shows labels"],
    ["placeholder", "string on SelectTrigger", ""],
    ["description", "string on SelectItem", "A quieter second line"],
    ["SelectLabel · SelectSeparator", "", "Card headings and a rule between sections"],
  ],
  motion: [
    ["Card", "grows from the trigger (--transform-origin), scale .97 → 1 and opacity · 340 ms · cubic-bezier(.2,.8,.12,1); leaves in 220 ms"],
    ["Highlight", "one marker glides between rows · 360 ms · cubic-bezier(.2,.8,.12,1) for the pointer; at once for the keys"],
    ["Filed value", "row text → trigger, FLIP translate · 400 ms · cubic-bezier(.2,.8,.12,1); the source row goes blank, and the card is gone before it lands"],
    ["Trigger rule", "2 px from the start edge on focus or open · 640 ms · cubic-bezier(.2,.8,.12,1), most of it in the first 160; dries off in 440 ms"],
  ],
  rules: [
    "Pass `items` to Select so the trigger shows the label.",
    "Use a radio group instead when there are five or fewer options that should stay visible.",
    "Keep option labels short; put the detail in `description`.",
  ],
  usage: {
    imports: `import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/moonlit/select";`,
    code: `<Select items={{ "14": "Net 14", "30": "Net 30", "60": "Net 60" }} defaultValue="30">
  <SelectTrigger placeholder="Payment terms" />
  <SelectContent>
    <SelectItem value="14">Net 14</SelectItem>
    <SelectItem value="30" description="Typical for larger clients">
      Net 30
    </SelectItem>
    <SelectItem value="60">Net 60</SelectItem>
  </SelectContent>
</Select>`,
  },
};

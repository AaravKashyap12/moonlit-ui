import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "select",
  name: "Select",
  kind: "Component",
  purpose: "Picks one option from a short list.",
  behaviour:
    "Pencil while you decide, ink when you choose. As you pass over an option, the page shows in pencil what it would mean; choose it and the pencil is inked. The list opens with the chosen row exactly over the field.",
  file: "registry/moonlit/select.tsx",
  deps: ["@base-ui/react", "lucide-react"],
  states: [
    { id: "invoice", label: "A print order" },
    { id: "placeholder", label: "Placeholder and disabled" },
  ],
  checklist: [
    "Chosen row lines up over the trigger when there is room; falls back below on touch or near edges",
    "The page can show each option before it is chosen, by pointer and by arrow keys; Escape puts everything back",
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
    ["onPreview", "(value | undefined) => void on Select", "Told which option is being looked at, and undefined when none is or it is already chosen"],
    ["Pencil", "on: boolean", "Puts words in pencil, and inks them when it is turned off. It comes with Select, in pencil.tsx"],
    ["placeholder", "string on SelectTrigger", ""],
    ["container", "HTMLElement on SelectContent", "Where the list is put, if not at the end of the page"],
    ["description", "string on SelectItem", "A quieter second line"],
    ["SelectLabel · SelectSeparator", "", "Card headings and a rule between sections"],
  ],
  motion: [
    ["Card", "grows from the trigger (--transform-origin), scale .97 → 1 and opacity · 340 ms · cubic-bezier(.2,.8,.12,1); leaves in 220 ms"],
    ["Highlight", "one marker glides between rows · 360 ms · cubic-bezier(.2,.8,.12,1) for the pointer; at once for the keys"],
    ["Filed value", "row text → trigger, FLIP translate · 400 ms · cubic-bezier(.2,.8,.12,1); the source row goes blank, and the card is gone before it lands"],
    ["Pencil to ink", "from the first letter to the last · 520 ms · cubic-bezier(.4,.1,.12,1); into pencil at once"],
    ["Trigger rule", "2 px from the start edge on focus or open · 640 ms · cubic-bezier(.2,.8,.12,1), most of it in the first 160; dries off in 440 ms"],
  ],
  rules: [
    "Use onPreview when a choice changes something else on the page: a price, a date, a size. Never commit anything from it.",
    "On touch there is no hovering, so a tap simply chooses. Don’t hide anything needed in the preview.",
    "Pass `items` to Select so the trigger shows the label.",
    "Use a radio group instead when there are five or fewer options that should stay visible.",
    "Keep option labels short; put the detail in `description`.",
  ],
  usage: {
    imports: `import { useState } from "react";
import { Pencil } from "@/components/moonlit/pencil";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/moonlit/select";`,
    code: `const terms = { "14": "Net 14", "30": "Net 30", "60": "Net 60" };

function Terms() {
  const [days, setDays] = useState("30");
  // the option being looked at, before it is chosen
  const [seen, setSeen] = useState<string>();

  return (
    <>
      <Select items={terms} value={days} onValueChange={(v) => setDays(String(v))} onPreview={setSeen}>
        <SelectTrigger />
        <SelectContent>
          <SelectItem value="14">Net 14</SelectItem>
          <SelectItem value="30" description="Typical for larger clients">
            Net 30
          </SelectItem>
          <SelectItem value="60">Net 60</SelectItem>
        </SelectContent>
      </Select>
      <p>
        Due in <Pencil on={seen !== undefined}>{seen ?? days} days</Pencil>
      </p>
    </>
  );
}`,
  },
};

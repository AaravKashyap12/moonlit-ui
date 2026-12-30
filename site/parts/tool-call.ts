import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "tool-call",
  name: "Tool call",
  kind: "Component",
  purpose: "Shows what an agent asked a tool to do, and what came back.",
  behaviour:
    "The call is a sentence with its values standing in it. Press the braces and those values travel to their places in the call itself, so it's plain the two are the same, and anything left unlit is what the sentence didn't say. Press a value in the sentence to change it and run it again.",
  file: "registry/moonlit/tool-call.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react"],
  states: [
    { id: "done", label: "Done" },
    { id: "open", label: "The call itself" },
    { id: "running", label: "Running" },
    { id: "failed", label: "Failed" },
    { id: "several", label: "One after another" },
    { id: "long", label: "Long" },
    { id: "rtl", label: "Right to left" },
  ],
  checklist: [
    "The sentence is yours to write; values are named in braces: “Searched {table} for {reference}”",
    "Settings the sentence leaves out are counted under it and unlit in the call",
    "A changed value keeps its kind: a number stays a number",
    "The values can be caught half way and sent back",
    "The call and the answer can be selected, scrolled by keyboard and read on a phone",
    "Failures are announced, with Try again beside them",
    "Reduced motion: the call simply opens",
  ],
  keys: [
    ["Tab", "Each value that can be changed, then the braces"],
    ["Enter", "On a value: change it. In its field: run again"],
    ["Escape", "Leave a value as it was"],
  ],
  props: [
    ["name", "string", "The tool's own name"],
    ["say · saying", "string", "The sentence, and the same while it runs"],
    ["input · output", "JSON", "Exactly what went in and what came back"],
    ["result", "ReactNode", "What came back, in a few words"],
    ["state · ms · icon", "running · done · failed", ""],
    ["show", "Record<name, (value) => string>", "How a value reads in the sentence: a date, a price"],
    ["onRun", "(input) => void", "Given, values can be changed and the call run again"],
    ["open · defaultOpen · onOpenChange", "boolean", ""],
    ["words", "Partial<Words>", "Every word in it"],
  ],
  motion: [
    ["Values", "sentence to call · 560 ms, 26 ms apart · ease-quiet; back in 420 ms, from wherever they are"],
    ["The rest of the call", "fades in · 400 ms, once they've set off"],
    ["Opening", "520 ms · ease-quiet"],
    ["Reduced motion", "none"],
  ],
  rules: ["Write the sentence for the person, in the past tense, with only the values they care about.", "Put several in a Run when they belong to one job.", "Leave onRun out for anything that sends, pays or deletes: use an Approval."],
  usage: {
    imports: `import { ToolCall } from "@/components/moonlit/tool-call";`,
    code: `<ToolCall
  name="search_payments"
  say="Searched {table} for {reference}"
  input={{ table: "payments", reference: "INV-2039", limit: 20 }}
  output={[]}
  result="Nothing found"
  ms={420}
/>`,
  },
};

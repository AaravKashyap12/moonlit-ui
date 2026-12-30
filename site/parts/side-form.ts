import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "side-form",
  name: "Side form",
  kind: "Component",
  purpose: "A form that comes in beside the page, for changing one thing on it.",
  behaviour:
    "Close it half done and it doesn’t ask, and doesn’t lose anything: it folds to a tab at the edge with the number of changes on it, and waits. The page beside it stays in use. Each field you change says what it was, and puts it back in one press.",
  file: "registry/moonlit/side-form.tsx",
  deps: ["@base-ui/react", "lucide-react"],
  wide: true,
  states: [
    { id: "changed", label: "Two things changed" },
    { id: "folded", label: "Folded to the edge" },
    { id: "open", label: "Open" },
    { id: "page", label: "Before" },
  ],
  checklist: [
    "Escape or the cross never loses what was typed, and never asks a question",
    "The tab at the edge says whose form it is and how many changes are waiting",
    "The page can be read, scrolled and pressed while the form is open",
    "A changed field says what it was; one press puts that back",
    "The button says how many changes it will save, and can’t be pressed for none",
    "If saving fails, everything is still there and it says so",
    "Works with ordinary inputs, selects, tick boxes and text areas: a name and a default value are enough",
    "Room is kept under every field, so none of them moves",
  ],
  keys: [
    ["Tab", "From field to field, and out to the page"],
    ["Enter", "In a field: save"],
    ["Esc", "Fold it to the edge, or close it if nothing was changed"],
  ],
  props: [
    ["title", "string", "Whose or what it is; it stands on the tab as well"],
    ["onSave", "(values: FormData, changed) => void | Promise", "Keep it; throw if it fails"],
    ["open, defaultOpen, onOpenChange", "boolean", "Whether it is open"],
    ["trigger", "ReactElement", "The button that opens it"],
    ["container", "HTMLElement", "Keeps it inside one element"],
    ["SideField", "name, label, hint, defaultValue", "One field, which says what it was"],
    ["SideField children", "ReactElement", "A textarea, a select or an input of your own"],
  ],
  motion: [
    ["Form", "520 ms · cubic-bezier(.32,.72,0,1)"],
    ["Tab", "520 ms, from the edge"],
    ["Reduced motion", "none of it"],
  ],
  rules: [
    "For changing one thing out of many: a customer, a product, a booking.",
    "Up to eight or nine fields. A longer form deserves a page.",
    "One of these at a time. The tab is for one unfinished thing.",
    "To look at a record without changing it, use a Drawer.",
  ],
  usage: {
    imports: `import { SideField, SideForm } from "@/components/moonlit/side-form";`,
    code: `<SideForm
  title={print.name}
  trigger={<button>Change</button>}
  onSave={(values) => save(print.id, values)}
>
  <SideField name="name" label="Name" defaultValue={print.name} />
  <SideField name="price" label="Price" defaultValue={print.price} inputMode="decimal" />
  <SideField name="note" label="Note">
    <textarea defaultValue={print.note} />
  </SideField>
</SideForm>`,
  },
};

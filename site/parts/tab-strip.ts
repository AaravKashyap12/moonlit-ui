import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "tab-strip",
  name: "Tab strip",
  kind: "Component",
  purpose: "Open documents in a row, as in a browser, however many there are.",
  behaviour:
    "Tabs keep a width you can read. The ones that don’t fit pile up at the ends like cards, with one edge of each still showing, and a mark on the edge if it isn’t saved.",
  file: "registry/moonlit/tab-strip.tsx",
  deps: ["@base-ui/react", "lucide-react"],
  wide: true,
  states: [
    { id: "many", label: "Too many to fit" },
    { id: "few", label: "Room for all" },
  ],
  checklist: [
    "Nothing is hidden behind a menu: you see how many are out of the way, and which way they are",
    "Marks for not saved, working and needs you show in the pile as well as on the tab",
    "A wheel or a finger moves the strip; point at an edge for its name, press it to bring it out",
    "The tab you choose is always brought clear of the pile, with a neighbour beside it",
    "Drag a tab to move it; with a finger, hold it a moment first; or hold Alt and use the arrow keys",
    "Shutting one leaves the rest to close up from where they are",
    "Delete shuts the tab that has the focus, and the focus goes to the next",
    "Real tabs and panels underneath, from right to left as well",
  ],
  keys: [
    ["← →", "From tab to tab"],
    ["Home · End", "First · last"],
    ["Alt ← · Alt →", "Move it along"],
    ["Delete", "Shut it"],
  ],
  props: [
    ["label", "string", "Names the row"],
    ["tabs", "{ id, label, icon, status }[]", "status: unsaved, busy or alert"],
    ["value, defaultValue, onValueChange", "string", "The one that is open"],
    ["onClose", "(id) => void", "Gives each a cross. Take it out of tabs yourself"],
    ["onReorder", "(ids) => void", "Lets them be moved; you get the new order"],
    ["onAdd, addLabel", "() => void", "A plus at the end"],
    ["TabStripPanel", "value, children", "What a tab shows"],
  ],
  motion: [
    ["Strip", "under a finger exactly; otherwise it closes in on its place in about 350 ms"],
    ["Pile", "edges stand 7 px apart, and closer as the pile grows; never more than 42 px in all"],
    ["Moved, shut or added", "each goes on from where it was, about 350 ms"],
    ["Reduced motion", "straight there"],
  ],
  rules: [
    "Use it for things people open and shut. For the parts of one page, use Tabs.",
    "Mark what isn’t saved: it is the reason people keep tabs open.",
    "Ask before shutting one that isn’t saved.",
    "Keep the icon to the kind of thing it is.",
  ],
  usage: {
    imports: `import { TabStrip, TabStripPanel } from "@/components/moonlit/tab-strip";`,
    code: `<TabStrip
  label="Open notes"
  tabs={notes.map((n) => ({ id: n.id, label: n.name, status: n.saved ? undefined : "unsaved" }))}
  value={open}
  onValueChange={setOpen}
  onClose={close}
  onReorder={setOrder}
  onAdd={create}
>
  {notes.map((n) => (
    <TabStripPanel key={n.id} value={n.id}>
      <Editor note={n} />
    </TabStripPanel>
  ))}
</TabStrip>`,
  },
};

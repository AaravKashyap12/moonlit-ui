import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "bin",
  name: "Delete to bin",
  kind: "Component",
  purpose: "Deletes an item from a list, with Undo.",
  behaviour: "The row lifts as a paper slip and is tossed into its own bin: the lid tips open, the slip drops in behind the rim, the lid shuts, and Undo throws it back out.",
  file: "registry/moonlit/trash-button.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react", "motion"],
  states: [
    { id: "list", label: "File list" },
    { id: "standalone", label: "On its own" },
  ],
  checklist: [
    "Undo in a polite toast puts the row back in its original place",
    "Focus moves to the next row's bin, and back to the row on Undo",
    "Icon-only button carries an accessible name",
    "Works standalone as a labelled Delete button",
    "The bin is drawn above a collapsing row, so nothing is clipped",
    "Row simply fades (120 ms) under reduced motion",
    "44 px hit area on touch",
  ],
  keys: [
    ["Tab", "Focus a row's bin; the lid lifts a little"],
    ["Enter / Space", "Move to the bin; focus goes to the next row"],
    ["F6", "Jump to the Undo notice"],
  ],
  props: [
    ["label", "string", "Accessible name, such as “Delete INV-2041”; required when icon-only"],
    ["children", "ReactNode", "Visible text; without it the button is icon-only"],
    ["onDelete", "() => void", "Called once the slip is in the bin"],
    ["row", "RefObject | false", "Defaults to the closest [data-bin-row]"],
    ["useBin(items, { getKey, title, description, onDelete, onRestore })", "{ items, row, trash, restore, binned }", "List state, Undo toast and restore"],
    ["tossIntoBin(button, row?) / restoreFromBin(button, row?)", "Promise<void>", "The motion on its own, for custom setups"],
  ],
  motion: [
    ["Slip", "arcs in from 46 px away, 16 px above the rim, one 12° turn · 250 ms"],
    ["Lid", "opens 22° by 135 ms, shuts at 255 ms, 3.5° settle · 320 ms"],
    ["Row", "fades 220 ms; height to 0 from 150 ms over 450 ms · cubic-bezier(.65,0,.35,1)"],
    ["Handoff", "the next row's bin rides up hidden and takes over in place · 470–600 ms"],
    ["Undo", "row re-opens on the glide spring · 700 ms, nearly there by 300; slip thrown back out 320 ms"],
    ["Hover", "lid lifts 7° · 360 ms, and settles shut in 440 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Reduced motion", "row fades 120 ms, no flight"],
  ],
  rules: [
    "Offer Undo instead of a confirm dialog for anything that can come back.",
    "Name the item in the label: “Delete Ferrow brand book v3.pdf”.",
    "Keep binned items in your data and let useBin hide them, so Undo restores them in place.",
    "Separate rows with borders, not gap: the row animates its own height.",
  ],
  setup: {
    say: "Put one Toaster around your app, in the root layout",
    code: `import { Toaster } from "@/components/moonlit/toast";

<body>
  <Toaster>{children}</Toaster>
</body>`,
  },
  usage: {
    imports: `import { TrashButton, useBin } from "@/components/moonlit/trash-button";`,
    code: `function Drafts({ files }: { files: { id: string; name: string }[] }) {
  const bin = useBin(files, { getKey: (f) => f.id, description: (f) => f.name });

  return (
    <ul>
      {bin.items.map((f) => (
        <li key={f.id} {...bin.row(f)} className="flex items-center gap-3 border-t py-2 pl-4">
          <span className="flex-1 truncate">{f.name}</span>
          <TrashButton label={\`Delete \${f.name}\`} onDelete={() => bin.trash(f)} />
        </li>
      ))}
    </ul>
  );
}`,
  },
};

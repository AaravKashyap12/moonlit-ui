import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "command",
  name: "Command menu",
  kind: "Component",
  purpose: "Search and run anything from the keyboard.",
  behaviour: "A fixed ink marker tracks the active row, best matches come first, and the Enter keycap presses when a row runs.",
  file: "registry/moonlit/command-menu.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react"],
  states: [
    { id: "inline", label: "Inline" },
    { id: "dialog", label: "Dialog" },
  ],
  checklist: [
    "Search is focused on open and keeps the caret",
    "Combobox and listbox with aria-activedescendant",
    "Result count announced politely",
    "Label matches rank above keyword matches",
    "Disabled rows are skipped and say why",
    "An empty search says so and offers to clear",
    "Focus returns to the trigger on close",
    "Instant marker under reduced motion",
  ],
  keys: [
    ["↑ ↓", "Move the marker"],
    ["Page Up / Down", "Move five rows"],
    ["Enter", "Run the row; the keycap presses"],
    ["Escape", "Close"],
  ],
  props: [
    ["items", "CommandItem[]", "{ id, label, group?, hint?, keywords?, icon?, shortcut?, disabled?, onSelect }"],
    ["open, onOpenChange", "on CommandMenu", "Bind your own ⌘K"],
    ["empty", "(query) => ReactNode", "Replaces the plain empty state"],
    ["footer", "ReactNode", "Extra hint at the right of the footer"],
    ["CommandPanel", "the panel without the dialog", "For inline use"],
  ],
  motion: [
    ["Open and close", "none: used many times a day, so it is simply there and gone"],
    ["Marker", "360 ms · cubic-bezier(.2,.8,.12,1) for the pointer · 0 ms for keys"],
    ["Enter keycap", "1 px at once on Enter or pointerdown · 260 ms release"],
  ],
  rules: ["Name rows as verbs or destinations: “New invoice”, “Settings”.", "Keep a disabled row only when its hint says when it will work."],
  wide: false,
  usage: {
    imports: `import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/moonlit/button";
import { CommandMenu } from "@/components/moonlit/command-menu";`,
    code: `function CommandPalette() {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>Search or jump to…</Button>
      <CommandMenu
        open={open}
        onOpenChange={setOpen}
        items={[
          { id: "new", group: "Invoices", label: "New invoice", shortcut: ["⌘", "N"], onSelect: () => router.push("/invoices/new") },
          { id: "settings", group: "Go to", label: "Settings", onSelect: () => router.push("/settings") },
        ]}
      />
    </>
  );
}`,
  },
};

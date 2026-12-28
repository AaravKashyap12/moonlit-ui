import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "tabs",
  name: "Tabs",
  kind: "Component",
  purpose: "Switches views in place.",
  behaviour: "A solid ink block slides under the labels, and the letters invert exactly where it passes.",
  file: "registry/moonlit/tabs.tsx",
  deps: ["@base-ui/react"],
  states: [
    { id: "block", label: "Ink block" },
    { id: "underline", label: "Underline" },
  ],
  checklist: [
    "Arrow keys select at once; Home and End jump",
    "The block snaps for keys and glides for the pointer, and reverses smoothly mid-way",
    "Inversion is a paper-coloured copy of the labels, hidden from assistive tech",
    "Disabled tabs skipped",
    "Visible focus ring outside the block",
    "Labels and their inverted copy stay registered to the device pixel, even in a scaled preview",
    "A full 44 px row on touch screens",
    "More tabs than fit: the row scrolls and fades where it goes on",
    "Instant under reduced motion",
  ],
  keys: [
    ["← →", "Select the previous or next tab"],
    ["Home / End", "First or last tab"],
  ],
  props: [
    ["variant", "block · underline", "block is the ink block; underline is a quiet 1.5 px rule"],
    ["activateOnFocus", "boolean = true (on TabsList)", "Set false to select with Enter or Space instead"],
  ],
  motion: [
    ["Select", "on pointerdown (mouse and pen); touch selects on tap"],
    ["Block travel", "clip-path on the glide spring · 700 ms, nearly there by 300 · pointer only; interruptible"],
    ["Panels", "crossfade: out 220 ms (opacity, scale .985, 2 px blur); in 400 ms, with a 4 px rise on the block's spring"],
    ["Keyboard", "block 0 ms · panel 100 ms fade"],
    ["Label colour", "280 ms in, 440 ms out · cubic-bezier(.2,.8,.12,1); 150 ms from the keyboard"],
  ],
  rules: ["Use tabs for peers, not for steps in a flow.", "Keep labels to one or two words so the block reads as one mark."],
  usage: {
    imports: `import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/moonlit/tabs";`,
    code: `<Tabs defaultValue="overview">
  <TabsList aria-label="Client record">
    <TabsTab value="overview">Overview</TabsTab>
    <TabsTab value="invoices">Invoices</TabsTab>
    <TabsTab value="contacts">Contacts</TabsTab>
  </TabsList>
  <TabsPanel value="overview">Northfield Studio, a client since 2023.</TabsPanel>
  <TabsPanel value="invoices">12 invoices, 3 overdue.</TabsPanel>
  <TabsPanel value="contacts">Ana Lindqvist, accounts@northfield.studio</TabsPanel>
</Tabs>`,
  },
};

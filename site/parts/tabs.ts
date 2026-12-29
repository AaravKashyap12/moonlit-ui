import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "tabs",
  name: "Tabs",
  kind: "Component",
  purpose: "Switches views in place.",
  behaviour:
    "The ink and the page are one piece. Swipe the page and the ink goes with it, the letters turning over exactly at its edge. Take hold of the ink and the page comes along. Every page stays as you left it.",
  file: "registry/moonlit/tabs.tsx",
  deps: ["@base-ui/react"],
  states: [
    { id: "block", label: "Ink block" },
    { id: "underline", label: "Underline" },
  ],
  checklist: [
    "Arrow keys select at once; Home and End jump",
    "In TabsPages every page stays as it was left; one that isn’t in view can’t be tabbed into or read out",
    "A swipe is the browser’s own scroll, so it feels as it does everywhere else on the phone",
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
    ["TabsPages", "div", "Put the TabsPanels inside it, in the order of their tabs, and they lie on one strip"],
    ["activateOnFocus", "boolean = true (on TabsList)", "Set false to select with Enter or Space instead"],
  ],
  motion: [
    ["Select", "on pointerdown (mouse and pen); touch selects on tap"],
    ["Block travel", "clip-path on the glide spring · 700 ms, nearly there by 300 · pointer only; interruptible"],
    ["Pages", "the strip and the ink travel together · 560 ms, most of it in the first 150; the height goes with them"],
    ["Panels", "without TabsPages, crossfade: out 220 ms (opacity, scale .985, 2 px blur); in 400 ms, with a 4 px rise on the block's spring"],
    ["Keyboard", "block 0 ms · panel 100 ms fade"],
    ["Label colour", "280 ms in, 440 ms out · cubic-bezier(.2,.8,.12,1); 150 ms from the keyboard"],
  ],
  rules: ["Use TabsPages where people go to and fro, and on anything used on a phone. Leave it out where a panel is wide and scrolls sideways itself.", "Use tabs for peers, not for steps in a flow.", "Keep labels to one or two words so the block reads as one mark."],
  usage: {
    imports: `import { Tabs, TabsList, TabsPages, TabsPanel, TabsTab } from "@/components/moonlit/tabs";`,
    code: `<Tabs defaultValue="overview">
  <TabsList aria-label="Client record">
    <TabsTab value="overview">Overview</TabsTab>
    <TabsTab value="invoices">Invoices</TabsTab>
    <TabsTab value="contacts">Contacts</TabsTab>
  </TabsList>
  {/* one strip: swipe it, or pull the ink */}
  <TabsPages>
    <TabsPanel value="overview">Northfield Studio, a client since 2023.</TabsPanel>
    <TabsPanel value="invoices">12 invoices, 3 overdue.</TabsPanel>
    <TabsPanel value="contacts">Ana Lindqvist, accounts@northfield.studio</TabsPanel>
  </TabsPages>
</Tabs>`,
  },
};

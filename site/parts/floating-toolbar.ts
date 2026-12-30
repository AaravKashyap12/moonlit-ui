import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "floating-toolbar",
  name: "Floating toolbar",
  kind: "Component",
  purpose: "Comes when words are selected, with the things you can do to them.",
  behaviour:
    "Under each button is a little line of your selection, inked where the words already have it. So you see that one phrase is bold and which, and when you press, the ink runs to both ends.",
  file: "registry/moonlit/floating-toolbar.tsx",
  deps: [],
  states: [
    { id: "mixed", label: "Some of it bold" },
    { id: "plain", label: "Nothing selected" },
  ],
  checklist: [
    "Says “partly” as well as yes and no: the line shows how much, and where",
    "Stands over the first line of the selection and never on the words; under them if there is no room",
    "Waits until the hand has finished choosing, then keeps still while you use it",
    "Pressing a button never lets go of the words",
    "Works with any editor: you say how to tell, and what to do",
    "By keyboard: Alt F10 goes to it, arrows go along it, Escape goes back to the words",
    "A screen reader hears pressed, not pressed or partly pressed",
  ],
  keys: [
    ["Alt F10", "From the words to the toolbar"],
    ["← →", "Along the buttons"],
    ["Enter · Space", "Do it"],
    ["Esc", "Back to the words; again, and nothing is selected"],
  ],
  props: [
    ["FloatingToolbar", "editor, label, children", "editor is a ref to what can be selected in. Put it beside that, in something with position: relative"],
    ["FloatingToolbarButton", "label, children", "Its name and its icon"],
    ["has", "(el) => boolean", "Whether the words in this element have it already. Leave it out for no line"],
    ["onPress", "(on) => void", "Do it. `on` is true when all of the selection has it"],
    ["keys", "string", "Its shortcut, shown in the tooltip"],
    ["FloatingToolbarGap", "", "A thin line between two groups"],
  ],
  motion: [
    ["Toolbar", "340 ms in, from the middle of the words; 220 ms out"],
    ["Ink", "runs over 400 ms when it is pressed"],
    ["Moving", "eases to a new place in about 250 ms; never moves while you choose"],
    ["Reduced motion", "none of it"],
  ],
  rules: [
    "Six buttons or fewer. Anything longer belongs above the page.",
    "Only what changes the selected words. Saving and sharing go somewhere else.",
    "Keep the usual shortcuts working without it.",
    "Give `has` a test that is quick: it runs for every piece of the selection.",
  ],
  usage: {
    imports: `import { Bold } from "lucide-react";
import { FloatingToolbar, FloatingToolbarButton } from "@/components/moonlit/floating-toolbar";`,
    code: `const editor = useRef<HTMLDivElement>(null);

<div className="relative">
  <EditorContent ref={editor} />
  <FloatingToolbar editor={editor} label="Format">
    <FloatingToolbarButton
      label="Bold"
      keys="⌘B"
      has={(el) => !!el.closest("strong")}
      onPress={() => toggleBold()}
    >
      <Bold />
    </FloatingToolbarButton>
  </FloatingToolbar>
</div>`,
  },
};

import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "dock",
  name: "Dock",
  kind: "Component",
  purpose: "A row of apps or links that swells under the pointer, and says what each would do with what you bring it.",
  behaviour:
    "The icons grow round the pointer without sliding out from under it. Pick something up and the icons that can take it stand up; hold it over one and it says what it would do, before you let go.",
  file: "registry/moonlit/dock.tsx",
  deps: [],
  states: [
    { id: "desk", label: "Things to give it" },
    { id: "links", label: "Links" },
  ],
  checklist: [
    "The point under the pointer never moves: the swell is one smooth curve, drawn with transforms only",
    "No room to grow, as on a phone: the far icons give way instead of leaving the screen",
    "No room for them all at a finger’s width: the last ones go behind one tile, which shows them in little",
    "Files dragged in from the computer are offered and given in the same way",
    "Without dragging: press the thing, choose an icon with the arrow keys or a tap, press again",
    "Icons that can’t take it say so by sitting back, and are skipped by the arrow keys",
    "Under a finger: slide along to read the names and let go on the one you want; hold a thing to pick it up",
    "Escape puts it back where it came from, and so does letting go anywhere else",
    "What was done is said aloud as well as shown",
    "Reduced motion: nothing swells, leans or flies; the names and offers still show",
  ],
  keys: [
    ["← →", "Move along the icons, or along those that can take what you carry"],
    ["Home · End", "First · last icon"],
    ["Enter · Space", "Open it; pick a thing up; give it"],
    ["Esc", "Put it back"],
  ],
  props: [
    ["Dock", "label", "Names the bar for a screen reader"],
    ["size", "number = 48", "An icon’s size at rest. Smaller by itself where there isn’t room"],
    ["grow", "number = 1.5", "How large the icon under the pointer gets; 1 keeps them still"],
    ["files", "(files) => thing", "Takes files from the computer. Turn them into your own thing; only their types are known until they are let go"],
    ["moreLabel", "string = \"More\"", "The name of the tile that holds what doesn’t fit"],
    ["DockItem", "label, children, onClick | href", "A button, or a link. The children are the picture"],
    ["active", "boolean", "A dot: it is open. Use aria-current for the page you are on"],
    ["count", "number", "Something waiting"],
    ["detail", "string", "What the picture itself says, such as “Wed 30” on a calendar"],
    ["takes", "(thing) => string | false", "What it would do with a thing, in a few words; false if it can’t"],
    ["onTake", "(thing) => string | Promise", "Does it, and returns what to say afterwards"],
    ["DockGap", "", "A thin line between two groups"],
    ["DockCarry", "thing, label, children", "Anything that can be picked up. It needs no wrapper and can be anywhere on the page"],
  ],
  motion: [
    ["Swell", "each edge moved by one cosine curve, 2.5 icons wide; most of the way in 60 ms, settled by 300 ms; 500 ms to let go"],
    ["Offer", "icons that can take it rise 7 px over 400 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Given", "the thing goes in over 260 ms and the icon swallows it over 620 ms"],
    ["Put back", "460 ms, from wherever it was let go"],
    ["Reduced motion", "no swell, lean or flight"],
  ],
  rules: [
    "Write offers as what will happen: “Send in a message”, not “Mail”.",
    "Return false from takes when an app can’t use a thing, rather than letting it fail afterwards.",
    "Put the ones used most first: on a phone about five fit, and the rest go behind the last tile.",
    "Write an offer that is true before the file’s name is known: “Print one copy”.",
    "Give onTake’s answer in the past or present: “Added to today’s note”.",
  ],
  usage: {
    imports: `import { Dock, DockCarry, DockItem } from "@/components/moonlit/dock";`,
    code: `<DockCarry thing={file} label={file.name}>
  <FileCard file={file} />
</DockCarry>

<Dock label="Apps">
  <DockItem label="Notes" active onClick={openNotes}>
    <NotesIcon />
  </DockItem>
  <DockItem
    label="Mail"
    count={2}
    onClick={openMail}
    takes={(file) => file.size < 20e6 && "Send in a message"}
    onTake={async (file) => {
      await attach(file);
      return "Waiting in a new message";
    }}
  >
    <MailIcon />
  </DockItem>
</Dock>`,
  },
};

import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "dialog",
  name: "Dialog",
  kind: "Component",
  purpose: "Holds a short task over the page, and gives the page back when it’s done.",
  behaviour: "The sheet feeds out of the button you pressed, like paper from a slot. Cancel, and it goes back in. Finish, and it becomes the row it made, so you see where your work went.",
  file: "registry/moonlit/dialog.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react"],
  states: [
    { id: "form", label: "Short form" },
    { id: "steps", label: "Three steps" },
    { id: "long", label: "Long text" },
  ],
  checklist: [
    "Named by its title and described by its description",
    "Focus goes to the first field, stays inside, and returns to what opened it",
    "Once something is typed, a press outside only tugs the sheet: a slip loses nothing",
    "With steps, what was typed is still there on the way back, and focus goes to the new step’s first field",
    "Escape, the cross and a press on the scrim all close it",
    "The page behind doesn’t scroll or take focus",
    "On a phone it hangs near the top, so the keyboard doesn’t cover it",
    "Reduced motion: a plain fade",
  ],
  keys: [
    ["Tab", "Move through it; focus stays inside"],
    ["Escape", "Close, and go back to what opened it"],
  ],
  props: [
    ["Dialog", "open, onOpenChange, defaultOpen", "Base UI’s Dialog.Root"],
    ["Dialog dirty", "boolean", "Something has been typed, so a press outside doesn’t close it. Escape, Cancel and the cross still do"],
    ["DialogTrigger, DialogClose", "render", "Pass your own Button to render"],
    ["DialogContent size", "sm · md · lg", "384, 448 or 672 px wide at most"],
    ["DialogContent into", "() => Element | null", "What the sheet turns into when it closes having made something. Return null to go back into the button"],
    ["DialogContent container", "HTMLElement | RefObject", "Opens inside this element, not over the whole page"],
    ["DialogContent showClose", "boolean = true", "The cross in the corner"],
    ["DialogContent initialFocus", "RefObject", "Where focus goes, if not to the first field"],
    ["DialogHeader, DialogTitle, DialogDescription", "", "The title is required: it is the dialog’s name"],
    ["DialogBody", "", "Scrolls when there is more than fits"],
    ["DialogSteps", "value, order", "Holds the steps, between the header and the footer. order lists them all, so that back moves back"],
    ["DialogStep", "value", "One step. All of them stay in the page, so a form keeps its values"],
    ["DialogFooter", "", "Buttons; on a phone they stack, the main one on top"],
  ],
  motion: [
    ["Open", "out of the near edge of the button to full size, the words travelling with the paper · 520 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Cancel", "back into the button · 340 ms; the page can be used straight away"],
    ["Finish", "to the size and place of what it made · 460 ms; its words are gone by 140 ms and the row shows through from 180"],
    ["Step", "one strip drawn through the sheet, and the height with it · 520 ms; the sheet grows upwards, so the buttons stay under the pointer"],
    ["A press outside, once typed in", "a 6 px tug · 420 ms"],
    ["Scrim", "fades with it"],
    ["Reduced motion", "opacity only, 120 ms"],
  ],
  rules: [
    "Use it for one short task, in three steps at most. If it needs more, or a lot of reading, give it a page.",
    "Before something that can’t be undone, use Confirm dialog. For a record beside its list, use Drawer.",
    "If it adds something to the page, give DialogContent into, so the reader is shown where it went.",
    "Pass dirty once a form has been typed in.",
    "Never open one the reader didn’t ask for, and never one from inside another.",
    "Put the form’s own verb on the main button, such as “Add client”, not OK.",
    "With a form, wrap DialogBody and DialogFooter in <form className=\"contents\"> so Enter submits and the middle still scrolls.",
    "Give a DialogBody of plain text tabIndex={0}, so it can be scrolled from the keyboard.",
  ],
  usage: {
    imports: `import { useRef, useState } from "react";
import { Button } from "@/components/moonlit/button";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/moonlit/dialog";
import { Field, FieldLabel } from "@/components/moonlit/field";
import { Input } from "@/components/moonlit/input";`,
    code: `function Clients() {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState(false);
  const [clients, setClients] = useState(["Harbour & Lane"]);
  const [added, setAdded] = useState("");
  const row = useRef<HTMLLIElement>(null);

  function add(form: FormData) {
    const name = String(form.get("client"));
    setClients([...clients, name]);
    setAdded(name);
    setOpen(false);
  }

  return (
    <>
      <Dialog
        open={open}
        dirty={typed}
        onOpenChange={(next) => {
          setOpen(next);
          setTyped(false);
          setAdded("");
        }}
      >
        <DialogTrigger render={<Button />}>Add client</DialogTrigger>
        {/* into: the sheet becomes the new row. While there isn't one, it goes back into the button. */}
        <DialogContent into={() => row.current}>
          <DialogHeader>
            <DialogTitle>Add a client</DialogTitle>
            <DialogDescription>You can invoice them straight away.</DialogDescription>
          </DialogHeader>
          <form className="contents" action={add} onChange={() => setTyped(true)}>
            <DialogBody>
              <Field name="client">
                <FieldLabel>Name</FieldLabel>
                <Input autoComplete="off" required />
              </Field>
            </DialogBody>
            <DialogFooter>
              <DialogClose render={<Button variant="secondary" type="button" />}>Cancel</DialogClose>
              <Button type="submit">Add client</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <ul>
        {clients.map((name) => (
          <li key={name} ref={name === added ? row : undefined}>
            {name}
          </li>
        ))}
      </ul>
    </>
  );
}`,
  },
};

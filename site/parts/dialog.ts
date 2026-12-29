import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "dialog",
  name: "Dialog",
  kind: "Component",
  purpose: "Holds a short task over the page, and gives the page back when it’s done.",
  behaviour: "The sheet comes up a little crooked, as if pulled off the press, and settles square over a dotted scrim. The header and footer stay put while a long middle scrolls.",
  file: "registry/moonlit/dialog.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react"],
  states: [
    { id: "form", label: "Short form" },
    { id: "long", label: "Long text" },
  ],
  checklist: [
    "Named by its title and described by its description",
    "Focus goes to the first field, stays inside, and returns to what opened it",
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
    ["DialogTrigger, DialogClose", "render", "Pass your own Button to render"],
    ["DialogContent size", "sm · md · lg", "384, 448 or 672 px wide at most"],
    ["DialogContent showClose", "boolean = true", "The cross in the corner"],
    ["DialogContent initialFocus", "RefObject", "Where focus goes, if not to the first field"],
    ["DialogHeader, DialogTitle, DialogDescription", "", "The title is required: it is the dialog’s name"],
    ["DialogBody", "", "Scrolls when there is more than fits"],
    ["DialogFooter", "", "Buttons; on a phone they stack, the main one on top"],
  ],
  motion: [
    ["Open", "from 10 px below, 97% and turned 1.2°, to square · 520 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Close", "fades to 98% in 320 ms; the page can be used straight away"],
    ["Scrim", "fades with it"],
    ["Reduced motion", "opacity only, 120 ms"],
  ],
  rules: [
    "Use it for one short task. If it needs steps or a lot of reading, give it a page.",
    "Before something that can’t be undone, use Confirm dialog. For a record beside its list, use Drawer.",
    "Never open one the reader didn’t ask for, and never one from inside another.",
    "Put the form’s own verb on the main button, such as “Add client”, not OK.",
    "With a form, wrap DialogBody and DialogFooter in <form className=\"contents\"> so Enter submits and the middle still scrolls.",
    "Give a DialogBody of plain text tabIndex={0}, so it can be scrolled from the keyboard.",
  ],
  usage: {
    imports: `import { Button } from "@/components/moonlit/button";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/moonlit/dialog";
import { Field, FieldLabel } from "@/components/moonlit/field";
import { Input } from "@/components/moonlit/input";`,
    code: `<Dialog>
  <DialogTrigger render={<Button />}>Add client</DialogTrigger>
  <DialogContent>
    <DialogHeader>
      <DialogTitle>Add a client</DialogTitle>
      <DialogDescription>They’ll appear on your next invoice.</DialogDescription>
    </DialogHeader>
    <form className="contents" action="/clients" method="post">
      <DialogBody>
        <Field name="client">
          <FieldLabel>Name</FieldLabel>
          <Input autoComplete="organization" required />
        </Field>
      </DialogBody>
      <DialogFooter>
        <DialogClose render={<Button variant="secondary" type="button" />}>Cancel</DialogClose>
        <Button type="submit">Add client</Button>
      </DialogFooter>
    </form>
  </DialogContent>
</Dialog>`,
  },
};

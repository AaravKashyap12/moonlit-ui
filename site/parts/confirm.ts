import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "confirm",
  name: "Confirm dialog",
  kind: "Component",
  purpose: "Asks before something that can’t be undone.",
  behaviour: "A decision slip that names the item and its consequence; the destructive button carries a small bin that fills with paper sheets while you hold it, shuts its lid when full, and lets them back out if you let go early.",
  file: "registry/moonlit/confirm-dialog.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "motion"],
  states: [
    { id: "hold", label: "Hold to confirm" },
    { id: "click", label: "Click to confirm" },
  ],
  checklist: [
    "alertdialog with the item and consequence as its name and description",
    "Cancel takes focus first; focus returns to the trigger",
    "Hold with pointer, Enter or Space; feedback starts on press, and letting go reverses from wherever the fill is",
    "Press twice instead of holding, for switch and screen-reader users",
    "Hold instruction is the button's description; the label says what is happening",
    "Button keeps one width through every label",
    "Waits for an async onConfirm; if it fails the slip stays open and says so",
    "Reduced motion: sheets appear in place, no falling and no lid",
  ],
  keys: [
    ["Tab", "Cancel first, then the hold button"],
    ["Hold Enter / Space", "Fill the bin"],
    ["Enter twice", "Confirm without holding"],
    ["Escape", "Cancel"],
  ],
  props: [
    ["action", "string", "Verb and object: “Delete project”"],
    ["item", "ReactNode", "Shown in bold"],
    ["consequence", "ReactNode", "What goes, for whom, and if it can be undone"],
    ["mode", "hold · click", "click is an ordinary destructive button"],
    ["holdDuration", "number = 900", "ms"],
    ["holdLabels", "{ hold, holding, again, working, done }", "Worked out from the verb: Hold to delete … Deleted, Hold to stop … Stopped"],
    ["onConfirm", "() => void | Promise", "The slip waits for a promise. If it rejects, the slip stays and says so"],
    ["failed", "string", "What it says then. Default “That didn’t work. Nothing was changed.”"],
    ["finalFocus", "RefObject", "Where focus goes on close, when the trigger goes away"],
    ["trigger, open, onOpenChange", "", "Uncontrolled with a trigger, or controlled"],
    ["FillingBin", "{ progress, open }", "The bin gauge on its own"],
  ],
  motion: [
    ["Slip", "centred; fades in and settles from 97% · 520 ms; leaves in 320 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Press", "from pointerdown or keydown: 98% in 140 ms; back in 260 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Hold", "900 ms · linear: the fill is the time held"],
    ["Sheets", "each falls through its own fifth of the hold, levelling from a 2–3° tilt; spring 150 ms, bounce .15"],
    ["Lid", "opens 20° · --moon-ease-snap; shuts when full · --moon-ease-thud; the action runs 150 ms later"],
    ["Early release", "fill springs back from where it is, keeping its velocity (280 ms, no bounce); empty in ≈ 450 ms"],
    ["Second press", "fills in 280 ms"],
    ["Label", "crossfade: old out 220 ms with 2 px blur, overlapping the new in 400 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Hover / focus", "lid lifts 7° · 360 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Done beat", "“Deleted” held 520 ms before the slip closes"],
    ["Reduced motion", "opacity only, 100 ms: sheets appear in place; no lid, no press scale"],
  ],
  rules: [
    "Prefer Undo over a confirmation; keep this for what can’t be undone.",
    "Name the item and the exact consequence; never “Are you sure?”.",
    "Use mode=\"click\" when the action is frequent.",
  ],
  usage: {
    imports: `import { Button } from "@/components/moonlit/button";
import { ConfirmDialog } from "@/components/moonlit/confirm-dialog";`,
    code: `<ConfirmDialog
  trigger={<Button variant="destructive">Delete project</Button>}
  action="Delete project"
  item="Northfield rebrand"
  consequence="Deletes 48 files, 3 shared links and every comment for everyone on the team. This can’t be undone."
  onConfirm={() => fetch("/api/projects/northfield-rebrand", { method: "DELETE" })}
/>`,
  },
};

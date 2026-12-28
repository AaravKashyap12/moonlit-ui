import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "toast",
  name: "Toast",
  kind: "Component",
  purpose: "Brief feedback that does not block, with Undo where it helps.",
  behaviour: "Settles onto its stack on a spring; older slips step back into two paper edges and fan out on hover; dismissing tears the slip away from its corner.",
  file: "registry/moonlit/toast.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react", "motion"],
  states: [{ id: "default", label: "Send, archive, export" }],
  checklist: [
    "Notifications landmark, announced politely",
    "F6 jumps to the stack; Tab reaches Undo and Dismiss",
    "Timers pause while hovered or focused",
    "Toasts with an action stay 8 s by default",
    "Close, swipe down or swipe right to dismiss",
    "At most two edges behind the front slip",
    "Promise states: loading, success, error",
    "Reduced motion: no travel or tear, a 120 ms fade",
  ],
  keys: [
    ["F6", "Jump to notifications"],
    ["Tab", "Move to Undo and Dismiss"],
    ["Escape", "Dismiss"],
  ],
  props: [
    ["useToast().add", "{ title, description, type, actionProps, timeout }", "Base UI's toast manager"],
    ["type", "success · error · warning · info · loading", ""],
    ["Toaster limit", "number = 3", "Front slip plus two edges"],
    ["Toaster timeout", "number = 5000", "Toasts with actionProps default to 8000"],
  ],
  motion: [
    ["Enter", "from 8 px below at scale .98 on the glide spring · 700 ms, nearly there by 300; the paper itself is opaque sooner, 220 ms"],
    ["Stack", "8 px per slip, 4% smaller · the same spring"],
    ["Fan out", "10 px gaps · the same spring; reverses from wherever it is"],
    ["Tear off", "3.5° about the bottom-left corner and a 10 px drop · 360 ms · cubic-bezier(.2,.8,.12,1); the fade runs a beat behind it. A swipe or flick leaves in 260 ms, at the hand's speed"],
  ],
  rules: [
    "Offer Undo in the toast instead of asking first.",
    "Write the title as what happened: “Invoice archived”.",
    "Don’t toast an ordinary copy; the copy button confirms itself.",
  ],
  setup: {
    say: "Put one Toaster around your app, in the root layout",
    code: `import { Toaster } from "@/components/moonlit/toast";

<body>
  <Toaster>{children}</Toaster>
</body>`,
  },
  usage: {
    imports: `import { Button } from "@/components/moonlit/button";
import { useToast } from "@/components/moonlit/toast";`,
    code: `function SendInvoice() {
  const toast = useToast();
  return (
    <Button onClick={() => toast.add({ title: "Invoice sent", description: "INV-2041 to Northfield Studio", type: "success" })}>
      Send invoice
    </Button>
  );
}`,
  },
};

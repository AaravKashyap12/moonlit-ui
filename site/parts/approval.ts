import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "approval",
  name: "Approval",
  kind: "Component",
  purpose: "Lets a person check, change, allow or refuse what an agent is about to do.",
  behaviour:
    "“Always” is a fader with its stops named: once, this address, this company, anyone. Slide it and the words the permission sets free light up in the request, with a count of the agent’s earlier asks it would have covered. Others waiting light up too, and one yes settles them all.",
  file: "registry/moonlit/approval.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react"],
  states: [
    { id: "email", label: "One request" },
    { id: "waiting", label: "Several waiting" },
    { id: "command", label: "A command" },
    { id: "danger", label: "Can’t be undone" },
    { id: "failed", label: "It fails first" },
    { id: "record", label: "Answered" },
    { id: "long", label: "Long words" },
    { id: "rtl", label: "Right to left" },
  ],
  checklist: [
    "Every value is a real field: changed words are underlined, and one press puts them back",
    "The fader is a native range underneath: arrow keys go a stop at a time, and each stop is read out in full",
    "Whatever a permission frees is tinted in the request; what must stay the same stays in ink",
    "A yes and a no both wait a few seconds and can be taken back; the second half of a double click doesn’t",
    "Requests of the same kind behind this one light up when the fader covers them, and come back in “also”",
    "A failure keeps everything, says why, and can be tried again",
    "Folds into its own record, which can be opened, undone or have its permission withdrawn",
    "“allows” is the same rule with no React in it, for your server",
    "Reduced motion: nothing travels; the seconds are still counted in words",
  ],
  keys: [
    ["Tab", "Through the values, No, the fader, Yes"],
    ["← →", "On the fader: one stop narrower or wider"],
    ["Home · End", "Just this once · as far as it goes"],
    ["⌘ / Ctrl + Enter", "Yes, from anywhere in the card"],
    ["Escape", "Leave a value"],
  ],
  props: [
    ["title · from · icon", "string · ReactNode", "The question, who asks and with what"],
    ["values", "{ id, label, value, code?, lines?, editable?, check? }[]", "Exactly what will be used"],
    ["reaches", "{ id, label, words, frees, wide? }[]", "How far a yes can go, narrowest first. Leave out where every time needs one"],
    ["reach · defaultReach · onReachChange", "string | null", "The stop the fader is at"],
    ["past", "Record<id, value>[]", "Its earlier asks, to count what each stop would have covered"],
    ["waiting · onLook", "{ id, values, words? }[] · (id) => void", "Others behind this one, and choosing one to see first"],
    ["onAllow", "({ values, changed, always, also }) => void | Promise", "Do it. Reject to show the error and offer another try"],
    ["onDeny", "(instead?: string) => void", "No, and what to do instead if they said"],
    ["onUndo · onRevoke", "() => void · (reach) => void", "Given, the record offers them"],
    ["grace", "number = 5000", "Milliseconds in which an answer can be taken back"],
    ["risk · warning", "\"destructive\" · ReactNode", "For what can’t be put right"],
    ["state · at", "asking · done · denied · expired · …", "How it stands, for one answered earlier"],
    ["words", "Partial<Words>", "Every word in it, to change or translate"],
    ["commandReaches", "(id, command) => reaches", "Works out the stops for a shell command"],
    ["allows", "(reach, values, next) => boolean", "Would this permission let it through? From approval-rules"],
  ],
  motion: [
    ["Fader", "follows the hand and is drawn to each stop; lands on a spring · 700 ms · ease-glide"],
    ["Freed words", "tint 400 ms · ease-quiet, at the moment the stop is passed"],
    ["Counts", "one mark after another, 14 ms apart · 280 ms each"],
    ["Waiting", "a line round the app’s mark runs out in the seconds left"],
    ["Folding up", "height 520 ms · ease-quiet; the heading stays where it is"],
    ["Reduced motion", "no travel; fades of 100 ms"],
  ],
  rules: [
    "Check the answer again where the work is done, with allows(). A card only asks.",
    "Show the exact values that will be used, never a summary of them.",
    "Order reaches from narrowest to widest, and mark one that covers nearly everything as wide.",
    "Leave out reaches for anything that deletes, pays or can’t be undone.",
  ],
  usage: {
    imports: `import { Approval, commandReaches } from "@/components/moonlit/approval";`,
    code: `<Approval
  title="Push to main?"
  from="Coder, in northfield/invoices"
  values={[{ id: "command", label: "Command", value: "git push origin main", code: true }]}
  reaches={commandReaches("command", "git push origin main")}
  words={{ once: "Run once", always: "Always run", done: "Pushed to main" }}
  onAllow={({ values }) => run(values.command)}
/>`,
  },
};

import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "rewind",
  name: "Rewind",
  kind: "Component",
  purpose: "Shows what several agents did over time, and what going back would undo.",
  behaviour:
    "Each agent has a lane. Pull the line back and everything after it lets go: what can be put back goes hollow, and what can’t, such as an email that was sent, stays red where it is. The same is said in words under it before anything is done.",
  file: "registry/moonlit/rewind.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react"],
  states: [
    { id: "now", label: "At rest" },
    { id: "back", label: "Pulled back" },
    { id: "one", label: "One agent" },
    { id: "long", label: "Long" },
    { id: "rtl", label: "Right to left" },
  ],
  checklist: [
    "What can’t be undone is shown before anything is, and never hidden in a count",
    "Something can be put back and still leave a mark: a file restored after someone read it",
    "The line is drawn to the moment before each thing, so nothing is cut in half",
    "Ids come newest first, the order they have to be put back in",
    "rewindTo is the same rule with no React in it",
    "The line is a slider: arrow keys go from one thing to the next, and it says what that would undo",
  ],
  keys: [
    ["← →", "Back or on to the next thing that was done"],
    ["Home", "Before the first"],
    ["End / Escape", "Now"],
  ],
  props: [
    ["agents", "{ id, name, icon? }[]", "One lane each"],
    ["events", "{ id, agent, label, at, to?, can, leaves? }[]", "can: undo · mark · never · none. leaves says what stays"],
    ["onRewind", "(at, ids) => void | Promise", "Put things back. Reject to leave the line where it is"],
    ["end · defaultAt", "number", "Milliseconds since 1970"],
    ["timeZone", "string", "The zone times are shown in. Default: the reader’s own"],
    ["rewindTo", "(events, at) => { undone, stays, kept }", "From rewind-rules"],
    ["words", "Partial<Words>", "Every word in it"],
  ],
  motion: [
    ["The line", "follows the hand; by keyboard it goes over 340 ms · ease-quiet"],
    ["Letting go", "each mark empties · 400 ms · ease-quiet"],
    ["Reduced motion", "none"],
  ],
  rules: ["Mark anything that left the building, an email, a payment, a post, as never.", "Take the state from before each step, or don’t call it undo."],
  usage: {
    imports: `import { Rewind } from "@/components/moonlit/rewind";`,
    code: `<Rewind
  agents={[{ id: "books", name: "Bookkeeper" }]}
  events={[
    { id: "1", agent: "books", label: "Renamed 12 files", at: start, to: start + 40_000, can: "undo" },
    { id: "2", agent: "books", label: "Emailed Halden Press", at: start + 90_000, can: "never", leaves: "It has been delivered" },
  ]}
  onRewind={(at, ids) => putBack(ids)}
/>`,
  },
};

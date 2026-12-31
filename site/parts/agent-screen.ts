import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "agent-screen",
  name: "Agent screen",
  kind: "Component",
  purpose: "Shows an agent using a page, each press before it’s made, and lets someone take over.",
  behaviour:
    "Its pointer goes to the thing, an outline is drawn round it, and only when the outline closes is it pressed. Catch its hand, or press anywhere on the page, and it’s yours. What can’t be taken back it doesn’t press at all: the outline stays open, and it asks.",
  file: "registry/moonlit/agent-screen.tsx",
  deps: ["@base-ui/react", "class-variance-authority"],
  states: [
    { id: "booking", label: "Booking a room" },
    { id: "asks", label: "It asks first" },
    { id: "yours", label: "You have it" },
    { id: "picture", label: "A picture of a page" },
    { id: "long", label: "Long" },
    { id: "rtl", label: "Right to left" },
  ],
  checklist: [
    "Nothing is ever pressed without its outline closing first, or a yes",
    "Taking over cancels the press that was coming; giving it back starts that step again",
    "The page can’t be used while the agent has it, and is fully yours when you do",
    "Works over a live page, by selector, or over a picture of one, by place",
    "What it’s about to do is announced, and Take over is a real button",
    "The outline follows its target when the page changes size",
  ],
  keys: [
    ["Tab", "To Take over, or Let it. When it’s yours, into the page"],
    ["Enter / Space", "Press them"],
  ],
  props: [
    ["title · address", "string", ""],
    ["children", "ReactNode", "The page, or a picture of it"],
    ["step", "{ id, target, say, ask? } | null", "target is a selector in the page, or { x, y, width, height } in percent"],
    ["onAct", "(step) => void", "Do it, then give the next step"],
    ["yours · defaultYours · onYoursChange", "boolean", "Who has it"],
    ["warning", "number = 1600", "Milliseconds for the outline to close"],
    ["words", "Partial<Words>", "Every word in it"],
  ],
  motion: [
    ["Its hand", "goes to the next thing · 720 ms · ease-turn"],
    ["The outline", "closes in the time there is to stop it"],
    ["Let go of", "the pointer goes to the corner and waits · 520 ms · ease-quiet"],
    ["Reduced motion", "the pointer is simply there; the outline still closes, because it’s the warning"],
  ],
  rules: ["Set ask on anything that pays, sends, deletes or agrees to terms.", "Work out the next step from the page as it is, so what the person did is left alone.", "Hold every action on the server too while it’s the person’s."],
  usage: {
    imports: `import { AgentScreen } from "@/components/moonlit/agent-screen";`,
    code: `<AgentScreen
  title="Quiet Rooms"
  step={{ id: "time", target: "[data-time='14:00']", say: "Press 14:00" }}
  onAct={(step) => act(step)}
  onYoursChange={(yours) => (yours ? hold() : resume())}
>
  <BookingPage />
</AgentScreen>`,
  },
};

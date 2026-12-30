import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "workflow",
  name: "Workflow canvas",
  kind: "Component",
  purpose: "Steps and the ways between them, with one thing always going through.",
  behaviour:
    "Change the thing and the way it takes changes under your hand, with each choice saying what it saw and what it decided. The strip under each amount marks where it would turn before you get there.",
  file: "registry/moonlit/workflow.tsx",
  deps: ["@number-flow/react", "lucide-react", "motion"],
  states: [
    { id: "order", label: "An order" },
    { id: "abroad", label: "A large one, going far" },
    { id: "loose", label: "A loose end" },
  ],
  checklist: [
    "It says where this one ends, and the nearest change that would send it somewhere else",
    "A choice shows the value it saw: £80, so yes",
    "Steps find their own places; move one and the rest stay where they are",
    "Join steps by dragging from the point under one, or by pressing the point and then the other step",
    "A step that leads nowhere has a red point, and the words say that it stops there",
    "A plain wheel scrolls the page; with Ctrl or a pinch it goes nearer",
    "Every step and every point can be reached with Tab, and says where it leads",
    "Reduced motion: nothing travels, the way is simply drawn",
  ],
  keys: [
    ["← →", "On an amount: a little more or less"],
    ["↑ ↓ ← →", "On a step: move it"],
    ["Enter / Space", "On a point: begin to join; then on a step: join it there"],
    ["Esc", "Stop joining"],
  ],
  props: [
    ["steps / defaultSteps / onStepsChange", "WorkflowStep[]", "id, label, kind, test, note, icon, x, y"],
    ["links / defaultLinks / onLinksChange", "WorkflowLink[]", "from, to, and when (yes or no) after a choice"],
    ["fields", "WorkflowField[]", "What can be known about the thing: a number, or one of a few"],
    ["sample / defaultSample / onSampleChange", "Record<string, number | string>", "The thing going through"],
    ["thing", "string", "What it is called, such as order"],
    ["label", "string", "Names the canvas"],
    ["height", "number = 440", "Of the canvas, in pixels"],
  ],
  motion: [
    ["The way", "is drawn at once, while you are still sliding"],
    ["The thing", "goes through once when you stop, at an even pace, 0.5 to 1.6 seconds"],
    ["Steps", "1:1 in the hand; joined differently, the rest find new places on a spring (k210 c27)"],
  ],
  rules: [
    "Up to about a dozen steps. After that, split it in two.",
    "Ask one thing at each choice, so that it can be answered yes or no.",
    "It shows where a thing would go. Doing it is up to you.",
  ],
  usage: {
    imports: `import { Workflow } from "@/components/moonlit/workflow";`,
    code: `<Workflow
  label="How an order goes out"
  thing="order"
  fields={[{ id: "total", label: "Order total", kind: "number", min: 0, max: 400, step: 5 }]}
  defaultSample={{ total: 80 }}
  defaultSteps={[
    { id: "in", label: "Order comes in", kind: "start" },
    { id: "big", label: "Over £60?", kind: "choice", test: { field: "total", is: "over", value: 60 } },
    { id: "free", label: "Free delivery", kind: "end" },
    { id: "post", label: "By post", kind: "end" },
  ]}
  defaultLinks={[
    { from: "in", to: "big" },
    { from: "big", to: "free", when: "yes" },
    { from: "big", to: "post", when: "no" },
  ]}
/>`,
  },
};

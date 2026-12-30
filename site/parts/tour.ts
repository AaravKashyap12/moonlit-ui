import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "tour",
  name: "Tour",
  kind: "Component",
  purpose: "Shows somebody new how to use a page, by having them use it.",
  behaviour:
    "A blue pointer comes out and does the move once, on the real control: it presses, types or carries. Then it steps back and waits for yours. There is no Next.",
  file: "registry/moonlit/tour.tsx",
  deps: ["lucide-react"],
  wide: true,
  states: [
    { id: "start", label: "Under way" },
    { id: "page", label: "Before it starts" },
  ],
  checklist: [
    "What the blue pointer does changes nothing: no click, no letter reaches the page",
    "The window in the shade is the page itself, so the real button, field or card is used",
    "It goes on when the thing is done: a press, some typing, or whatever you say counts with `when`",
    "If the next thing isn’t on the page yet, it waits until it is",
    "The pointer is gone the moment you make a start, and comes back once if nothing happens for a while",
    "Press in the shade and the window shows where to look",
    "By keyboard the focus goes where the window goes; Escape leaves; every step can be passed",
    "Each step is read out, with its number",
    "Reduced motion: no pointer and no travelling, only the window and the words",
  ],
  keys: [
    ["Enter · Space", "Use the real control, which has the focus"],
    ["Tab", "On to Show me, Skip and Leave"],
    ["Esc", "Leave the tour"],
  ],
  props: [
    ["steps", "TourStep[]", "In order"],
    ["step.target", "selector · ref · function", "What to use"],
    ["step.title, step.text", "string, ReactNode", "What to do, and why"],
    ["step.show", "\"press\" · { type } · { dragTo } · false", "What the blue pointer does"],
    ["step.when", "boolean", "Done when this turns true, for anything but a press or typing"],
    ["open, defaultOpen, onOpenChange", "(open, finished) => void", "Whether it is running, and whether it got to the end"],
    ["onStepChange", "(step) => void", "To remember where somebody stopped"],
    ["end", "{ title, text }", "Said at the end"],
    ["container", "HTMLElement", "Keeps it inside one element instead of the window"],
  ],
  motion: [
    ["Window and words", "one spring, about 560 ms, no overshoot"],
    ["Blue pointer", "sets out and arrives gently, on a slight curve · 860 ms"],
    ["Typing", "a letter every 62 ms"],
    ["Carrying", "1.15 s across"],
    ["Reduced motion", "none of it"],
  ],
  rules: [
    "Three to five steps, and each one a thing somebody will really do tomorrow.",
    "Leave them with something real at the end, not a sample.",
    "Say what to do in the title and why in the text.",
    "Offer it once, and keep a way to start it again.",
  ],
  usage: {
    imports: `import { Tour } from "@/components/moonlit/tour";`,
    code: `<Tour
  open={isNew}
  onOpenChange={(open, finished) => remember({ open, finished })}
  steps={[
    { target: "#new", title: "Start a note", text: "Press this to make one." },
    { target: "#name", title: "Give it a name", text: "A few words will do.", show: { type: "Dark covers" } },
    {
      target: "#card",
      title: "Move it along",
      text: "Drop it in Ready.",
      show: { dragTo: "#ready" },
      when: note?.column === "ready",
    },
  ]}
  end={{ title: "That’s all there is to it" }}
/>`,
  },
};

import type { PartMeta } from "@/site/parts/types";

export const part: PartMeta = {
  id: "curve",
  name: "Curve editor",
  kind: "Component",
  purpose: "Sets how something moves. Show it with your hand, and it finds the curve.",
  behaviour:
    "The graph and the puck stand at the same height, so the line is simply where the puck is, moment by moment. Push the puck up the way it should go and your hand writes the line; let go, and two handles come out to the CSS curve that fits.",
  file: "registry/moonlit/curve-editor.tsx",
  deps: ["lucide-react"],
  states: [
    { id: "use", label: "Moving something real" },
    { id: "over", label: "Past the end and back" },
  ],
  checklist: [
    "Push the puck and the line is written as you go; throw it and it flies the rest of the way",
    "Finds the nearest cubic-bezier() and the duration, and says how close it came",
    "Your own line stays behind the curve, faint, until you change something",
    "Marks on the rail show the puck at even moments: wide apart is fast",
    "Both handles work by hand or with the arrow keys",
    "The field takes cubic-bezier(), four numbers, or a name such as ease-out",
    "A movement that stops short is not kept, and it says why",
    "onPlay lets your own piece play along",
    "Reduced motion: nothing plays by itself; Play still plays, because you asked",
  ],
  keys: [
    ["Arrow keys, on a handle", "One hundredth"],
    ["Shift + arrow", "A tenth"],
    ["Enter, on the puck", "Play"],
    ["↑ ↓, on the duration", "10 ms, or 100 with Shift"],
  ],
  props: [
    ["value, defaultValue, onValueChange", "[x1, y1, x2, y2]", "As in cubic-bezier()"],
    ["duration, defaultDuration, onDurationChange", "number = 600", "Milliseconds. A movement by hand sets it too"],
    ["onPlay", "(curve, duration) => void", "Each time it plays, so that your own piece can play along"],
    ["presets", "{ label, curve }[]", "The ready-made ones on the tray"],
    ["curveAt", "(curve, t) => number", "Where a curve is at a moment, for your own drawing"],
    ["fitCurve", "(points) => { curve, miss }", "The nearest curve to any movement you have recorded"],
  ],
  motion: [
    ["Being pushed", "none: the puck is where the hand is"],
    ["Let go on the way", "a spring carries it to the top at the speed it had; thrown hard, it goes a little past"],
    ["Handles coming out", "680 ms, quick at first"],
    ["Playing", "your curve, for your duration; then a rest of 620 ms and 520 ms down again"],
  ],
  rules: [
    "Let people hear or see their own piece move with it: use onPlay.",
    "Keep it for tools where movement is the work. In settings, offer Slow, Normal and Fast.",
  ],
  usage: {
    imports: `import { CurveEditor, curveCss } from "@/components/moonlit/curve-editor";`,
    code: `<CurveEditor value={curve} onValueChange={setCurve} onPlay={playMine} />

panel.style.transitionTimingFunction = curveCss(curve);`,
  },
};

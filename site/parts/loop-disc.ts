import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "loop-disc",
  name: "Loop disc",
  kind: "Component",
  purpose: "A short loop printed round a disc. Give it a push, and at the right speed it comes alive.",
  behaviour:
    "Turned slowly it is a disc of drawings. Past about six a second each lands exactly where the last one was, and they move: the harder the push, the faster they go. As it slows they slip out of step, and it comes to rest on a drawing.",
  file: "registry/moonlit/loop-disc.tsx",
  deps: ["lucide-react"],
  states: [
    { id: "hares", label: "A hare, running" },
    { id: "frames", label: "From your frames" },
  ],
  checklist: [
    "Push it with a mouse or a finger, let it turn itself, or go through it a drawing at a time",
    "The disc is a slider: arrow keys go a drawing on or back, Space starts and stops it",
    "Give it frames and it prints the disc, or draw the whole disc yourself",
    "Anything but a multiple of the number of drawings drifts at speed, as the grass does here",
    "Drawn only when the picture changes: twelve times a second at twelve a second, and not at all at rest",
    "Reduced motion: it isn’t pushed for you, and only turns if you ask it to",
  ],
  keys: [
    ["→ ←", "A drawing on · back"],
    ["Space", "Turn · stop"],
  ],
  props: [
    ["label", "string", "What moves: \"A hare, running\""],
    ["frames", "(string | CanvasImageSource)[]", "The drawings, in order: 6 to 24"],
    ["disc, steps", "string | CanvasImageSource, number = 12", "Or a whole disc of your own, and how many drawings are on it"],
    ["pace", "number = 12", "Drawings a second, when it turns itself"],
    ["push", "boolean = true", "Gives it a push the first time it is seen"],
    ["defaultPlaying, onPlayingChange", "boolean, (playing) => void", "Whether it is turning itself"],
    ["controls", "boolean = true", "The buttons underneath"],
    ["color", "string", "The card the frames are printed on"],
  ],
  motion: [
    ["A push", "runs on and slows over about five seconds"],
    ["Turning itself", "up to speed in about a second"],
    ["Coming alive", "between 4.6 and 7 drawings a second the smear gives way to the moving picture"],
  ],
  rules: [
    "The last frame has to lead back to the first.",
    "Simple shapes with a clear outline: they are small, and there are many of them.",
    "For anything longer than two seconds use a video.",
  ],
  usage: {
    imports: `import { LoopDisc } from "@/components/moonlit/loop-disc";`,
    code: `<LoopDisc label="A hare, running" frames={["/hare-1.svg", "/hare-2.svg", "/hare-3.svg", "/hare-4.svg", "/hare-5.svg", "/hare-6.svg"]} />`,
  },
};

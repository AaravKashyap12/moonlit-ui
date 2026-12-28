import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "signature",
  name: "Signature pad",
  kind: "Component",
  purpose: "Takes a signature, drawn or typed, with what signing does printed under the line.",
  behaviour: "Ink follows the pointer as smooth curves from a nib that thickens only slightly with pressure and slowness; Undo and Clear lift strokes off the line.",
  file: "registry/moonlit/signature-pad.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react"],
  states: [
    { id: "approve", label: "Draw" },
    { id: "typed", label: "Typed name" },
  ],
  checklist: [
    "A long typed name is written smaller, so all of it shows",
    "Mouse, pen and touch under pointer capture; coalesced events keep fast strokes round",
    "touch-action: none on the drawing surface only, so the page still scrolls around it",
    "Stroke width varies about ±12% with pen pressure and speed; smooth curves, not a polyline",
    "Undo, Clear and \"Type your name instead\" are always visible; Cmd/Ctrl+Z undoes a stroke",
    "The consequence is printed under the line, wraps in full in both modes and describes the whole field",
    "Switching between drawn and typed keeps both",
    "onChange gives an SVG document and a data URL, or null when empty",
    "Reduced motion: strokes lift off in 100 ms",
  ],
  keys: [
    ["Tab", "Type your name instead, Undo, Clear"],
    ["Cmd/Ctrl + Z", "Undo the last stroke"],
  ],
  props: [
    ["consequence", "ReactNode", "Required. \"Signing approves INV-2041\""],
    ["onChange", "(value: SignatureValue | null) => void", "{ kind, svg, dataUrl } plus strokes or name"],
    ["label", "ReactNode", "Default \"Signature\""],
    ["allowTyped · defaultMode · defaultName", "boolean · \"draw\" | \"type\" · string", "The typed alternative"],
    ["exportInk · exportFont", "string", "Ink and typed font in the exported SVG"],
    ["disabled", "boolean", ""],
  ],
  motion: [
    ["Ink", "follows the pointer within a frame; no easing, no lag beyond light smoothing"],
    ["Undo", "the last stroke fades out · 440 ms · cubic-bezier(.2,.8,.12,1); press again without waiting"],
    ["Clear", "all strokes fade out together · 440 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Hint", "\"Sign above the line\" fades on the first stroke · 220 ms"],
    ["Reduced motion", "fades 100 ms"],
  ],
  rules: [
    "Always say what signing does, in the consequence: the document and the amount. Keep IDs and amounts whole in an inline-block span, which still wraps if one is wider than the line.",
    "Keep the typed alternative unless a drawn mark is a legal requirement.",
    "Keep the signature if the submit fails; never clear it on an error.",
  ],
  usage: {
    imports: `import { SignaturePad } from "@/components/moonlit/signature-pad";`,
    code: `<SignaturePad
  consequence={<>Signing approves INV-2041 for <span className="inline-block max-w-full">£4,800.00</span></>}
  onChange={(signature) => setSignature(signature)}
/>`,
  },
};

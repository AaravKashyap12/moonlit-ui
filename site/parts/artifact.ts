import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "artifact",
  name: "Artifact pane",
  kind: "Component",
  purpose: "Holds something a person and an AI are writing together, beside the chat.",
  behaviour:
    "Whatever you type is yours: it gets a line of ink down its side, and nothing the AI does can change it. Ask for the whole thing again and it writes round you. Where it would have changed your words it says so under them, and you take it or you don’t.",
  file: "registry/moonlit/artifact-pane.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react"],
  states: [
    { id: "letter", label: "A letter" },
    { id: "yours", label: "One paragraph yours" },
    { id: "offer", label: "It wants to change it" },
    { id: "busy", label: "Writing" },
    { id: "long", label: "Long" },
    { id: "rtl", label: "Right to left" },
  ],
  checklist: [
    "mergeDraft never changes, moves or drops what the person wrote",
    "Put your words back as they were and the paragraph stops being yours",
    "Everything it changed is marked word by word until you say you’ve seen it",
    "A plain textarea for each paragraph: undo, spelling and dictation work",
    "Enter starts a paragraph, and splits one in the middle",
    "Whose a paragraph is is said in its name, not only drawn",
  ],
  keys: [
    ["Enter", "A new paragraph"],
    ["Backspace", "In an empty one: take it out"],
    ["Tab", "Next paragraph, its lock, then the question"],
  ],
  props: [
    ["title", "string", ""],
    ["blocks", "{ id, text, yours?, was?, offer? }[]", "A text that begins “# ” is a heading"],
    ["onChange", "(blocks) => void", ""],
    ["onAsk · busy", "(text) => void · boolean", "Ask for a new version"],
    ["onClose", "() => void", ""],
    ["mergeDraft", "(blocks, next) => blocks", "Puts a new version in without touching theirs. From draft-merge"],
    ["words", "Partial<Words>", "Every word in it"],
  ],
  motion: [
    ["Yours", "a line of ink is drawn down the side · 520 ms · ease-pen"],
    ["Changed words", "arrive in the live colour and settle · 640 ms"],
    ["Reduced motion", "none"],
  ],
  rules: ["Always put a new version through mergeDraft.", "Give the model the person’s paragraphs as fixed, so the rest reads well round them.", "Keep a paragraph’s id for as long as it’s about the same thing."],
  usage: {
    imports: `import { ArtifactPane, mergeDraft } from "@/components/moonlit/artifact-pane";`,
    code: `<ArtifactPane
  title="Letter to Halden Press"
  blocks={blocks}
  onChange={setBlocks}
  busy={busy}
  onAsk={async (text) => setBlocks(mergeDraft(blocks, await rewrite(blocks, text)))}
/>`,
  },
};

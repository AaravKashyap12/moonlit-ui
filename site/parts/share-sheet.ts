import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "share-sheet",
  name: "Share sheet",
  kind: "Component",
  purpose: "Sends something to somebody, and shows what else would go with it.",
  behaviour:
    "The place, the time, the camera and your name are tied to the picture. Press one and the thread lets go of it. A line says what the person you chose will see, and for a link that anyone can open the private ones come off by themselves.",
  file: "registry/moonlit/share-sheet.tsx",
  deps: ["@base-ui/react", "lucide-react"],
  states: [
    { id: "open", label: "Open" },
    { id: "page", label: "Before" },
    { id: "failed", label: "It fails" },
  ],
  checklist: [
    "Everything that goes along is in sight, on the picture, before anything is sent",
    "One press takes a thing off, one ties it on again",
    "What had better not go to somebody comes off when they are chosen, and comes back when they are not",
    "One sentence says exactly what they will see, and is read aloud when it changes",
    "Nothing is sent until the button that names who gets it is pressed",
    "Afterwards it says what was left out; if it fails, it says nothing was sent",
    "Real switches, and real radio buttons, in a real dialog",
    "The line keeps room for two, so no face moves under a finger",
  ],
  keys: [
    ["Tab", "The tags, the people, the button"],
    ["Space", "Take a tag off, or tie it on"],
    ["← →", "From person to person"],
    ["Esc", "Leave, with nothing sent"],
  ],
  props: [
    ["title, preview", "string, ReactNode", "What is being sent, and what it looks like"],
    ["extras", "ShareExtra[]", "{ id, label, value, icon, says }: what would go with it"],
    ["to", "ShareTo[]", "{ id, label, picture, says, without }: who it can go to"],
    ["without", "string[]", "The extras that come off by themselves for this one"],
    ["onShare", "(to, extras) => void | Promise", "Send it, with only these extras; throw if it fails"],
    ["noun", "string", "What it is called in a sentence: “the picture”"],
    ["open, defaultOpen, onOpenChange", "boolean", "Whether it is there"],
    ["ShareTags", "preview, extras, kept, onKeep", "The picture and its tags without the sheet, for where a post is written"],
    ["trigger, container", "ReactElement, HTMLElement", "The button that opens it; keeps it inside one element"],
  ],
  motion: [
    ["Sheet", "520 ms in, 320 ms out · cubic-bezier(.32,.72,0,1)"],
    ["Thread", "runs back to the picture in 360 ms, out again in 420 ms"],
    ["Tag", "comes to rest at a slant over 520 ms"],
    ["Sent", "the picture leaves in 620 ms with all that is tied to it"],
    ["Reduced motion", "none of it"],
  ],
  rules: [
    "Name everything that goes, even what seems harmless.",
    "Take those things out of the file as well. The tags are a promise.",
    "Use `without` for links anyone can open.",
    "For what to do with a thing other than send it, use an Action sheet.",
  ],
  usage: {
    imports: `import { Clock, MapPin } from "lucide-react";
import { ShareSheet } from "@/components/moonlit/share-sheet";`,
    code: `<ShareSheet
  title="Moonrise.png"
  preview={<img src={photo.url} alt="" />}
  extras={[
    { id: "place", label: "Place", value: "The old pier", icon: <MapPin />, says: "the place" },
    { id: "time", label: "Time", value: "Tue 21:40", icon: <Clock />, says: "the time" },
  ]}
  to={[
    { id: "priya", label: "Priya", picture: <Face of="Priya" /> },
    { id: "link", label: "Anyone with the link", picture: <LinkIcon />, without: ["place"] },
  ]}
  trigger={<button>Share</button>}
  onShare={(to, extras) => send(photo, to, extras)}
/>`,
  },
};

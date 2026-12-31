import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "avatar",
  name: "Avatar",
  kind: "Component",
  purpose: "Represents a person, their presence, and who else is here.",
  behaviour: "A contact sheet: the portrait under the pointer or focus lifts 2 px and one shared name label glides to it; presence is a dot cut out of the portrait, solid for online and hollow for away.",
  file: "registry/moonlit/avatar.tsx",
  deps: ["@base-ui/react", "class-variance-authority"],
  states: [
    { id: "group", label: "Group" },
    { id: "presence", label: "Sizes & presence" },
  ],
  checklist: [
    "Each avatar is one image named with the person and their state",
    "Group is one tab stop; arrow keys, Home and End move between portraits",
    "Focus shows the same lift and name label as hover",
    "“+N” is a named button that lists everyone else with their state",
    "Presence never relies on colour alone: solid, hollow or ring, and spoken",
    "Monogram fallback in the same footprint as a photo",
    "Reduced motion: no lift or glide; the label changes in place",
  ],
  keys: [
    ["Tab", "Enter the group, then the “+N” button"],
    ["← → / Home End", "Move between portraits"],
    ["Enter / Space", "Open the “+N” list"],
    ["Escape", "Close the list"],
  ],
  props: [
    ["name", "string", "Required; labels the avatar and makes the monogram"],
    ["tint", "string", "A colour for the ground of a monogram; its letters turn white"],
    ["size", "xs · sm · md · lg", ""],
    ["shape", "circle · square", ""],
    ["status", "online · away · busy · offline", "A dot cut out of the portrait"],
    ["count, halftone", "number · boolean", ""],
    ["AvatarGroup", "{ people, max = 4, size, label }", "Set --avatar-halo to the surface colour"],
  ],
  motion: [
    ["Lift", "2 px · 360 ms up, 440 ms back down · cubic-bezier(.2,.8,.12,1)"],
    ["Name label", "glides between portraits · 360 ms; fades 340 ms in, 220 ms out"],
    ["Presence change", "fill interpolates once · 360 ms"],
    ["Overflow list", "grows from the +N button: scale .97 → 1 · 340 ms · cubic-bezier(.2,.8,.12,1); leaves in 220 ms"],
  ],
  rules: [
    "Always pass the person’s name.",
    "Inside a card, set [--avatar-halo:var(--card)] on the card so overlaps cut cleanly.",
    "Show four portraits or fewer; the rest go behind “+N”.",
  ],
  usage: {
    imports: `import { Avatar, AvatarGroup } from "@/components/moonlit/avatar";`,
    code: `<Avatar name="Mei Tanaka" status="away" />
<AvatarGroup
  label="Editors"
  people={[
    { name: "Ines Duarte", status: "online" },
    { name: "Kofi Mensah", status: "online" },
    { name: "Ravi Iyer", status: "busy" },
  ]}
/>`,
  },
};

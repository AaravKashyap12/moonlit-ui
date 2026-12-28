import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "hovercard",
  name: "Link preview",
  kind: "Component",
  purpose: "Lets a reader glance at a linked page without leaving this one.",
  behaviour:
    "After a short wait for intent, a card with the page's title, domain and excerpt rises out of the link. Moving to another link glides the same card there instead of closing and reopening it.",
  file: "registry/moonlit/hover-card.tsx",
  deps: ["@base-ui/react", "motion"],
  states: [
    { id: "prose", label: "In prose" },
    { id: "list", label: "Reading list" },
  ],
  checklist: [
    "Opens after 500 ms of hover; closes 200 ms after the pointer leaves, so you can move onto the card",
    "One card per HoverCardGroup: after the first, other links open at once and it glides there",
    "The sheet stretches to the new height with its edge by the link held still; text never spills outside it",
    "Keyboard focus opens it after the same wait, without the rise; Escape dismisses it",
    "The link is an ordinary link; on touch it just navigates",
    "Wrapped links preview from the line you hovered",
    "Reduced motion: opacity only, no glide",
  ],
  keys: [
    ["Tab", "Focus a link; its card opens after the wait"],
    ["Esc", "Dismiss the card"],
    ["Enter", "Follow the link"],
  ],
  props: [
    ["HoverCardLink", "href, preview, delay = 500, closeDelay = 200, side?", "An <a> with its preview"],
    ["HoverCardGroup", "side = \"top\"", "Its links share one card that glides between them"],
    ["LinkPreviewData", "{ title, domain, excerpt, meta? }", "What the card shows"],
    ["HoverCardFace", "preview", "The card's face, if you compose your own"],
  ],
  motion: [
    ["Open", "rises 6 px out of the link, scale .97 → 1 and 2 px blur clears · 340 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Close", "settles 3 px back toward the link, scale .985 and opacity · 220 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Glide between links", "spring, no bounce, 420 ms visual duration, from where it is; the sheet stretches on the same spring"],
    ["Text swap", "old: opacity, scale .985, 2 px blur · 220 ms; new, overlapping: 6 px from the direction of travel, 400 ms spring"],
    ["Keyboard", "no rise or glide; opacity 80 ms"],
    ["Reduced motion", "opacity only · 100 ms"],
  ],
  rules: [
    "Only preview optional information; the link text must say where it goes.",
    "Group links that sit close together in a HoverCardGroup so they share one card.",
    "Keep excerpts to two or three sentences; the card clamps to three lines.",
  ],
  usage: {
    imports: `import { HoverCardGroup, HoverCardLink } from "@/components/moonlit/hover-card";`,
    code: `<HoverCardGroup>
  <p>
    We proofed on{" "}
    <HoverCardLink
      href="/notes/uncoated"
      preview={{
        title: "Why uncoated paper prints warmer",
        domain: "papernotes.studio",
        excerpt: "Without a coating the fibres drink the ink, so dots spread and the colour sits a shade warmer.",
      }}
    >
      uncoated stock
    </HoverCardLink>
    , which dries a shade warmer.
  </p>
</HoverCardGroup>`,
  },
};

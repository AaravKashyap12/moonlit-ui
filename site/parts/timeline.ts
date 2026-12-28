import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "timeline",
  name: "Activity timeline",
  kind: "Component",
  purpose: "Shows what happened to a record, and what is due next, in order.",
  behaviour:
    "A new event opens at the top, the spine grows up from the event before it, and its dot lands as the spine arrives; what is still to come stays dashed.",
  file: "registry/moonlit/timeline.tsx",
  deps: ["motion"],
  states: [{ id: "invoice", label: "Invoice history" }],
  checklist: [
    "Newest first; DOM order is the order on screen",
    "Day labels stay pinned while their events scroll; the spine runs past them",
    "Past events are solid, upcoming ones dashed, and the state is also in words",
    "Times are real <time> elements with the full date for screen readers",
    "New events are announced politely",
    "A new event scrolls the feed back to the top if you had scrolled away",
    "The scrolling area is keyboard-focusable when it scrolls",
    "Reduced motion: new rows fade in, no opening, growing or landing",
  ],
  keys: [["Tab", "Focus the feed when it scrolls, then arrow keys scroll it"]],
  props: [
    ["events", "TimelineEvent[]", "id, at, title, actor, meta, status"],
    ["now", "number", "Epoch ms. Later events are upcoming"],
    ["label", "string", "Names the feed"],
    ["maxHeight", "number | string", "Scroll inside the feed and pin day labels"],
    ["timeZone / locale", "string", "Fixed by default so server and client agree"],
  ],
  motion: [
    ["Row opens", "height 0 → auto · spring, 460 ms, no bounce; the rows below are carried down"],
    ["Spine", "grows up from the older event, revealed by a clip · spring, 540 ms, 60 ms in"],
    ["Dot lands", "scale .9 → 1 and opacity · spring, 360 ms, bounce .1 · as the spine arrives, 340 ms in"],
    ["Text drops in", "y −6 px → 0 · spring 460 ms, no bounce; opacity and 2 px blur clear in 420 ms"],
    ["Row leaves", "ink fades in 220 ms, the gap closes on a 360 ms spring"],
  ],
  rules: [
    "Use a timeline when order in time is the point; use a table to compare records.",
    "Write the outcome in the title or status (\"Payment failed\"), never in colour alone.",
    "Pass `now` from the server or a fixed clock so the first render matches.",
  ],
  usage: {
    imports: `import { Timeline } from "@/components/moonlit/timeline";`,
    code: `<Timeline
  label="INV-2041 activity"
  now={Date.UTC(2026, 11, 14, 15, 20)}
  events={[
    { id: "reminder", at: "2026-12-15T09:00:00Z", title: "Payment reminder to Northfield Studio" },
    { id: "viewed", at: "2026-12-14T14:52:00Z", actor: "Northfield Studio", title: "viewed INV-2041", status: "Viewed" },
    { id: "sent", at: "2026-12-14T11:05:00Z", actor: "You", title: "sent INV-2041", meta: "To accounts@northfield.studio", status: "Sent" },
  ]}
/>`,
  },
};

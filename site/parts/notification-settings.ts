import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "notification-settings",
  name: "Notification settings",
  kind: "Section",
  wide: true,
  purpose: "What may call you, when, and how much of last week that would have been.",
  behaviour:
    "Last week is drawn as a mark for each time it called you: tall and blue if you opened it, short and pale if you didn’t. Point at one to hear what it was, or draw across several to hear what they were together. Make it quieter, and what won’t come any more leaves, what can wait goes to the hour it waits for, and it says how many of the ones you opened you would still have had.",
  file: "registry/moonlit/notification-settings.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "motion"],
  states: [
    { id: "loud", label: "As it was" },
    { id: "quiet", label: "Quieter" },
  ],
  checklist: [
    "What “Make it quieter” chooses is worked out from what they really opened",
    "Says the price of quiet as well: how many of the ones they opened would still come",
    "By day or by kind: one press, and every mark goes to its other row",
    "Each row is one group of radios: arrow keys choose, Tab goes on",
    "The quiet hours are two sliders on the picture itself, with their times said aloud",
    "The new number is announced once it changes",
    "One press makes it quieter, and one puts it back",
    "On a phone the week stays in sight while the choices go by under it",
  ],
  keys: [
    ["← →", "Choose when, or move the edge of the quiet hours by half an hour"],
    ["Tab", "The next kind"],
    ["Arrows", "On the week: from one mark to the next, and between rows"],
    ["Esc", "Lets go of what was drawn"],
  ],
  props: [
    ["kinds", "{ id, label, note? }[]", "What can call someone"],
    ["week", "{ day, minute, kind, opened?, text? }[]", "The last seven days as they were: one for each time, with opened and what it said if you have them"],
    ["value, defaultValue, onValueChange", "NotificationChoice", "{ on, when: { [kind]: \"now\" | \"daily\" | \"never\" }, quiet: [until, from] | null }"],
    ["quieter", "NotificationChoice | null", "What “Make it quieter” chooses. Left out, it is worked out from what they opened"],
    ["dailyAt", "number = 17", "The hour the daily message comes"],
    ["days", "string[]", "Short names for the days, in order"],
    ["defaultView", "\"day\" | \"kind\"", ""],
  ],
  motion: [
    ["Make it quieter", "one after another they leave, or travel to their hour · 1.7 s in all, and it can be turned back half way"],
    ["Marks", "set off at once and settle · 760 ms, 420 ms under a hand · cubic-bezier(.2,.8,.12,1), from wherever they are"],
    ["The number", "counts with them, and keeps up with a hand"],
    ["Reduced motion", "marks are in their new places at once"],
  ],
  rules: [
    "Send opened. Without it every mark is the same, and nobody can see which were worth it.",
    "Send the real week. Up to about 600 marks move smoothly; past that, send a sample and say so.",
    "Save on every change. There is no Save button because there is nothing to forget.",
  ],
  usage: {
    imports: `import { NotificationSettings } from "@/components/moonlit/notification-settings";`,
    code: `<NotificationSettings
  kinds={[{ id: "mentions", label: "Someone names you" }, { id: "status", label: "Builds and checks" }]}
  week={lastWeek}
  defaultValue={{ on: true, quiet: [8, 22], when: { mentions: "now", status: "daily" } }}
  onValueChange={save}
/>`,
  },
};

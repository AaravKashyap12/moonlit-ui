import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "notification-settings",
  name: "Notification settings",
  kind: "Section",
  wide: true,
  purpose: "What may call you, when, and how much of last week that would have been.",
  behaviour:
    "Last week is drawn as a mark for each time it called you, and the marks move to where your settings would have put them. Turn something off and its marks sink. Ask for it daily and they gather into one. Drag the edge of the quiet hours and the night is swept into the morning, while the number at the top falls.",
  file: "registry/moonlit/notification-settings.tsx",
  deps: ["@base-ui/react", "@number-flow/react", "class-variance-authority", "motion"],
  states: [
    { id: "loud", label: "As it was" },
    { id: "quiet", label: "Quieter" },
  ],
  checklist: [
    "Each row is one group of radios: arrow keys choose, Tab goes on",
    "The quiet hours are two sliders on the picture itself, with their times said aloud",
    "The new number is announced once it changes",
    "One press makes it quieter, and one puts it back",
    "On a phone the week stays in sight while the choices go by under it",
  ],
  keys: [
    ["← →", "Choose when, or move the edge of the quiet hours by half an hour"],
    ["Tab", "The next kind"],
  ],
  props: [
    ["kinds", "{ id, label, note? }[]", "What can call someone"],
    ["week", "{ day, minute, kind }[]", "The last seven days as they were: one for each time"],
    ["value, defaultValue, onValueChange", "NotificationChoice", "{ on, when: { [kind]: \"now\" | \"daily\" | \"never\" }, quiet: [until, from] | null }"],
    ["quieter", "NotificationChoice | null", "What “Make it quieter” chooses"],
    ["dailyAt", "number = 17", "The hour the daily message comes"],
    ["days", "string[]", "Short names for the days, in order"],
  ],
  motion: [
    ["Marks", "set off at once and settle · 760 ms, 420 ms under a hand · cubic-bezier(.2,.8,.12,1), from wherever they are"],
    ["The number", "digits roll · 620 ms"],
    ["Reduced motion", "marks are in their new places at once"],
  ],
  rules: [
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

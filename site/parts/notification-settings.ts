import type { Part } from "./types";

export const part: Part = {
  id: "notification-settings",
  name: "Notification settings",
  purpose: "What may call you, and when: a row of bells, with a dot in each for every time it rang last week.",
  behaviour:
    "Each kind of notification is a bell, with a dot in it for every time it called you last week, and the strong ones are those you opened. It can ring when something happens, ring once a day with the others, or not at all, and then what wouldn’t have come goes grey in it. One press makes it all quieter, and the number says how much of last week would have been left, and how many of the ones you opened would still have come. Under the bells is the week, a mark for each time it called you: pull midnight in from either end for quiet hours, or point at a mark to read what it was.",
  file: "registry/moonlit/notification-settings.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "motion"],
  states: [
    { id: "loud", label: "As it was" },
    { id: "quiet", label: "Quieter" },
  ],
  checklist: [
    "What “Make it quieter” chooses is worked out from what they really opened",
    "Says the price of quiet as well: how many of the ones they opened would still come",
    "All seven days in one line, or by day, or by kind: one press, and every mark goes to its other row",
    "Each bell is one group of radios: arrow keys choose, Tab goes on",
    "The quiet hours are two sliders on the picture itself, with their times said aloud",
    "The new number is announced once it changes",
    "One press makes it quieter, and one puts it back",
    "On a phone the bells hang in rows of three, each over its own choice",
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
    ["defaultView", "\"all\" | \"day\" | \"kind\"", "How the week is drawn to begin with. All of it in one line, if left out"],
    ["--moon-brand", "CSS colour", "The dots and marks that count. Your theme’s own, if left out"],
  ],
  motion: [
    ["Make it quieter", "one after another they leave, or travel to their hour · 1.7 s in all, and it can be turned back half way"],
    ["A bell", "swings until it hangs still · 1.5 s, when it’s pointed at. What wouldn’t have come goes grey · 420 ms"],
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

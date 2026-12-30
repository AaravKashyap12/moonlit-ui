import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "notifications",
  name: "Notifications",
  kind: "Component",
  purpose: "Lists what has happened, and lets people put each thing off until a time that suits them.",
  behaviour:
    "Pull one aside and there is a ruler of time under it: an hour, this evening, tomorrow, Monday. How far you pull is how long it waits. Pull it the other way to clear it.",
  file: "registry/moonlit/notifications.tsx",
  deps: ["lucide-react"],
  states: [
    { id: "list", label: "A few waiting" },
    { id: "times", label: "Choosing a time" },
    { id: "empty", label: "Nothing" },
  ],
  checklist: [
    "The time you would get is said in full while you pull (“Back tomorrow, at 09:00”), not after",
    "Undo stays in the row itself, where the thing was, until the time is up or something else is put away",
    "The same times as buttons: press L, or the clock that shows under a pointer",
    "Pulling is sideways only, so the page still scrolls under a finger",
    "Arrow keys go from one to the next; Delete clears; the focus goes to Undo and back again",
    "What was done is said aloud, with the news that it can be undone",
    "onLater and onClear are called once, when it can no longer be undone",
    "Reduced motion: rows go and come back without sliding by themselves",
  ],
  keys: [
    ["↑ ↓", "From one to the next"],
    ["Enter", "Open it"],
    ["L", "Choose a time, then ← → and Enter"],
    ["Delete", "Clear it"],
    ["Esc", "Leave the times"],
  ],
  props: [
    ["Notifications", "title, action, empty", "The list, its heading, and what it says with nothing in it"],
    ["later", "{ label, says, until }[]", "The times on the ruler, nearest first"],
    ["onLater, onClear", "(id, later) => void", "When it can no longer be undone"],
    ["undoFor", "number = 5200", "How long that is, in ms"],
    ["laterFrom", "(now, locale?) => Later[]", "Four sensible times from now, if you don’t want to work them out"],
    ["NotificationGroup", "label", "One day, or one place. It goes when it is empty"],
    ["Notification", "id, title, picture, time, unread, onOpen, children", "One of them. The children are a line or two more"],
  ],
  motion: [
    ["Under the hand", "the row follows the pointer exactly"],
    ["Let go", "a spring with no overshoot, about 400 ms, at the speed it already has"],
    ["Closing up", "360 ms · cubic-bezier(.2,.8,.12,1), once it can no longer be undone"],
    ["Reduced motion", "nothing moves by itself"],
  ],
  rules: [
    "Say who and what in the title, and put their words or the numbers on the second line.",
    "Bring a thing back with a new id when its time is up.",
    "Three to five times. The last should be days away, not weeks.",
    "Mark as unread only what has not been seen.",
  ],
  usage: {
    imports: `import { Notification, NotificationGroup, Notifications, laterFrom } from "@/components/moonlit/notifications";`,
    code: `<Notifications
  later={laterFrom(new Date())}
  onLater={(id, later) => snooze(id, later.until)}
  onClear={(id) => clear(id)}
>
  <NotificationGroup label="Today">
    <Notification id="1" title="Priya asked you to look at Faster search" time="4 min" unread>
      Can you check the empty state before Friday?
    </Notification>
  </NotificationGroup>
</Notifications>`,
  },
};

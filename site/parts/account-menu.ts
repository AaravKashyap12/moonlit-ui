import type { Part } from "./types";

export const part: Part = {
  id: "account-menu",
  name: "Account menu",
  purpose: "What is behind your own picture: settings, signing out, and where else you are signed in.",
  behaviour:
    "Every place you are signed in is drawn, its screen as bright as it was lately used. One you may not know is marked, and your picture is too. Press it to read when and where, and sign it out: its screen goes dark.",
  file: "registry/moonlit/account-menu.tsx",
  deps: ["@base-ui/react"],
  states: [
    { id: "open", label: "Open" },
    { id: "page", label: "Before" },
    { id: "alone", label: "Only here" },
  ],
  checklist: [
    "Where you are signed in is the first thing in the menu, not four pages down",
    "A place you may not know is marked before the menu is opened",
    "Each says when and where it was last used, in words; brightness only repeats it",
    "One press signs out one place, one press all the others, and you stay",
    "If signing out fails, the screen comes on again and it says so",
    "A place that is put out stays where it was until the menu is shut, so nothing jumps",
    "The focus goes in and comes back; Escape and a press outside shut it",
    "Reduced motion: the screen is simply dark",
  ],
  keys: [
    ["Enter · Space", "Open, choose, sign out"],
    ["Tab", "From one thing to the next"],
    ["Esc", "Shut it"],
  ],
  props: [
    ["name, email, picture", "string, string, ReactNode", "Whose it is"],
    ["places", "AccountPlace[]", "{ id, kind, name, seen, where, days, here, odd }"],
    ["kind", '"laptop" | "phone" | "tablet" | "screen"', "How it is drawn"],
    ["odd", "string", "What is not as usual about it: “New”"],
    ["onSignOut", "(ids) => void | Promise", "Sign out of these; throw if it fails"],
    ["onKnown", "(id) => void", "The reader says an odd one is theirs; stop marking it"],
    ["items", "AccountItem[]", "{ id, label, icon, aside, href, onSelect }"],
    ["open, defaultOpen, onOpenChange", "boolean", "Whether it is there"],
    ["AccountPlaces", "places, onSignOut", "The places without the menu, for a settings page"],
    ["container", "HTMLElement", "Where it is drawn"],
  ],
  motion: [
    ["Menu", "340 ms in, 220 ms out, from the picture"],
    ["A screen going off", "to a line and then a point, 460 ms; 90 ms apart when there are several"],
    ["Reduced motion", "none of it"],
  ],
  rules: [
    "Call places what people call them: “Kitchen”, not “Mac OS X 10.15”.",
    "Mark only what is really unusual, or nobody will look.",
    "Keep to five or six items; the rest belongs in settings.",
    "To change team or project, use a Workspace switcher.",
    "Set --moon-account-screen to light the screens in another colour.",
  ],
  usage: {
    imports: `import { Settings } from "lucide-react";
import { AccountMenu } from "@/components/moonlit/account-menu";`,
    code: `<AccountMenu
  name="Ada Lindqvist"
  email="ada@example.com"
  picture={<img src={ada.picture} alt="" />}
  places={[
    { id: "1", kind: "laptop", name: "This laptop", seen: "Now", here: true },
    { id: "2", kind: "phone", name: "Phone", seen: "10 minutes ago", where: "Leith" },
    { id: "3", kind: "screen", name: "Library", seen: "Tuesday, 02:14", where: "Lisbon", days: 3, odd: "New" },
  ]}
  items={[{ id: "settings", label: "Settings", icon: <Settings />, href: "/settings" }]}
  onSignOut={(ids) => endSessions(ids)}
  onKnown={(id) => trust(id)}
/>`,
  },
};

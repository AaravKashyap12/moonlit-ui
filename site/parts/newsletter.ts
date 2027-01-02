import type { Part } from "./types";

export const part: Part = {
  id: "newsletter",
  name: "Newsletter",
  purpose: "Somewhere to sign up for letters, with a year of them to look at first.",
  behaviour:
    "Every letter that was sent last year stands where it was sent, and can be pressed to read how it began. Choose what you want to hear about and the others lie down, while the button counts how many that leaves. So nobody has to be promised that there won’t be too many.",
  file: "registry/moonlit/newsletter.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react", "motion"],
  states: [
    { id: "all", label: "All of them" },
    { id: "some", label: "Only some" },
  ],
  checklist: [
    "The button says how many a year it would be, from what was really sent",
    "Any letter can be opened before giving an address",
    "Asks for one thing, and says what to do if it isn’t right",
    "Says the day the next one goes",
    "Can’t be sent with nothing chosen",
  ],
  keys: [
    ["Tab", "To each letter, each topic, the address"],
    ["Enter · Space", "Open a letter, or put it away"],
  ],
  props: [
    ["letters", "Letter[]", "id, sent, subject, topics, minutes, and how it began"],
    ["topics", "{ id, label, color? }[]", "color is what its stamp is printed in. Leave it at one topic, and there is nothing to choose"],
    ["next", "Date", "When the next one goes"],
    ["onSubscribe", "({ email, topics }) => Promise", "Throw an Error, and what it says is shown"],
    ["archive", "{ label, href }", ""],
    ["title, now, locale", "", ""],
  ],
  motion: [
    ["Letters", "lie down one after another, or get up · 620 ms · cubic-bezier(.2,.8,.12,1)"],
    ["The page", "comes out of its envelope · 620 ms"],
    ["Reduced motion", "they are down, or up"],
  ],
  rules: [
    "Give the real year. If you sent sixty, let it show sixty.",
    "If you mean to send more than last year, say so here before you do.",
  ],
  usage: {
    imports: `import { Newsletter } from "@/components/moonlit/newsletter";`,
    code: `<Newsletter
  title="Letters from the workshop"
  topics={[{ id: "made", label: "What we made" }, { id: "sale", label: "Things for sale" }]}
  letters={[
    { id: "1", sent: new Date("2026-01-15"), subject: "A chair that took all winter", topics: ["made"], minutes: 4, begins: "It began as a repair." },
    { id: "2", sent: new Date("2026-02-12"), subject: "Six stools", topics: ["sale"], minutes: 1 },
  ]}
  onSubscribe={({ email, topics }) => fetch("/api/letters", { method: "POST", body: JSON.stringify({ email, topics }) })}
/>`,
  },
};

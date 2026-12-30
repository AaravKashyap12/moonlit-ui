import { partById, parts } from "@/site/catalogue";
import { SEARCH_WORDS } from "@/site/search-words";

/** How a person would ask for each part, to follow "I need". */
export const NEEDS: Record<string, string> = {
  folio: "a little book.", score: "to play a recording.", peel: "to keep something hidden.", folder: "somewhere for the papers.",
  witness: "answers with their sources.", hours: "a time that suits everyone.", measure: "text that is easy to read.", prints: "to show some photographs.",
  button: "a good button.", "split-button": "two ways to send it.", copy: "something easy to copy.", bin: "to throw things away.", stamp: "to say it’s done.",
  confirm: "to ask before deleting.", "theme-toggle": "it to work at night.", toast: "to say it worked.", alert: "to warn someone.", progress: "to show how far along it is.",
  meter: "to see what’s left.", skeleton: "something while it loads.", empty: "a kinder empty page.", field: "to ask for an email.", combobox: "to find one in a long list.",
  select: "to pick from a few.", choice: "to compare before choosing.", checkbox: "to tick things off.", radio: "one or the other.", switch: "to turn it on.",
  stepper: "a few more of these.", slider: "a little more, or less.", date: "to pick a date.", otp: "to check it’s really them.", rating: "to know if they liked it.",
  tags: "to label things.", "inline-edit": "to rename it right there.", composer: "to say something.", signature: "somewhere to sign.", file: "to take a file.",
  upload: "to send a lot at once.", tabs: "to switch between views.", breadcrumb: "to know where I am.", pagination: "to turn the pages.", steps: "to go one step at a time.",
  tree: "to look through folders.", command: "to find anything fast.", dropdown: "a menu.", "context-menu": "a right-click menu.", popover: "a few settings, nearby.",
  hovercard: "a glance at a link.", tooltip: "to explain an icon.", dialog: "to stop and ask.", drawer: "to open it beside the page.", lightbox: "to look closer.",
  card: "to keep things together.", accordion: "answers, when wanted.", resizable: "more room on one side.", carousel: "to flick through a few.", sortable: "to put them in order.",
  table: "to add up what’s owed.", filters: "to narrow it down.", chart: "to see how we’re doing.", stat: "one number that matters.", heatmap: "a year at a glance.",
  timeline: "to see what happened.", compare: "before and after.", avatar: "to see who’s here.", badge: "to show where it stands.", kbd: "a shortcut.",
  approval: "to let a person approve what an agent does.",
  run: "to show what an agent is doing.",
  answer: "to show an AI reply people can check.",
  inbox: "an inbox.",
  dashboard: "a dashboard.",
  "sign-in": "a sign in screen.",
  "notification-settings": "notification settings.",
  "hero-live": "a hero that shows the product working.",
  changelog: "a changelog.",
  footer: "a footer.",
  pricing: "a pricing section.",
  sidebar: "a sidebar for my app.",
  prompt: "to ask an AI something.",
  colour: "to pick a colour.",
  time: "to pick a time.",
  curve: "to set how something moves.",
  password: "to choose a password.",
  range: "to filter between two values.",
  seats: "to let people choose their seats.",
  shortcut: "to let people choose a shortcut.",
  crop: "to crop a picture.",
  "bar-chart": "to compare amounts.",
  kanban: "to move work through stages.",
  donut: "to show what a whole is made of.",
  uptime: "to show that a service is up, and when it wasn't.",
  flow: "to show where money or people come from and go.",
  gantt: "to plan work that has to happen in order.",
  surface: "to show how something changes over two things at once.",
  "log-viewer": "to read a log.",
  turntable: "to play a few songs.",
  highlighter: "to mark words on a page.",
  fitted: "to set a big headline.",
  picture: "to show a picture while it loads.",
  weather: "to show the weather.",
  loupe: "to look closely at a picture.",
  "music-box": "to say something with a tune.",
  globe: "to show where people are.",
  dock: "a bar of apps people can drop things on.",
  "live-pill": "to show a job that is still running.",
  "bottom-sheet": "a panel that pulls up over a map.",
  notifications: "a list of notifications people can put off.",
  contents: "a contents list for a long page.",
  tour: "to show new people round my app.",
  "radial-menu": "tools round the pointer.",
  thinking: "to show how an AI reached its answer.",
  "tool-call": "to show a call an agent made.",
  "code-stream": "to show code being written.",
  context: "to show how much an AI remembers.",
  branches: "to change a question and keep both answers.",
  voice: "to let someone speak to an AI.",
  "team-members": "a team members page.",
  "calendar-app": "a calendar for the week.",
  questions: "a list of frequent questions.",
  "call-to-action": "a call to action.",
  onboarding: "an onboarding screen.",
  features: "a features section.",
  "not-found": "a 404 page.",
  "chat-app": "a team chat.",
  suggestions: "to offer what to ask next.",
  "search-results": "a search results page.",
  quotes: "to show what people say.",
  checkout: "to take payment for an order.",
  "order-tracking": "to show where an order is.",
  invoice: "to show somebody a bill.",
  billing: "a billing and usage page.",
  "file-library": "to show somebody their files.",
  booking: "to let somebody book a time.",
};
export const needOf = (id: string) => NEEDS[id] ?? `${/^[aeiou]/i.test(partById[id].name) ? "an" : "a"} ${partById[id].name.toLowerCase()}.`;

/** The example that says most about a part by itself. */
export const SHOWN: Record<string, string> = { date: "calendar", peel: "key", stat: "single", badge: "status", otp: "verify", score: "sketch", confirm: "hold" };

const SMALL = new Set("i need want a an the to of for in on it is and or some something somewhere my me with that this can we be".split(" "));
const words = (s: string) => s.toLowerCase().replace(/[^a-z0-9\s-]/g, " ").split(/[\s-]+/).filter((w) => w.length > 1 && !SMALL.has(w));
const known = parts.map((p) => ({ id: p.id, name: words(`${p.name} ${p.id}`), alias: words(SEARCH_WORDS[p.id] ?? ""), said: words(`${needOf(p.id)} ${p.purpose}`) }));

/** The part closest to what was asked for, or null when nothing is close. */
export function closest(text: string): string | null {
  const asked = words(text);
  if (!asked.length) return null;
  let best: string | null = null, top = 0;
  for (const k of known) {
    let n = 0;
    for (const w of asked) {
      const near = (list: string[]) => list.reduce((m, x, i) => Math.max(m, x === w ? 1 - Math.min(0.3, i * 0.03) : w.length > 2 && x.startsWith(w) ? 0.62 : x.length > 3 && w.startsWith(x) ? 0.7 : 0), 0);
      n += Math.max(near(k.name) * 3, near(k.alias) * 2.4, near(k.said) * 1.4);
    }
    n /= asked.length ** 0.5;
    if (n > top) (top = n), (best = k.id);
  }
  return top > 0.8 ? best : null;
}

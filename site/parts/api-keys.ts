import type { Part } from "./types";

export const part: Part = {
  id: "api-keys",
  name: "API keys",
  purpose: "Every key, cut by how much it’s used, and a safe way to find out if anybody would miss it.",
  behaviour:
    "Each key has a tooth for every week, as tall as it was used, and the names of what called it. One that nobody has used for months has gone to rust, with a web on it. Switch one off and it says what would stop, and offers to try it for five minutes, after which it comes back by itself. Its place in the case stays empty, so you can see what’s missing. The ones nobody uses can go together, and are kept for a week. A new one is a blank, and is shown once.",
  file: "registry/moonlit/api-keys.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react", "motion"],
  states: [
    { id: "five", label: "Two that nobody uses" },
    { id: "tidy", label: "All of them in use" },
    { id: "none", label: "None yet" },
  ],
  checklist: [
    "Nothing in use is switched off without saying what would stop",
    "A trial ends by itself, and counts down",
    "Switched off is not gone: there is a week to change your mind",
    "Asks what a new key is for, as that is what nobody remembers",
    "The whole of a key is shown once, with something to copy it",
    "The last four letters are on its cap, as you have them in your notes",
  ],
  keys: [
    ["Tab", "From one key to the next"],
    ["Space", "Switch it off, or say what would happen"],
  ],
  props: [
    ["keys", "ApiKey[]", "id, name, its last four letters, calls by the day, and what uses it"],
    ["scopes", "{ id, label, note }[]", "What a new one may be allowed"],
    ["trial, keep, idle", "number = 5, 7, 45", "Minutes of a trial, days one is kept, and days without use that make it idle"],
    ["onSwitch", "(id, on, trial) => void", ""],
    ["onMake", "({ name, can }) => Promise<string>", "Makes one, and gives back the whole of it"],
    ["now, locale", "Date, string", ""],
    ["CutKey", "{ days, ends, cap, idle, out }", "From cut-key: one key, without the list"],
    ["--moon-keycase-felt, --moon-keycase-place", "CSS colours", "The case, and the places cut out in it. Mustard"],
  ],
  motion: [
    ["A key", "is lifted out by its cap · 420 ms, and lies down again · 620 ms"],
    ["What would stop", "opens under the key · 520 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Reduced motion", "a key is there or it isn’t, and what would stop is open"],
  ],
  rules: [
    "End a trial on your server as well. A closed laptop shouldn’t keep the till shut.",
    "Record what called, and not only how often. “The till” is worth more than a number.",
  ],
  usage: {
    imports: `import { ApiKeys } from "@/components/moonlit/api-keys";`,
    code: `<ApiKeys
  keys={[
    { id: "1", name: "The till", ends: "w8ra", calls: lastNinetyDays, uses: ["the till in the shop"] },
    { id: "2", name: "Test, do not use", ends: "c2hd", calls: others, uses: ["somebody’s laptop"] },
  ]}
  onSwitch={(id, on, trial) => save(id, on, trial)}
  onMake={({ name, can }) => create(name, can)}
/>`,
  },
};

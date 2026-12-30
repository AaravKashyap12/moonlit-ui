import type { PartMeta } from "@/site/parts/types";

export const part: PartMeta = {
  id: "password",
  name: "Password field",
  kind: "Component",
  purpose: "Takes a password, and shows what it is really worth to someone guessing it.",
  behaviour:
    "Each character lands on the strip as wide as it is worth. When eight of them turn out to be a word, they squeeze together into the sliver a word is worth, and a sentence says why. The padlock is where there is enough.",
  file: "registry/moonlit/password-field.tsx",
  deps: ["lucide-react"],
  states: [
    { id: "weak", label: "Easy to guess" },
    { id: "strong", label: "Hard to guess" },
    { id: "empty", label: "Empty" },
    { id: "signin", label: "Signing in" },
  ],
  checklist: [
    "Knows common passwords, words and their endings, names, places, years, dates, runs, keys that sit together, repeats, and @ for a",
    "Its list of about 5,000 English words, names and places is 12 KB as sent. In three books it had never seen, it knew 99 words in 100, some by their shape",
    "It can’t know every name. When it sees letters that could be one, it says so instead of calling them safe",
    "Says what is wrong in a sentence, and what would put it right",
    "While it is hidden, nothing it recognises is printed: it says “the first 8” instead",
    "Worked out on the page. Nothing is sent, and nothing is kept",
    "Makes one up from the browser’s own random numbers: words you can say and type",
    "Pasting works, and so do password managers",
    "Showing it keeps the caret where it was",
    "Says when caps lock is on",
    "The sentence is read out as it changes, and belongs to the field",
    "Reduced motion: the strip is simply as it should be",
  ],
  keys: [["Tab", "The field, then show, then make one"]],
  props: [
    ["value, defaultValue, onValueChange", "(value, worth) => void", "worth is { digits, seconds, pieces }"],
    ["own", "string[]", "What a guesser would know: their name, their email, your site’s name"],
    ["enough", "number = 13.5", "Digits of guesses needed. 13.5 is about ten years at a hundred thousand a second"],
    ["meter", "boolean = true", "False leaves a plain field with an eye, for signing in"],
    ["suggest", "boolean = true", "Offer to make one up"],
    ["name, id, required, disabled, autoComplete, placeholder", "", "As on any input"],
    ["worthOf", "(password, { own, rate }) => Worth", "The estimate alone"],
    ["makePassword", "(digits, between) => string", "One made up, for your own button"],
  ],
  motion: [
    ["A character arriving", "opens to its width in 300 ms"],
    ["A word being recognised", "its letters squeeze together over 520 ms"],
    ["One made for you", "the words arrive 55 ms apart, 420 ms each"],
    ["The eye", "its line is drawn or taken away in 360 ms"],
  ],
  rules: [
    "Don’t ask for a capital, a number and a symbol. That is how people arrive at Password1!",
    "Allow at least 64 characters, and allow spaces.",
    "On your server, refuse passwords known to be stolen. This part can’t know them all.",
  ],
  usage: {
    imports: `import { PasswordField } from "@/components/moonlit/password-field";`,
    code: `<PasswordField
  name="password"
  aria-label="Choose a password"
  own={[user.name, user.email]}
  onValueChange={(value, worth) => setReady(worth.digits >= 13.5)}
/>

<PasswordField meter={false} name="password" aria-label="Password" />`,
  },
};

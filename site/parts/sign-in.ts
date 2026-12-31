import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "sign-in",
  name: "Sign in",
  kind: "Section",
  wide: true,
  purpose: "An address, then a code or a password, or another way in.",
  behaviour:
    "The picture beside the form is the moon as it is tonight, cut in lines, and it is also how far you have got: an address brings first light, each digit brings the sun nearer, and it is up when you are in. Get the code wrong and the night comes back, and the hare lays back its ears.",
  file: "registry/moonlit/sign-in.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react"],
  states: [
    { id: "code", label: "With a code" },
    { id: "password", label: "With a password" },
  ],
  checklist: [
    "One field at a time, and the next one has the focus",
    "The way in you used last time is marked, so nobody makes a second account by mistake",
    "A slip such as gmial.com is caught before a code is sent to nobody",
    "Works with password managers, passkeys and codes filled in by the phone",
    "Says when Caps Lock is on",
    "The picture is drawn only while it changes, and lets go of its memory when it leaves",
  ],
  keys: [["Enter", "Go on to the next step"]],
  props: [
    ["name, mark", "string, ReactNode", "What is being signed in to"],
    ["onEmail", "(email) => \"code\" | \"password\" | Promise", "Told the address. Say what to ask for next"],
    ["onCode, onPassword", "(email, secret) => unknown", "Reject with an Error and its message is shown"],
    ["ways, onWay", "{ id, label, icon }[]", "Other ways in, such as a passkey"],
    ["lastWay", "string", "The way this person used last time: a way’s id, or \"email\""],
    ["onDone", "() => void", "Once the sun is up. Open the app here"],
    ["Night", "time, moon?, sorry?", "The picture by itself, from the same install"],
  ],
  motion: [
    ["The picture", "900 ms a step and 1900 ms for the sunrise, quick at first and slow to settle, from wherever it is"],
    ["Steps", "the next one arrives in place · 520 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Reduced motion", "the picture changes at once"],
  ],
  rules: [
    "Remember the way in with a cookie or local storage and pass it as lastWay.",
    "Keep messages to what to do next. “That code didn’t match. Try it again.”",
  ],
  usage: {
    imports: `import { SignIn } from "@/components/moonlit/sign-in";`,
    code: `<SignIn
  name="Fieldnotes"
  lastWay="email"
  onEmail={(email) => sendCode(email)}
  onCode={(email, code) => checkCode(email, code)}
  onDone={() => router.push("/")}
/>`,
  },
};

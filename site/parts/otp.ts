import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "otp",
  name: "One-time code",
  kind: "Component",
  purpose: "Takes a short verification or invite code.",
  behaviour:
    "Each character fades into its cell at once, the caret glides from cell to cell, a pasted code ripples in left to right, and a wrong code shakes once and clears.",
  file: "registry/moonlit/otp-input.tsx",
  deps: [],
  states: [
    { id: "verify", label: "Verify" },
    { id: "invite", label: "Invite code" },
  ],
  checklist: [
    "One real input under the cells: paste, autofill (one-time-code), undo and screen readers work as in any field",
    "A pasted code replaces what is there, from the first cell; separators and spaces are dropped",
    "Numeric keypad on phones; alphanumeric mode upper-cases letters",
    "onComplete can return false (or a promise of false) to reject: one shake, then the cells clear and stay ready to type",
    "Read-only and aria-busy while a returned promise is pending",
    "The wrong code is announced in text, not only by the shake",
    "Reduced motion: characters fade in place, the caret jumps, and a rejection inks the rules instead of shaking",
  ],
  keys: [
    ["0–9, A–Z", "Fill the next cell"],
    ["Backspace", "Clear the last cell"],
    ["⌘V / Ctrl V", "Paste a whole code"],
  ],
  props: [
    ["length", "number = 6", "Number of cells"],
    ["groupSize", "number = 3", "Cells per group; 0 for no separator"],
    ["mode", "digits · alphanumeric", "digits shows the number pad"],
    ["value · defaultValue · onValueChange", "string", "Controlled or not"],
    ["onComplete", "(code) => boolean | void | Promise", "Return false to reject the code"],
    ["invalid", "boolean", "Mark it invalid yourself, e.g. an expired code"],
    ["name · disabled · autoFocus · aria-*", "", "Passed to the real input"],
  ],
  motion: [
    ["Character appears", "opacity 0 → 1 · 80 ms; no travel, since typing is frequent"],
    ["Caret glide", "one caret, transform 140 ms · cubic-bezier(.23,1,.32,1); appears without travel; blink restarts after each move"],
    ["Paste ripple", "45 ms per cell, at most 6 steps, left to right; each character inks in over 280 ms"],
    ["Active rule", "2 px rule, scaleX .6 → 1 · 160 ms and opacity 100 ms"],
    ["Wrong code", "one damped shake −6, 5, −3, 1.5 px · 520 ms · cubic-bezier(.4,0,.2,1); old characters fade with a 2 px blur by 600 ms while the field is already empty; typing clears them at once; the caret returns when they are gone"],
    ["Reduced motion", "opacity only, 100 ms; no shake, the rules ink in the error colour"],
  ],
  rules: [
    "Always say why a code failed in text next to the field; the shake alone is easy to miss.",
    "Give the field a name with aria-label or aria-labelledby, and keep autocomplete=\"one-time-code\".",
    "Don’t split the code into separate inputs; it breaks paste and autofill.",
  ],
  usage: {
    imports: `import { OtpInput } from "@/components/moonlit/otp-input";`,
    code: `<OtpInput
  aria-label="Sign-in code"
  onComplete={async (code) => {
    const ok = await verify(code);
    if (!ok) setMessage("That code didn't match. Try again.");
    return ok;
  }}
/>`,
  },
};

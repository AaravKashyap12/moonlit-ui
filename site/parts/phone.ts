import type { PartMeta } from "@/site/parts/types";

export const part: PartMeta = {
  id: "phone",
  name: "Phone number field",
  kind: "Component",
  purpose: "Takes a number from anywhere, shows what is missing, and what time it is there.",
  behaviour:
    "A dot stands in for each digit still to come, grouped as that country writes its numbers. Start with + and the country finds itself. Below is a small window onto the sky over there, so you see the moon before you ring.",
  file: "registry/moonlit/phone-field.tsx",
  deps: ["@base-ui/react", "lucide-react"],
  states: [
    { id: "typing", label: "Half typed" },
    { id: "night", label: "Night there" },
    { id: "wide", label: "A wide country" },
    { id: "empty", label: "Empty" },
  ],
  checklist: [
    "Paste +81 90 1234 5678, 0081 or 090 1234 5678: all are taken, and all are kept as +819012345678",
    "The 0 you dial at home stays where you typed it, and is left out of the value",
    "Nothing shifts as you type: each dot is as wide as a digit",
    "The caret stays put when you mend a digit in the middle",
    "Too long, too short or unknown, it is never refused",
    "Knows 100 countries by their own rules. Any other is kept as typed, and it says so",
    "Says “usually” where a country’s numbers vary in length",
    "Mobile or landline is told by the first digits. A few countries share them, so take it as a hint",
    "Where a country has more than one clock, it gives the first and the last",
    "Its own table, about 4 KB as sent. No other package",
  ],
  keys: [
    ["Enter · ↓", "Open the countries, from the button"],
    ["A to Z · +91", "Find one, by name or by code"],
    ["Escape", "Close them"],
  ],
  props: [
    ["value, defaultValue", "string", "As it is kept: “+919876543210”"],
    ["onValueChange", "(value, reading) => void", "The reading has country, national, kind, missing, extra and complete"],
    ["defaultCountry", "string = “GB”", "Until the number says otherwise"],
    ["first", "string[]", "Put at the top of the list"],
    ["time", "boolean = true", "The window, and the time there"],
    ["locale", "string = “en-GB”", "For the names of countries and the time"],
    ["name", "string", "For a form"],
    ["readPhone", "(text, country) => reading", "The same reading, for your server"],
  ],
  motion: [
    ["Another country", "the sun goes round to where it is there, in 0.5 to 1.3 s by how far"],
    ["Nightfall", "the stars come out, and a light goes on in the house, in half a second"],
  ],
  rules: [
    "Use the time where someone will ring. On a sign-up form set time to false.",
    "“Complete” is about length and first digits. Only a message or a call can tell you it is theirs.",
    "Keep the value. Write it out for people with readPhone.",
  ],
  usage: {
    imports: `import { PhoneField } from "@/components/moonlit/phone-field";`,
    code: `<PhoneField
  name="phone"
  defaultCountry="GB"
  onValueChange={(value, reading) => setReady(reading.complete)}
/>`,
  },
};

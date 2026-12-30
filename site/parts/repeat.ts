import type { PartMeta } from "@/site/parts/types";

export const part: PartMeta = {
  id: "repeat",
  name: "Repeat field",
  kind: "Component",
  purpose: "Takes a repeating rule in words, and shows the days it comes to.",
  behaviour:
    "Say it as you would to somebody. It says it back so that it can mean only one thing, offers what else it could have meant, and lays the days on a sheet of weeks. The ones it will miss, and the ones that fall on a holiday, are said at once.",
  file: "registry/moonlit/repeat-field.tsx",
  deps: [],
  states: [
    { id: "second", label: "Every second Thursday" },
    { id: "lost", label: "The 31st" },
    { id: "holiday", label: "Falls on a holiday" },
  ],
  checklist: [
    "“Every second Thursday” is every two weeks, or the second of the month. It says which, and offers the other",
    "“No 31st in February, April and June”, with “Use the last day” beside it",
    "“26 March is Good Friday. Skip it”, from the holidays you give",
    "Press any of its days to skip that one, and again to put it back",
    "Or press the days of the week, and the words write themselves",
    "Knows weekdays, fortnights, quarters, “the last Friday”, “at 9.30”, “until June” and “six times”",
    "Weeks run on from month to month without a break",
    "Gives you the days, and the rule as calendars write it",
    "A word it doesn’t know makes it say so. It never guesses: “every year on Christmas Day” is not a rule yet",
    "It reads English only. Days are named in any language",
    "Reduced motion: days are simply there",
  ],
  keys: [
    ["Tab", "To the words, the days of the week, and the sheet"],
    ["Arrow keys", "About the sheet"],
    ["Enter · Space", "Skip a day, or put it back"],
  ],
  props: [
    ["onValueChange", "(rule, { days, skipped, rrule }) => void", "The rule, its days, and FREQ=WEEKLY;INTERVAL=2"],
    ["defaultText", "string", "What is typed to begin with"],
    ["start", "string", "The first day it can fall on: “2027-01-14”. Today if left out"],
    ["holidays", "{ date, name }[]", "Days when nothing happens"],
    ["weeks", "number = 9", "How many are on the sheet"],
    ["locale", "string = “en-GB”", "For the names of days and months"],
    ["readRule, sayRule, toRRule", "functions", "The same reading, for your server"],
  ],
  motion: [
    ["A day", "comes up from .6 of its size in 320 ms"],
    ["Everything else", "answers as you type"],
  ],
  rules: [
    "Keep the rule and the skipped days, not a list of dates.",
    "Give it the holidays of the place where it happens.",
    "Print the sentence it says back on the invitation.",
  ],
  usage: {
    imports: `import { RepeatField } from "@/components/moonlit/repeat-field";`,
    code: `<RepeatField
  defaultText="every second Thursday"
  holidays={[{ date: "2027-03-26", name: "Good Friday" }]}
  onValueChange={(rule, { days, rrule }) => save(rrule)}
/>`,
  },
};

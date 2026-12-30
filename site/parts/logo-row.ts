import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "logo-row",
  name: "Logo row",
  kind: "Section",
  wide: true,
  purpose: "Who uses it, and whether any of them is about as big as whoever is asking.",
  behaviour:
    "The logos stand on a ruler by how many people work there, from one to ten thousand. Slide along it to say how many you are, and the ones about your size light up while the line above says how many that is, and what the nearest one uses it for. Press any of them to hear about it.",
  file: "registry/moonlit/logo-row.tsx",
  deps: ["@base-ui/react"],
  states: [
    { id: "small", label: "Twelve of you" },
    { id: "large", label: "Two thousand" },
    { id: "none", label: "Nobody your size" },
  ],
  checklist: [
    "Says so when there is nobody your size",
    "Every logo is a button, and says what they really use it for",
    "Marks are drawn in one colour, so that nobody's is louder",
    "Logos make room for each other, at any width",
    "Asks how many you are, and doesn't look you up",
  ],
  keys: [
    ["← →", "A few more of you, or fewer"],
    ["Tab", "To each of them"],
  ],
  props: [
    ["customers", "LogoCustomer[]", "id, name, mark, people, since, and what they use it for"],
    ["defaultPeople", "number = 12", ""],
    ["reach", "number = 2.4", "Within so many times your size is about your size"],
    ["onPeopleChange", "(people) => void", "So that prices further down can follow"],
    ["locale", "string", ""],
  ],
  motion: [
    ["Logos", "light up as the hand comes by · 320 ms"],
    ["Reduced motion", "the same, as nothing moves"],
  ],
  rules: [
    "Ask before you put anybody's logo here, and show them the line you've written.",
    "Put the small ones in. They are who most people are looking for.",
  ],
  usage: {
    imports: `import { LogoRow } from "@/components/moonlit/logo-row";`,
    code: `<LogoRow
  defaultPeople={12}
  customers={[
    { id: "1", name: "Halden Bakery", people: 9, since: "March 2024", uses: "the night rota", mark: <HaldenMark /> },
    { id: "2", name: "Port of Aske", people: 2400, since: "2025", uses: "handing over between shifts", mark: <AskeMark /> },
  ]}
/>`,
  },
};

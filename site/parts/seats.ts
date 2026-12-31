import type { PartMeta } from "@/site/parts/types";

export const part: PartMeta = {
  id: "seats",
  name: "Seat picker",
  kind: "Component",
  purpose: "Chooses seats in a theatre or a cinema, and shows the view from each before you do.",
  behaviour:
    "Point at a seat and the stage is drawn as it looks from there, with the heads of the people already sitting in front. Say how many you are and it finds seats side by side, and tries not to leave a lonely one.",
  file: "registry/moonlit/seat-picker.tsx",
  deps: ["lucide-react"],
  states: [
    { id: "theatre", label: "A theatre" },
    { id: "chosen", label: "Seats chosen" },
    { id: "cinema", label: "A cinema" },
    { id: "yours", label: "Your own picture, in euros" },
  ],
  checklist: [
    "The view is worked out from your plan, so there are no photographs to take from every seat",
    "Counts the heads between you and the stage, and says how far away it is",
    "Finds seats together: never across an aisle, and rather not leaving one alone",
    "Best left looks for the middle, seven or eight metres back, with nobody in the way",
    "When so many aren’t left together it says how many are, and finds those",
    "Slide a finger over the plan to look round the house; lift it to choose",
    "One Tab stop: arrow keys walk from seat to seat, and the view walks with you",
    "Each seat says its row, number and price, or that it is taken",
    "Taken seats are told apart by shape and size as well as colour",
    "Nothing is drawn while the view is still",
    "Reduced motion: the view changes at once",
  ],
  keys: [
    ["← →", "Along the row"],
    ["↑ ↓", "The seat in front, or behind"],
    ["Home · End", "The ends of the row"],
    ["Enter · Space", "Choose from here, or let them go"],
  ],
  props: [
    ["plan", "{ id, seats, price, aisles }[]", "Required. The rows, from the front. aisles are seat numbers with a gap after them"],
    ["taken", "string[]", "Seats already gone: [“F7”, “F8”]"],
    ["value, defaultValue, onValueChange", "(seats, total) => void", "[“E6”, “E7”], and what they come to"],
    ["onChange", "({ id, row, seat, price }[], total) => void", "The same, with what a basket needs"],
    ["party, defaultParty, onPartyChange, maxParty", "number", "How many are coming. 2 to begin with, 8 at most"],
    ["scene", "“stage” · “screen”", "What they are looking at"],
    ["picture", "string", "A picture of your own: on the stage’s back wall, or filling the screen"],
    ["currency, locale", "string = “GBP”, “en-GB”", "How prices are written: £58, 58 €"],
    ["format", "(price) => string", "Or write them yourself"],
  ],
  motion: [
    ["Seat to seat", "the view walks there: most of the way in 200 ms, still in about 700"],
    ["Being looked at", "a seat grows to 1.14 in 90 ms, and goes back in 440"],
    ["Chosen", "fills in 160 ms"],
  ],
  rules: [
    "Hold the seats on your server as soon as they are chosen, and send new taken seats as others go.",
    "Give the price with fees in it. It is the number people decide by.",
    "For thousands of seats, let people choose a section first.",
  ],
  usage: {
    imports: `import { SeatPicker } from "@/components/moonlit/seat-picker";`,
    code: `<SeatPicker
  plan={[
    { id: "A", seats: 10, price: 42 },
    { id: "B", seats: 12, price: 58, aisles: [3, 9] },
  ]}
  taken={["A4", "A5"]}
  currency="GBP"
  picture="/shows/the-hare.jpg"
  onChange={(seats, total) => hold(seats, total)}
/>`,
  },
};

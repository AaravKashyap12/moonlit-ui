import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "gift-card",
  name: "Gift card",
  kind: "Component",
  purpose: "A card engraved like a banknote from its own number. Tilt it and the amount appears.",
  behaviour:
    "The lacework is worked out from the code, so no two cards are alike. The amount is hidden in a panel of fine lines, level ones around it and upright ones in it: straight on they are one grey, and as the card tilts the figures stand out.",
  file: "registry/moonlit/gift-card.tsx",
  deps: [],
  states: [
    { id: "one", label: "One" },
    { id: "pair", label: "Two more" },
  ],
  checklist: [
    "Tilts under a mouse, a finger, or the arrow keys, and lies flat again when let go",
    "Nothing is hidden from a screen reader: it is told the amount, the number and who it is for",
    "The same code always makes the same card, on any device",
    "It tilts once by itself when first seen, so people know that it does",
    "Drawn only while it moves, in the one WebGL context small pictures share",
    "Without WebGL the amount is printed. Reduced motion: it goes straight to the tilt",
  ],
  keys: [["↑ ↓ → ←", "Tilt it, for as long as the key is held"]],
  props: [
    ["amount", "string", "What it is worth, as it should be read: \"£50\""],
    ["code", "string", "The number on it. The pattern is made from this"],
    ["from", "string", "Who gives it"],
    ["to", "string", "Who it is for, or a few words"],
    ["kind", "string = \"Gift card\"", "What kind of thing it is: \"Ticket\", \"Voucher\""],
    ["inks", "[string, string, string]", "Three inks, left to right. They run into one another"],
    ["emblem", "string", "A picture for the medallion. Only its darkness is printed, in the card’s own ink"],
    ["hint", "boolean = true", "Tilts once when first seen"],
  ],
  motion: [
    ["Tilting", "a spring that follows within about 200 ms and settles without a shake"],
    ["The hint", "leans for 1400 ms, half a second after it is seen"],
    ["Reduced motion", "no spring"],
  ],
  rules: [
    "The pattern is decoration, not security: check the code on your server.",
    "Short amounts read best in the panel: up to six characters.",
    "Show the code somewhere it can be copied as well.",
  ],
  usage: {
    imports: `import { GiftCard } from "@/components/moonlit/gift-card";`,
    code: `<GiftCard
  amount="£50"
  code="4821 7730 0516"
  from="Northfield Studio"
  to="For Wren, with thanks"
/>`,
  },
};

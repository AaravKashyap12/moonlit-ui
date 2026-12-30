import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "checkout",
  name: "Checkout",
  kind: "Section",
  wide: true,
  purpose: "Somewhere to pay, which says what the button will do before it is pressed.",
  behaviour:
    "The weeks after paying are drawn above the button: the money leaving, and the name the bank will give it; the day it is posted; the day it is at the door, and the last day to send it back. Choose another way to have it sent, and the days move.",
  file: "registry/moonlit/checkout.tsx",
  deps: ["@base-ui/react", "@number-flow/react", "class-variance-authority", "lucide-react", "motion"],
  states: [
    { id: "filled", label: "Ready to pay" },
    { id: "empty", label: "To be filled in" },
    { id: "refused", label: "The bank says no" },
  ],
  checklist: [
    "Says what the bank will call it, which is why people think they have been robbed",
    "Counts working days, so a Friday order isn't promised for Sunday",
    "A wrong digit in a card number is caught before it is sent",
    "Goes to the first thing that is wrong, and says what in words",
    "Browsers can fill all of it in: every field says what it is for",
  ],
  keys: [
    ["Enter", "Pays, from any field"],
    ["← →", "Between ways to have it sent"],
  ],
  props: [
    ["items, onItemsChange", "CheckoutItem[]", "What is in the basket"],
    ["delivery", "CheckoutDelivery[]", "Each way of sending it: price, working days to post and to arrive, and what time"],
    ["statement", "string", "The name on their bank statement"],
    ["returns, returnsNote", "number = 28, string", "Days to send it back, and how"],
    ["cardFields, cardEnds", "ReactNode, string", "Your payment company's own fields in place of these"],
    ["onPay", "(order) => Promise", "Throw an Error, and what it says is shown"],
    ["now", "Date", "The day it is, from your server"],
    ["shop, defaultDetails, currency, locale", "", ""],
  ],
  motion: [
    ["The marks", "slide to their new days · 620 ms · cubic-bezier(.2,.8,.12,1)"],
    ["The total", "rolls to its new figure"],
    ["Reduced motion", "the marks are simply there"],
  ],
  rules: [
    "Use your payment company's card fields. The ones here are for drawing with, and card numbers should never reach your server.",
    "Look up what your bank statement name really is. It is often the company, not the shop.",
    "Count bank holidays on your server if you promise a day.",
  ],
  usage: {
    imports: `import { Checkout } from "@/components/moonlit/checkout";`,
    code: `<Checkout
  shop="Small Hours"
  statement="SMALLHOURS BRISTOL"
  items={[{ id: "1", name: "Bedside notebook", price: 14, quantity: 1 }]}
  delivery={[
    { id: "post", label: "By post", price: 0, posted: 1, arrives: 2 },
    { id: "tomorrow", label: "Tomorrow", price: 5.95, posted: 0, arrives: 1 },
  ]}
  cardFields={<YourCardFields />}
  onPay={(order) => fetch("/api/pay", { method: "POST", body: JSON.stringify(order) })}
/>`,
  },
};

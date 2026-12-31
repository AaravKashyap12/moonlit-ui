import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "breadcrumb",
  name: "Breadcrumb",
  kind: "Component",
  purpose: "Shows where a page sits and the way back up.",
  behaviour:
    "It goes sideways as well as up. Press the slash before a crumb and the list it came from unfolds round it, the crumb staying exactly where it was printed. Choose another and the list folds back onto that one.",
  file: "registry/moonlit/breadcrumb.tsx",
  deps: ["@base-ui/react", "lucide-react"],
  states: [
    { id: "record", label: "Up and sideways" },
    { id: "deep", label: "Deep path" },
  ],
  checklist: [
    "A nav landmark named “Breadcrumb” around an ordered list",
    "The current page is plain text in ink with aria-current=\"page\"",
    "Separators are decorative and hidden from assistive tech",
    "Long labels truncate; the full label shows as a title only when cut",
    "The “…” is a real button and menu: Enter, Space or ↓ open it, Escape returns focus",
    "Folded levels keep their path order",
    "A slash with neighbours is a button named “Others beside …”; the crumb’s own line has the keyboard when it opens, so ↑ and ↓ go to what is next to it",
    "A crumb without siblings keeps a plain slash: nothing looks pressable that isn’t",
  ],
  keys: [
    ["Tab", "Move between links and the “…”"],
    ["Enter / Space / ↓", "On a slash or the “…”: open its list"],
    ["↑ ↓ · Enter", "Pick a level"],
    ["Esc", "Close and return to the “…”"],
  ],
  props: [
    ["items", "{ label, href? }[] on BreadcrumbTrail", "The whole path; the last is the current page"],
    ["siblings", "{ label, href }[] on an item", "The list that crumb is one of, itself included. The slash before it then opens that list"],
    ["BreadcrumbNeighbours", "crumb, linkRender?", "The slash and its list, for a trail of your own"],
    ["max", "number on BreadcrumbTrail", "Crumbs shown, “…” included. Default 4"],
    ["linkRender", "(crumb) => ReactElement", "Your router’s link, e.g. Next Link"],
    ["render", "ReactElement on BreadcrumbLink", "When composing the parts by hand"],
    ["BreadcrumbList · Item · Link · Page · Separator · Menu", "", "The parts, for custom trails"],
  ],
  motion: [
    ["Link hover", "ink and a hairline underline fade in · 280 ms, out 440 ms · cubic-bezier(.2,.8,.12,1); nothing moves"],
    ["Slash", "one stroke with a hinge: it bends into an arrow · 360 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Neighbours", "unfold above and below the crumb’s own line · 400 ms; fold back onto the one chosen as it comes to the crumb’s place · 300 ms"],
    ["“…” menu", "our dropdown: scale .97 → 1 from the “…” (--transform-origin) · 340 ms · cubic-bezier(.2,.8,.12,1); closes in 220 ms"],
    ["Reduced motion", "colour only, 100 ms"],
  ],
  rules: [
    "Give siblings where people work through a set: invoices, clients, chapters. Leave them off levels nobody moves between.",
    "Keep the siblings in the order they have everywhere else, so next and previous mean what people expect.",
    "Put the breadcrumb above the page title, and keep labels to a word or two.",
    "The last crumb is the page you are on: never a link.",
    "Fold from the middle; always keep the first crumb and the current page in view.",
  ],
  usage: {
    imports: `import { BreadcrumbTrail } from "@/components/moonlit/breadcrumb";`,
    code: `<BreadcrumbTrail
  max={4}
  items={[
    { label: "Workspace", href: "/" },
    { label: "Clients", href: "/clients" },
    { label: "Northfield Studio", href: "/clients/northfield" },
    {
      label: "INV-2041",
      // the slash before it opens these, unfolded round it
      siblings: [
        { label: "INV-2042", href: "/invoices/2042" },
        { label: "INV-2041", href: "/invoices/2041" },
        { label: "INV-2040", href: "/invoices/2040" },
      ],
    },
  ]}
/>`,
  },
};

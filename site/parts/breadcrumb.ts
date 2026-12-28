import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "breadcrumb",
  name: "Breadcrumb",
  kind: "Component",
  purpose: "Shows where a page sits and the way back up.",
  behaviour:
    "A quiet line of short labels with the current page in ink; a deep path folds its middle into a “…” whose menu lists the hidden levels stepped in on hairline elbows.",
  file: "registry/moonlit/breadcrumb.tsx",
  deps: ["@base-ui/react", "lucide-react"],
  states: [
    { id: "deep", label: "Deep path" },
    { id: "short", label: "Short path" },
  ],
  checklist: [
    "A nav landmark named “Breadcrumb” around an ordered list",
    "The current page is plain text in ink with aria-current=\"page\"",
    "Separators are decorative and hidden from assistive tech",
    "Long labels truncate; the full label shows as a title only when cut",
    "The “…” is a real button and menu: Enter, Space or ↓ open it, Escape returns focus",
    "Folded levels keep their path order",
  ],
  keys: [
    ["Tab", "Move between links and the “…”"],
    ["Enter / Space / ↓", "Open the hidden levels"],
    ["↑ ↓ · Enter", "Pick a level"],
    ["Esc", "Close and return to the “…”"],
  ],
  props: [
    ["items", "{ label, href? }[] on BreadcrumbTrail", "The whole path; the last is the current page"],
    ["max", "number on BreadcrumbTrail", "Crumbs shown, “…” included. Default 4"],
    ["linkRender", "(crumb) => ReactElement", "Your router's link, e.g. Next Link"],
    ["render", "ReactElement on BreadcrumbLink", "When composing the parts by hand"],
    ["BreadcrumbList · Item · Link · Page · Separator · Menu", "", "The parts, for custom trails"],
  ],
  motion: [
    ["Link hover", "ink and a hairline underline fade in · 280 ms, out 440 ms · cubic-bezier(.2,.8,.12,1); nothing moves"],
    ["“…” menu", "our dropdown: scale .97 → 1 from the “…” (--transform-origin) · 340 ms · cubic-bezier(.2,.8,.12,1); closes in 220 ms"],
    ["Reduced motion", "colour only, 100 ms"],
  ],
  rules: [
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
    { label: "Invoices", href: "/clients/northfield/invoices" },
    { label: "INV-2041" },
  ]}
/>`,
  },
};

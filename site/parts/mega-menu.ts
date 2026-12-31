import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "mega-menu",
  name: "Mega menu",
  kind: "Component",
  purpose: "The bar at the top of a site, with room under each heading for all of its pages.",
  behaviour:
    "Beside the links is a small window with the page itself in it. Move down the links and the window moves down with you, so you see where you are going before you go.",
  file: "registry/moonlit/mega-menu.tsx",
  deps: ["@base-ui/react", "lucide-react"],
  wide: true,
  states: [
    { id: "product", label: "Two groups" },
    { id: "help", label: "One list" },
    { id: "shut", label: "Shut" },
  ],
  checklist: [
    "The small page is your own page, or a picture of it, laid out at full width and made small",
    "One panel serves every heading, and slides and changes size between them",
    "The pointer can cut across to the panel without it shutting on the way",
    "In a narrow window it folds into one button, and every link keeps its small page",
    "By keyboard: Enter or ↓ opens, arrows go from link to link, Escape shuts and gives the focus back",
    "The small page is only for the eye: nothing in it can be reached or read aloud",
    "Right to left, and long names, are fine",
    "Reduced motion: the pages change without moving",
  ],
  keys: [
    ["Enter · Space · ↓", "Open the heading"],
    ["← →", "From heading to heading"],
    ["Tab · ↓ ↑", "Along the links"],
    ["Esc", "Shut it"],
  ],
  props: [
    ["MegaMenu", "label, start, end, defaultOpen", "The bar. start and end stay in sight at every width"],
    ["", "pageWidth = 860, menuLabel = \"Menu\"", "How wide the small pages are laid out; what the button says when it is narrow"],
    ["", "boundary", "The element the panel stays inside, if that is smaller than the window"],
    ["MegaMenuItem", "label, children", "A heading and what is under it"],
    ["MegaMenuGroup", "label, children", "Links that belong together"],
    ["MegaMenuLink", "href, title, description", "A link in a panel. With children and no title, a link on the bar"],
    ["", "preview, address, active", "The page to show, what stands under it, and whether you are on it"],
  ],
  motion: [
    ["Open", "340 ms · cubic-bezier(.2,.8,.12,1) from the heading; 220 ms away"],
    ["Between headings", "one panel, 400 ms"],
    ["Between pages", "520 ms, turning back from wherever it is"],
    ["Marked link", "changes at once"],
    ["Reduced motion", "none of it"],
  ],
  rules: [
    "Three to six links under a heading. If there are forty, they need a page of their own.",
    "Show pages that look different from one another; leave the preview out where they don’t.",
    "Say what is there in the description, not how good it is.",
    "Put the one thing you want people to do in `end`, not in a panel.",
  ],
  usage: {
    imports: `import { MegaMenu, MegaMenuGroup, MegaMenuItem, MegaMenuLink } from "@/components/moonlit/mega-menu";`,
    code: `<MegaMenu label="Main" start={<Logo />} end={<a href="/start">Start writing</a>}>
  <MegaMenuItem label="Product">
    <MegaMenuGroup label="Write">
      <MegaMenuLink
        href="/notes"
        title="Notes"
        description="One page for each thing"
        address="example.com/notes"
        preview={<img src="/pages/notes.webp" alt="" />}
      />
    </MegaMenuGroup>
  </MegaMenuItem>
  <MegaMenuLink href="/prices">Prices</MegaMenuLink>
</MegaMenu>`,
  },
};

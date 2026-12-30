import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "sidebar",
  name: "Sidebar",
  kind: "Component",
  purpose: "The way about an app: pages, groups and people, from full width down to a strip of icons.",
  behaviour:
    "Drag its edge. The words fade where the edge meets them, counts shrink to dots on their icons and titles turn into lines, and the icons keep their column. It is right at every width, not only at two.",
  file: "registry/moonlit/sidebar.tsx",
  deps: ["@base-ui/react", "lucide-react"],
  wide: true,
  states: [
    { id: "open", label: "Open" },
    { id: "icons", label: "Icons" },
  ],
  checklist: [
    "One width decides everything, so a slow drag, a flick, the button and ⌘B all go through the same states",
    "Icons keep the same column at every width; no word is ever cut through a letter",
    "Let go and it carries on at your speed to icons or to a readable width; take hold again at any moment",
    "Shut to icons, one flag slides beside them with the name, the count and whatever is nested inside",
    "The edge is a real separator: arrow keys, Home, End and Enter work it",
    "In a narrow window it comes in over the page, keeps the focus, and shuts when a page is chosen",
    "The row you are on, and hover, change at once: people use them all day",
    "Right to left, long names, no icons and no groups are all fine",
  ],
  keys: [
    ["⌘B · Ctrl B", "Open or shut"],
    ["Tab", "Along the rows, then to the edge"],
    ["← →", "On the edge: narrower, wider"],
    ["Home · End · Enter", "On the edge: icons, widest, open or shut"],
    ["Esc", "Shut the flag, or the panel on a phone"],
  ],
  props: [
    ["SidebarLayout", "open, defaultOpen, onOpenChange, shortcut", "Holds the sidebar and the page. Give it a height"],
    ["Sidebar", "label, defaultWidth = 244, maxWidth = 340, onWidthChange", "The bar itself. Keep the width with onWidthChange if it should be remembered"],
    ["SidebarHeader, SidebarBody, SidebarFooter", "", "Fixed at the top, scrolling, fixed at the bottom"],
    ["SidebarGroup", "label?", "Rows that belong together"],
    ["SidebarItem", "label, icon, href | onClick, active, count", "A row. A link if it has an href"],
    ["", "note, end, field", "A second line, something small at the end, or the look of a search field"],
    ["", "children, defaultExpanded", "Rows inside this one"],
    ["SidebarPage", "render?", "The page beside it. A main; render={<div />} for an app inside another page"],
    ["SidebarToggle", "", "The button for the page’s header"],
  ],
  motion: [
    ["Under the hand", "the edge follows the pointer exactly; past either end it gives a little"],
    ["Let go, button, ⌘B", "a spring with no overshoot, about 420 ms, from the speed it already has"],
    ["Rows inside", "340 ms · cubic-bezier(.2,.8,.12,1)"],
    ["Flag", "slides between rows in 280 ms; the words change at once"],
    ["Over the page", "520 ms in, 320 ms out"],
    ["Reduced motion", "every change is immediate"],
  ],
  rules: [
    "Give every top-level row an icon: when it is shut, the icon is the row.",
    "Keep names to one to three words.",
    "Use count for things that wait for the reader, not for totals.",
    "One level of nesting. Deeper than that is a Tree.",
  ],
  usage: {
    imports: `import { Inbox, LayoutGrid } from "lucide-react";
import {
  Sidebar, SidebarBody, SidebarGroup, SidebarItem, SidebarLayout, SidebarPage, SidebarToggle,
} from "@/components/moonlit/sidebar";`,
    code: `<SidebarLayout className="h-dvh">
  <Sidebar label="Main">
    <SidebarBody>
      <SidebarGroup>
        <SidebarItem label="Inbox" icon={<Inbox />} href="/inbox" count={3} />
        <SidebarItem label="Releases" icon={<LayoutGrid />} active>
          <SidebarItem label="4.2" href="/releases/4.2" />
          <SidebarItem label="4.1" href="/releases/4.1" />
        </SidebarItem>
      </SidebarGroup>
    </SidebarBody>
  </Sidebar>
  <SidebarPage>
    <header><SidebarToggle /> Releases</header>
  </SidebarPage>
</SidebarLayout>`,
  },
};

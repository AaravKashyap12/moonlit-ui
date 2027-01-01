import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "folio",
  name: "Folio",
  kind: "Component",
  purpose: "A small stitched pamphlet, read by turning its pages: a catalogue, a handover, release notes, an invitation.",
  behaviour:
    "The spine holds still and the paper bends round it. The leaf follows the finger, leans if you lift it by a corner, keeps the speed you throw it with, and its outer edge is the last thing to lie down.",
  file: "registry/moonlit/folio.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react"],
  wide: true,
  states: [
    { id: "catalogue", label: "Catalogue" },
    { id: "handover", label: "Handover notes" },
    { id: "invitation", label: "Invitation" },
  ],
  checklist: [
    "Pages are your own React content: links, checkboxes and buttons work, and text can be selected, as soon as a page is in view",
    "Drag any outer edge or corner, flick it, press it, or use the buttons and arrow keys; a finger can swipe anywhere on the page",
    "The point you take hold of stays under the pointer; pulled further than paper can go, it holds back",
    "A leaf can be caught or sent back at any moment, and up to four can be in the air at once",
    "`cut` puts a round window through a leaf, and light falls through it as the leaf turns",
    "Two pages side by side when each has room to be read (250 px), otherwise one page that slides across to its neighbour",
    "Shut, open and finished, it lies in the middle of its space",
    "Only the pages in view are focusable or read out; a new page is announced with its number and title",
    "Vertical scrolling still starts on the paper; only sideways drags turn a page",
    "Paper and ink have a tooth, drawn once and shared by every pamphlet on the page",
    "Nothing runs at rest: the bent copies and the light over them exist only while a leaf is moving",
    "Reduced motion and forced colours: pages change with a 120 ms fade",
  ],
  keys: [
    ["← / →", "Back / on, from the buttons or anything on the page that doesn’t use arrows itself"],
    ["Home / End", "Cover / back cover"],
    ["Tab", "Links and controls on the pages in view, then Previous and Next"],
  ],
  props: [
    ["label", "string", "Required. What the pamphlet is: \"Winter catalogue\""],
    ["children", "FolioPage[]", "Cover first, back cover last. An odd count gets a blank before the back cover"],
    ["page · defaultPage", "number = 1", "The page in view, from 1; on a spread, the left one. Setting it turns the leaves to get there"],
    ["onPageChange", "(page: number) => void", "Called as soon as a turn is decided, not when the leaf lands. A trip across several leaves reports only where it ends"],
    ["ratio", "number = 0.72", "Width ÷ height of a page"],
    ["maxPageWidth", "number = 380", "In px"],
    ["controls", "boolean = true", "Previous, position and Next underneath"],
    ["FolioPage title", "string", "Short name, read out with the page number"],
    ["FolioPage stock", "\"text\" | \"cover\"", "Cover stock bends less and turns a little slower. Set it on right-hand pages"],
    ["FolioPage cut", "{ x, y, r }", "A round window through the leaf, as shares of the page (r of its width). Set it on right-hand pages"],
  ],
  motion: [
    ["Held", "the bend and the lean are solved every frame so the held point sits under the pointer, 1:1; the paper takes about 100 ms to come up to a new grip"],
    ["Turn", "spring, stiffness 23 (cover 20), critically damped, starting at the speed it was thrown; a press or key gives it 4.8 rad/s. Past upright in about 0.5 s, all but down by 1, and the edge is still by 1.65; the new page can be used from the first frame"],
    ["Curl", "the edge leads by up to 90° as it leaves the table, spring 110, critically damped"],
    ["Air", "the edge trails by up to 69°, most as it comes down, spring 105 at 0.62 damping, so it settles once after the rest"],
    ["Commit", "0.28 px/ms towards a side, or past the spine when projected 220 ms ahead"],
    ["Edge hover", "the nearest corner lifts a little: spring 90, critically damped"],
    ["Nothing to turn", "the pamphlet gives up to 16 px and comes back: spring 520"],
    ["One page in view", "slides to its neighbour 1:1 under a finger, then spring 30, critically damped"],
    ["Light", "one lamp, high on the left: shade across the bend, a shadow with a true penumbra, print showing through at up to 17% when lit from behind"],
    ["Several pages at once", "110 ms apart; holding an arrow turns one every 130 ms"],
    ["Reduced motion", "120 ms fade, no leaves in the air"],
  ],
  rules: [
    "Lay pages out in cqw (1cqw is 1% of the page’s width), so they look the same at every size. Keep body text at 3.6cqw or more.",
    "Give every page a title; it is how a screen reader user knows where they are.",
    "Keep links and controls 32 px in from the outer edge: that strip is for turning.",
    "Pages don’t scroll. If the text doesn’t fit, it wants another page.",
    "Use four, six or eight pages. For more than about twenty, use a page of its own with headings.",
  ],
  usage: {
    imports: `import { Folio, FolioPage } from "@/components/moonlit/folio";`,
    code: `<Folio label="Winter catalogue">
  <FolioPage title="Cover" stock="cover" cut={{ x: 0.37, y: 0.325, r: 0.165 }}>
    <h2 className="absolute bottom-[8cqw] left-[8cqw] font-(family-name:--moon-font-editorial) text-[23cqw] leading-none italic">Winter</h2>
  </FolioPage>
  <FolioPage title="The light is on">
    <p className="p-[9cqw] text-[3.9cqw] leading-[5.7cqw]">Seven things for the dark end of the year.</p>
  </FolioPage>
  <FolioPage title="Paper lantern">
    <img src="/lantern.png" alt="A round paper lantern in a dark room." className="size-full object-cover" />
  </FolioPage>
  <FolioPage title="Back cover">
    <p className="absolute bottom-[9cqw] left-[9cqw] text-[3.6cqw]">Ferrow & Co., 4 Mill Lane</p>
  </FolioPage>
</Folio>`,
  },
};

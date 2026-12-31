import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "folder",
  name: "Folder",
  kind: "Component",
  purpose: "Holds a project’s papers: go through them, take one out to read, or drop another in.",
  behaviour:
    "The cover leans open as you come near and the papers rise behind it, one after another. Open, point at a heading and the papers in front of it tip forward. A paper dropped in falls behind the cover, which shuts on it before the tab counts it.",
  file: "registry/moonlit/folder.tsx",
  deps: ["motion"],
  states: [
    { id: "job", label: "One job" },
    { id: "shelf", label: "A shelf" },
    { id: "files", label: "Taking files" },
  ],
  checklist: [
    "Shut, the heads of the first papers show over the lip, and a fuller folder stands a little further open",
    "Drag the cover, a paper or a loose paper: it stays under the finger, resists at its limits and keeps the speed you let go with",
    "Everything can be caught or reversed half way; papers never pass through each other or the cover",
    "On a phone a swipe up or down scrolls the page, a swipe across goes through the papers, and a short hold picks one up",
    "Every drag has a press: a loose paper files itself, a paper comes out on click or Enter",
    "Taken out, a paper is real, selectable text with a visible Put back; Escape returns it and focus goes back to its heading",
    "Files are checked against accept, and a refusal says why under the folder",
    "The tab’s number changes when the cover is down; screen readers hear it at once, with the name",
    "Long folders draw only the papers near where you are",
    "Nothing runs at rest or off screen",
    "Reduced motion: no lean, no fall, no travel. The end state appears with a 120 ms fade",
  ],
  keys: [
    ["Enter / Space", "Open or shut the folder; take out the paper you are at; file a loose paper"],
    ["↓ → / ↑ ←", "Next or previous paper. From the cover, ↓ opens it"],
    ["Home / End", "First or last paper"],
    ["Escape", "Put the paper back, then shut the folder"],
    ["← → on a loose paper", "Pick which folder it goes to"],
  ],
  props: [
    ["name", "string", "Required. Printed on the cover"],
    ["papers · defaultPapers · onPapersChange", "FolderPaper[]", "{ id, name, detail?, face? }, front to back. New ids fall in from above"],
    ["note · tab", "ReactNode · string", "Small print on the cover; the words on the tab, beside the count"],
    ["open · defaultOpen · onOpenChange", "boolean", ""],
    ["onChoose", "(paper, event) => void", "event.preventDefault() leaves the paper in the folder, to open it your own way"],
    ["accept · acceptLabel", "string[] · string", "Take files from the desktop: ['application/pdf', 'image/*'], \"a PDF or an image\""],
    ["toPaper", "(file: File) => FolderPaper", "Default: its name and size on ruled paper"],
    ["size", "lg · sm", "sm for a shelf; it names the paper you are at underneath"],
    ["stock · tabAt", "stone · chalk · ink; left · middle · right", "The board, and where the tab is cut"],
    ["caption · chooseLabel", "ReactNode · string", "The line underneath (null for none); the words on the paper you are at"],
    ["LoosePaper", "{ paper, onFiled, to?, className? }", "A paper on the page that any Folder will take. Remove it in onFiled"],
  ],
  motion: [
    ["Cover", "one spring, k92 c15.6. 21° at the lip as you come near (from 96 px away; 44 px when small), 56° open, 60° to take a paper; about 90% there in 300 ms, still by 1 s"],
    ["Papers rising", "spring k140 c19.4 for the front one, 17% softer for each behind it, so the last to rise is the last to rest"],
    ["Going through", "each paper tips on k205 c21.5; its free edge trails by up to 15° and catches up (k420 c15)"],
    ["Dropping in", "falls at 3,300 units/s² (a unit is 1/400 of the width); the cover gives, the other papers jolt, then it shuts"],
    ["Shutting", "the cover lands with one 20% bounce and the headings stir; then the number on the tab turns over in 400 to 760 ms"],
    ["In the hand", "1:1 under the finger, turning up to 9° with its speed, and growing to the size of the folder’s papers from 170 px away"],
    ["Reduced motion", "each change is immediate, with a 120 ms fade"],
  ],
  rules: [
    "Name papers the way people ask for them: “INV-2041”, “Page plan”. The name is all that shows of most of them.",
    "Size a paper’s face in em. The sheet sets the font size, so one drawing works in the folder, in the hand and on a shelf.",
    "Put the paper people want most at the front; it is the one that shows when the folder is shut.",
    "On a shelf, stagger tabAt so every tab can be read.",
    "Use a Tree for nested folders and a Table for more than about thirty papers.",
  ],
  usage: {
    imports: `import { Folder, LoosePaper, type FolderPaper } from "@/components/moonlit/folder";`,
    code: `const papers: FolderPaper[] = [
  { id: "plan", name: "Page plan", detail: "48 pages", face: <PagePlan /> },
  { id: "brief", name: "Brief", detail: "3 Nov 2026", face: <Brief /> },
];

<Folder name="Winter catalogue" note="Ferrow Ltd." tab="Job 1187" defaultPapers={papers} />

<LoosePaper
  paper={{ id: "inv-2041", name: "INV-2041", detail: "£4,800.00" }}
  onFiled={(paper) => removeFromDesk(paper.id)}
/>`,
  },
};

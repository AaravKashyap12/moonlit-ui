import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "workspace-switcher",
  name: "Workspace switcher",
  kind: "Component",
  purpose: "Goes from one team, project or account to another, and says what is waiting in each.",
  behaviour:
    "Move down the list and the app behind shows you each workspace. Leave and you are back where you were; press one and you stay. You can look in without going.",
  file: "registry/moonlit/workspace-switcher.tsx",
  deps: ["@base-ui/react", "lucide-react"],
  wide: true,
  states: [
    { id: "open", label: "Open" },
    { id: "shut", label: "Shut" },
  ],
  checklist: [
    "Each row says what is waiting there, in words, with the number beside it",
    "Looking in changes nothing: Escape, or leaving the list, puts back the page you were on",
    "While you only look, the app wears a blue edge, says so, and can’t be pressed",
    "Under a finger: hold a row and the menu steps aside so you can look; lift to come back, tap to stay",
    "The button has a dot when something is waiting somewhere else",
    "Arrow keys look in as they go; type a letter to jump to a name",
    "Which workspace you are looking into is said aloud",
  ],
  keys: [
    ["Enter · Space · ↓", "Open"],
    ["↑ ↓", "Look into the next one"],
    ["Enter", "Stay there"],
    ["Esc", "Back to where you were"],
  ],
  props: [
    ["workspaces", "{ id, name, mark, colour, waiting, count }[]", "waiting is a few words; count is how many"],
    ["value, onValueChange", "string", "The one you are in"],
    ["onPeek", "(id | null) => void", "The one being looked into. Show it instead, until it is null"],
    ["onAdd, addLabel", "() => void", "A last row that starts a new one"],
    ["quiet", "string = \"Nothing waiting\"", "Said of one with nothing waiting"],
    ["WorkspaceView", "peeking, says", "Goes round the app; peeking is the name being looked into, or null"],
  ],
  motion: [
    ["Look in", "at once by keyboard; under a pointer after it has rested 70 ms, so a quick pass doesn’t flicker"],
    ["Menu", "340 ms open, 220 ms shut · cubic-bezier(.2,.8,.12,1)"],
    ["Blue edge", "280 ms"],
    ["Reduced motion", "no movement"],
  ],
  rules: [
    "Say what is waiting as a person would: “Priya needs a yes on the paper”.",
    "Have a light version of each workspace ready to show, even if it is only its first page.",
    "Keep the reader’s page and scroll in the one they came from.",
    "Leave the count out when nothing is waiting; a nought is noise.",
  ],
  usage: {
    imports: `import { WorkspaceSwitcher, WorkspaceView } from "@/components/moonlit/workspace-switcher";`,
    code: `const [here, setHere] = useState("field");
const [look, setLook] = useState<string | null>(null);

<WorkspaceSwitcher
  workspaces={workspaces}
  value={here}
  onValueChange={setHere}
  onPeek={setLook}
/>
<WorkspaceView peeking={look && nameOf(look)}>
  <App workspace={look ?? here} />
</WorkspaceView>`,
  },
};

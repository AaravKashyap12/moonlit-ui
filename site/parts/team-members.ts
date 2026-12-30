import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "team-members",
  name: "Team members",
  kind: "Section",
  wide: true,
  purpose: "Who is in a workspace, and what each of them can open.",
  behaviour:
    "Your product is drawn as a floor plan. Choose a person and the doors they can open swing open, the ones they may only look through stand ajar, and the rest stay shut. Look down the list of roles and the doors move before you choose. Choose a room and the list shows who has the key.",
  file: "registry/moonlit/team-members.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react"],
  states: [
    { id: "team", label: "A team" },
    { id: "one", label: "Only you" },
  ],
  checklist: [
    "The plan is drawn from a list of rooms; there is nothing to lay out",
    "Every room says Open, Can look in or Shut in words as well as by its door",
    "What a new person would be able to open is shown while you write their address",
    "Nobody can take away their own keys by mistake",
    "Removing somebody asks first, in the row where you pressed",
  ],
  keys: [
    ["Tab · Enter", "Choose a person or a room"],
    ["↑ ↓", "In a list of roles: see what each would open"],
  ],
  props: [
    ["members", "TeamMember[]", "id, name, email, role, tint, and asked for somebody who hasn't joined yet"],
    ["rooms", "{ id, name, note? }[]", "The parts of your product. Three to eight make a good plan"],
    ["roles", "{ id, name, note?, opens, looks? }[]", "opens is a list of rooms or \"all\"; looks is a list of rooms they can see but not change"],
    ["you", "string", "Whose screen this is"],
    ["onRoleChange, onRemove", "(member, …) => void", ""],
    ["onInvite", "(email, role) => unknown", "Reject with an Error and its message is shown"],
  ],
  motion: [
    ["A door", "turns on its hinge and draws its arc as it goes · 760 ms · cubic-bezier(.2,.8,.12,1), from wherever it is"],
    ["Rooms", "their ground changes · 520 ms"],
    ["Reduced motion", "doors are open or shut at once"],
  ],
  rules: [
    "Name rooms after the parts people already know from your menu.",
    "Three to five roles. If you need more, the rooms are probably wrong.",
    "This only shows what a role can do. Check it on the server too.",
  ],
  usage: {
    imports: `import { TeamMembers } from "@/components/moonlit/team-members";`,
    code: `<TeamMembers
  name="Small Hours"
  you={me.id}
  members={members}
  rooms={[{ id: "orders", name: "Orders" }, { id: "stock", name: "Stock" }, { id: "takings", name: "Takings" }]}
  roles={[
    { id: "owner", name: "Owner", opens: "all" },
    { id: "packer", name: "Packer", opens: ["orders"], looks: ["stock"] },
  ]}
  onRoleChange={(member, role) => save(member.id, role)}
/>`,
  },
};

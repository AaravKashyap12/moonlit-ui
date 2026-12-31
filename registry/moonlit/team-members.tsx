"use client";

import { MoreHorizontal, Search, UserMinus } from "lucide-react";
import { useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Avatar } from "./avatar";
import { Badge } from "./badge";
import { Button } from "./button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "./dropdown-menu";
import { Field, FieldError, FieldLabel } from "./field";
import { Input, InputAddon, InputGroup } from "./input";
import { Select, SelectContent, SelectItem, SelectTrigger } from "./select";
import "./moonlit.css";
import "./block.css";
import "./team-members.css";

/*
 * Team members, and what each of them can open.
 *
 * “Editor”, “Manager” and “Member” mean something different in every product, and a grid of ticks is read by nobody.
 * So the product is drawn as a floor plan. Choose a person and the doors they can open swing open, the ones they may
 * only look through stand ajar, and the rest stay shut. Look down the list of roles and the doors move before you
 * have chosen anything. Choose a room and the list says who has the key.
 */

export type TeamRoom = { id: string; name: string; /** What is kept there. */ note?: string };
export type TeamRole = {
  id: string;
  name: string;
  /** One line under its name in the list. */
  note?: string;
  /** Rooms this role can open and change things in: ids, or “all”. */
  opens: string[] | "all";
  /** Rooms it can only look into. */
  looks?: string[];
};
export type TeamMember = { id: string; name: string; email: string; role: string; tint?: string; /** Asked, and not here yet. */ asked?: boolean };

export type TeamMembersProps = Omit<React.ComponentProps<"section">, "children"> & {
  /** The name of the workspace. */
  name?: string;
  members?: TeamMember[];
  roles?: TeamRole[];
  /** The parts of your product. Three to eight make a good plan. */
  rooms?: TeamRoom[];
  /** Whose screen this is: they can't be removed or lose their own keys here. */
  you?: string;
  onRoleChange?: (member: TeamMember, role: string) => void;
  /** Asks somebody in. Return a promise; reject it with an Error and its message is shown. */
  onInvite?: (email: string, role: string) => unknown;
  onRemove?: (member: TeamMember) => void;
};

type Way = "open" | "look" | "shut";
const SAYS: Record<Way, string> = { open: "Open", look: "Can look in", shut: "Shut" };
const VALID = /^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/;
const wayIn = (role: TeamRole | undefined, room: string): Way => (!role ? "shut" : role.opens === "all" || role.opens.includes(room) ? "open" : role.looks?.includes(room) ? "look" : "shut");
const nameFrom = (email: string) =>
  email
    .split("@")[0]
    .split(/[._-]+/)
    .filter(Boolean)
    .map((p) => p[0].toUpperCase() + p.slice(1))
    .join(" ") || email;

/** The people in a workspace beside a plan of it, with every door as they would find it. */
export function TeamMembers({ name = "Small Hours", members: given = PEOPLE, roles = ROLES, rooms = ROOMS, you = given[0]?.id, onRoleChange, onInvite, onRemove, className, ...props }: TeamMembersProps) {
  const uid = useId();
  const [members, setMembers] = useState(given);
  const [who, setWho] = useState<string | null>(given.find((m) => m.id !== you)?.id ?? given[0]?.id ?? null);
  const [room, setRoom] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  /** A role being looked at in an open list, before it is chosen, and whose it would be. */
  const [seen, setSeen] = useState<{ who: string; role: string } | null>(null);
  const [email, setEmail] = useState("");
  const [asRole, setAsRole] = useState(roles[Math.min(2, roles.length - 1)]?.id ?? "");
  const [wrong, setWrong] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const count = useRef(0);

  const roleOf = (id: string) => roles.find((r) => r.id === id);
  const inviting = email.trim() !== "" || seen?.who === "new";
  const person = members.find((m) => m.id === who) ?? null;
  const shownRole = seen ? roleOf(seen.role) : inviting ? roleOf(asRole) : person ? roleOf(person.role) : undefined;
  const guest = inviting ? { name: VALID.test(email.trim()) ? nameFrom(email.trim()) : "Somebody new", tint: undefined } : person;
  const words = query.trim().toLowerCase();
  const list = members.filter((m) => !words || `${m.name} ${m.email} ${roleOf(m.role)?.name}`.toLowerCase().includes(words));
  const theRoom = rooms.find((r) => r.id === room);
  const holders = (id: string) => members.filter((m) => wayIn(roleOf(m.role), id) !== "shut");
  const openTo = rooms.filter((r) => wayIn(shownRole, r.id) === "open").length;

  const choose = (id: string) => {
    setWho(id);
    setRoom(null);
  };
  const invite = async () => {
    const to = email.trim();
    if (!VALID.test(to)) return setWrong("Write it in full, like name@company.com.");
    if (members.some((m) => m.email.toLowerCase() === to.toLowerCase())) return setWrong("They are here already.");
    setBusy(true);
    try {
      await onInvite?.(to, asRole);
      const fresh: TeamMember = { id: `${uid}${++count.current}`, name: nameFrom(to), email: to, role: asRole, asked: true };
      setMembers((all) => [...all, fresh]);
      setEmail("");
      choose(fresh.id);
    } catch (e) {
      setWrong(e instanceof Error && e.message ? e.message : "That didn’t go through. Try again.");
    }
    setBusy(false);
  };

  const half = Math.ceil(rooms.length / 2);
  const side = (which: "top" | "foot", some: TeamRoom[]) => (
    <div className="moon-plan-row" data-side={which}>
      {some.map((r) => {
        const way: Way = theRoom ? (r.id === room ? "open" : "shut") : wayIn(shownRole, r.id);
        const keys = holders(r.id);
        return (
          <button key={r.id} type="button" className="moon-plan-room min-h-[126px] @[560px]:min-h-[148px]" data-way={way} aria-pressed={r.id === room} onClick={() => setRoom(room === r.id ? null : r.id)}>
            <span aria-hidden className="moon-plan-window" />
            <span className={cn("max-w-full truncate rounded-[4px] text-[13px]/[18px] font-[570] @max-[340px]:text-[12px]", way === "shut" && "bg-card px-1 -mx-1")}>{r.name}</span>
            <span className={cn("max-w-full truncate rounded-[4px] text-[12px]/[17px] @max-[380px]:text-[11px]/[14px] @max-[380px]:whitespace-normal", way === "open" ? "text-(--moon-brand-text)" : "text-muted-foreground", way === "shut" && "bg-card px-1 -mx-1")}>
              {theRoom ? `${keys.length} ${keys.length === 1 ? "key" : "keys"}` : SAYS[way]}
            </span>
            <span className={cn("hidden max-w-[calc(100%-40px)] text-[12px]/[16px] text-pretty text-muted-foreground @[560px]:block", which === "top" ? "mt-1" : "order-first mb-1", way === "shut" && "invisible")}>{r.note}</span>
            <svg viewBox="0 0 34 34" className="moon-plan-door" aria-hidden>
              <path className="moon-plan-gap" d="M0 35.5H34" stroke="var(--card)" strokeWidth="3.4" />
              <path className="moon-plan-sweep" pathLength={100} d="M34 35.5A34 34 0 0 0 1 1.5" />
              <path className="moon-plan-leaf" d="M0 35.5H34" stroke="currentColor" strokeWidth="2.2" />
            </svg>
          </button>
        );
      })}
    </div>
  );

  return (
    <section data-slot="moon-team-members" aria-label="Team members" className={cn("moon-tray @container min-w-0 [overflow-wrap:anywhere] text-[13px]/[19px] tracking-[-0.006em] text-foreground", className)} {...props}>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-[5px] @[900px]:grid-cols-[minmax(0,1fr)_minmax(0,1.06fr)]">
        {/* the plan. On a narrow screen it comes first and stays in sight */}
        <div className="moon-panel sticky top-1.5 z-10 flex flex-col px-3.5 pt-3 pb-3.5 @[900px]:static @[900px]:order-2 @[900px]:px-5 @[900px]:pt-4 @[900px]:pb-5">
          <p role="status" className="min-h-[20px] text-[14px]/[20px]">
            {theRoom ? (
              <>
                <span className="font-[580]">{theRoom.name}</span>: {holders(theRoom.id).length} of {members.length} have a key
              </>
            ) : guest && shownRole ? (
              <>
                <span className="font-[580]">{guest.name}</span> {seen || inviting ? "would open" : "can open"} {openTo === rooms.length ? "every room" : openTo ? `${openTo} of ${rooms.length} rooms` : "no rooms"}
              </>
            ) : (
              "Choose somebody to see what they can open"
            )}
          </p>
          <div className="moon-plan mt-3 flex-1">
            {side("top", rooms.slice(0, half))}
            <div className="moon-plan-hall">
              <span aria-hidden className="moon-plan-entry" />
              {theRoom ? (
                <span className="flex flex-wrap items-center gap-1.5">
                  {holders(theRoom.id).slice(0, 8).map((m) => (
                    <Avatar key={m.id} name={m.name} tint={m.tint} size="sm" className="moon-arrive" />
                  ))}
                </span>
              ) : (
                guest &&
                shownRole && (
                  <span key={guest.name} className="moon-arrive flex min-w-0 items-center gap-2.5">
                    <Avatar name={guest.name} tint={guest.tint} size="sm" />
                    <span className="min-w-0">
                      <span className="block truncate font-[560]">{shownRole.name}</span>
                      {shownRole.note && <span className="block truncate text-[12px]/[16px] text-muted-foreground">{shownRole.note}</span>}
                    </span>
                  </span>
                )
              )}
            </div>
            {side("foot", rooms.slice(half))}
          </div>
        </div>

        {/* the people */}
        <div className="moon-panel flex flex-col px-3.5 pt-3 pb-1.5 @[900px]:px-4 @[900px]:pt-4">
          <div className="flex items-center gap-3 @max-[380px]:flex-wrap @max-[380px]:gap-y-2">
            <h2 className="min-w-0 truncate @max-[380px]:basis-full text-[14px]/[20px] font-[580]">
              {name} <span className="font-[450] text-muted-foreground tabular-nums">{members.length} {members.length === 1 ? "person" : "people"}</span>
            </h2>
            <InputGroup className="ms-auto h-8 w-[168px]! shrink-0 text-[13px] @max-[420px]:w-[132px]! @max-[380px]:w-full!">
              <InputAddon className="ps-2.5">
                <Search className="size-3.5" aria-hidden />
              </InputAddon>
              <Input type="search" aria-label="Search people" placeholder="Search" value={query} onChange={(e) => setQuery(e.target.value)} inputClassName="ps-0 [&::-webkit-search-cancel-button]:hidden" />
            </InputGroup>
          </div>

          <form
            noValidate
            className="mt-3 border-y py-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!busy) void invite();
            }}
          >
            <Field invalid={!!wrong}>
              <FieldLabel className="text-[13px]/[18px]">Ask somebody in</FieldLabel>
              <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 @[420px]:grid-cols-[minmax(0,1fr)_128px_auto]">
                <Input type="email" autoComplete="off" placeholder="name@company.com" value={email} onChange={(e) => (setEmail(e.target.value), setWrong(null), setRoom(null))} className="col-span-2 h-8 @[420px]:col-span-1" />
                <Select items={Object.fromEntries(roles.map((r) => [r.id, r.name]))} value={asRole} onValueChange={(v) => (setAsRole(String(v)), setSeen(null))} onPreview={(v) => (setRoom(null), setSeen(v === undefined ? null : { who: "new", role: String(v) }))}>
                  <SelectTrigger aria-label="As" className="h-8 min-w-0 text-[13px]" />
                  <SelectContent>
                    {roles.map((r) => (
                      <SelectItem key={r.id} value={r.id} description={r.note}>
                        {r.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button type="submit" size="sm" register={false} loading={busy}>
                  Ask
                </Button>
              </div>
              <FieldError match={!!wrong}>{wrong}</FieldError>
            </Field>
          </form>

          <ul className="-mx-2 py-1.5">
            {list.map((m) => {
              const mine = m.id === you;
              const has = !theRoom || wayIn(roleOf(m.role), theRoom.id) !== "shut";
              return (
                <li key={m.id} className={cn("relative flex items-center gap-2.5 rounded-[10px] px-2 py-[7px] @max-[380px]:flex-wrap @max-[380px]:gap-y-1.5 transition-[background-color,opacity] duration-(--moon-tempo-hover)", m.id === who && !theRoom && !inviting ? "bg-(--moon-well)" : "hover:bg-foreground/[0.028]", !has && "opacity-35")}>
                  <button type="button" aria-pressed={m.id === who && !theRoom} onClick={() => choose(m.id)} className="flex min-w-0 flex-1 items-center gap-2.5 text-start @max-[380px]:basis-[calc(100%-100px)] outline-none after:absolute after:inset-0 after:rounded-[10px] focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-ring">
                    <Avatar name={m.name} tint={m.tint} size="sm" aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5">
                        <span className="truncate font-[560]">{m.name}</span>
                        {mine && <span className="shrink-0 text-muted-foreground">you</span>}
                        {m.asked && (
                          <Badge size="sm" tone="warning" className="shrink-0">
                            Asked
                          </Badge>
                        )}
                      </span>
                      <span className="block truncate text-[12px]/[17px] text-muted-foreground @max-[340px]:text-[11px]">{m.email}</span>
                    </span>
                  </button>
                  {mine ? (
                    <span className="relative w-[126px] px-3 text-[13px] text-muted-foreground @max-[420px]:w-auto">{roleOf(m.role)?.name}</span>
                  ) : (
                    <Select
                      items={Object.fromEntries(roles.map((r) => [r.id, r.name]))}
                      value={m.role}
                      onOpenChange={(open) => open && choose(m.id)}
                      onPreview={(v) => setSeen(v === undefined ? null : { who: m.id, role: String(v) })}
                      onValueChange={(v) => {
                        const role = String(v);
                        setSeen(null);
                        setMembers((all) => all.map((x) => (x.id === m.id ? { ...x, role } : x)));
                        onRoleChange?.(m, role);
                      }}
                    >
                      <SelectTrigger aria-label={`Role of ${m.name}`} className="relative h-8 w-[126px] min-w-0 text-[13px] @max-[420px]:w-[104px] @max-[380px]:order-last @max-[380px]:ms-[42px] @max-[380px]:w-[calc(100%-42px)]" />
                      <SelectContent>
                        {roles.map((r) => (
                          <SelectItem key={r.id} value={r.id} description={r.note}>
                            {r.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                  <DropdownMenu>
                    <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`More about ${m.name}`} className={cn("relative text-muted-foreground", mine && "invisible @max-[380px]:hidden")} />}>
                      <MoreHorizontal />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        destructive
                        confirm={m.asked ? "Take the invitation back?" : `Remove ${m.name.split(" ")[0]}?`}
                        onClick={() => {
                          setMembers((all) => all.filter((x) => x.id !== m.id));
                          if (who === m.id) setWho(you ?? null);
                          onRemove?.(m);
                        }}
                      >
                        <UserMinus />
                        {m.asked ? "Take the invitation back" : "Remove"}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </li>
              );
            })}
            {!list.length && <li className="px-2 py-6 text-center text-muted-foreground">Nobody here matches “{query.trim()}”.</li>}
          </ul>
        </div>
      </div>
    </section>
  );
}

const ROOMS: TeamRoom[] = [
  { id: "orders", name: "Orders", note: "Pack, send and refund" },
  { id: "stock", name: "Stock", note: "What there is, and what is coming" },
  { id: "customers", name: "Customers", note: "Names, letters and addresses" },
  { id: "takings", name: "Takings", note: "Money in, money out" },
  { id: "people", name: "People", note: "Who works here" },
  { id: "settings", name: "Settings", note: "The shop itself" },
];
const ROLES: TeamRole[] = [
  { id: "owner", name: "Owner", note: "Everything, and the last word", opens: "all" },
  { id: "manager", name: "Manager", note: "Runs the shop day to day", opens: ["orders", "stock", "customers", "people"], looks: ["takings"] },
  { id: "packer", name: "Packer", note: "Gets the parcels out", opens: ["orders"], looks: ["stock"] },
  { id: "books", name: "Bookkeeper", note: "Keeps the figures straight", opens: ["takings"], looks: ["orders", "customers"] },
];
const PEOPLE: TeamMember[] = [
  { id: "ada", name: "Ada Okafor", email: "ada@smallhours.example", role: "owner", tint: "#2f5bff" },
  { id: "mei", name: "Mei Tanaka", email: "mei@smallhours.example", role: "manager", tint: "#0f8a8a" },
  { id: "theo", name: "Theo Lark", email: "theo@smallhours.example", role: "packer", tint: "#12925a" },
  { id: "hana", name: "Hana Ito", email: "hana@smallhours.example", role: "packer", tint: "#a86400" },
  { id: "priya", name: "Priya Nair", email: "priya@smallhours.example", role: "books", tint: "#b4472e" },
  { id: "sol", name: "Sol Reyes", email: "sol@smallhours.example", role: "packer", tint: "#c2410c", asked: true },
];

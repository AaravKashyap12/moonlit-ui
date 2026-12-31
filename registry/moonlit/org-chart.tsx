"use client";

import { useInView } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useKeepFocus } from "./keep-focus";
import { Avatar } from "./avatar";
import { Combobox, ComboboxContent, ComboboxInput, ComboboxItem } from "./combobox";
import { clamp, useGlideMap, useStill, useWidth } from "./plot";
import "./moonlit.css";
import "./org-chart.css";

/*
 * Org chart that answers who somebody is to you.
 *
 * People don't open an org chart to admire the company. They have just met a name, and want
 * to know who that is, and how they are connected. So it starts from you. Press anybody, or
 * find them by name, and it draws the way between you: up as far as the one you both come
 * under, and down to them, with everybody else folded away to a number. And it says it in
 * words, the way a colleague would: they report to your teammate Kit.
 *
 * Cards keep their identity, so going from one person to the next is a rearrangement and not
 * a new picture. A team with nobody under it stands in a column, so it stays narrow enough
 * for a phone.
 */

export type OrgPerson = {
  id: string;
  name: string;
  role: string;
  /** The id of who they report to. Nobody, for whoever is at the top. */
  manager?: string;
  src?: string;
  tint?: string;
};

export type OrgChartProps = Omit<React.ComponentProps<"section">, "children"> & {
  people: OrgPerson[];
  /** Names the chart for assistive technology. */
  label: string;
  /** Your own id. Without it, the chart shows whoever is chosen, with no way between. */
  me?: string;
  /** Who is chosen. Controlled. */
  selected?: string;
  defaultSelected?: string;
  onSelectedChange?: (id: string) => void;
  /** Leave out the box to find somebody. */
  hideSearch?: boolean;
};

const MOVE = { type: "spring", stiffness: 165, damping: 25 } as const;
const HIGH = 46;
const RISE = 34;
const NEXT = 8;
const MORE = 44;
/** How far in each step of an outline is set. */
const STEP = 16;
/** The height of the chart goes with the cards. */
const TALL = "\u0000height";

type Node = { id: string; person?: OrgPerson; more?: number; parent?: string; x: number; y: number; w: number; stacked?: boolean };

const first = (p?: OrgPerson) => p?.name.trim().split(/\s+/)[0] ?? "";

/** Who somebody is to you, said as a colleague would. `up` runs from you to the one you meet at, `down` from there to them. */
function say(up: OrgPerson[], down: OrgPerson[]) {
  const them = down[down.length - 1]!;
  const top = up[up.length - 1]!;
  const [u, d] = [up.length - 1, down.length - 1];
  if (!u && !d) return "This is you.";
  if (!d) return u === 1 ? `${them.name} is your manager.` : u === 2 ? `${them.name} is your manager’s manager.` : `${them.name} is ${u} steps above you, through ${first(up[1])}.`;
  if (!u) return d === 1 ? `${them.name} reports to you.` : d === 2 ? `${them.name} reports to ${first(down[1])}, who reports to you.` : `${them.name} is ${d} steps below you, through ${first(down[1])}.`;
  if (u === 1 && d === 1) return `${them.name} is a teammate. You both report to ${first(top)}.`;
  if (u === 1 && d === 2) return `${them.name} reports to your teammate ${first(down[1])}.`;
  if (u === 1) return `${them.name} is on your teammate ${first(down[1])}’s side, ${d - 1} steps down.`;
  if (u === 2 && d === 1) return `${them.name} is your manager’s teammate. ${first(up[1])} and ${first(them)} both report to ${first(top)}.`;
  if (u === 2 && d === 2) return `${them.name}’s manager and yours are teammates. ${first(down[1])} and ${first(up[1])} both report to ${first(top)}.`;
  return `You and ${them.name} meet at ${first(top)}, ${u} ${u === 1 ? "step" : "steps"} up from you and ${d} down to them.`;
}

/**
 * A company, seen from where you are. Press anybody to see the way between you.
 */
export function OrgChart({ people, label, me, selected: selectedProp, defaultSelected, onSelectedChange, hideSearch, className, ...props }: OrgChartProps) {
  const still = useStill();
  const root = useRef<HTMLElement>(null);
  const holds = useKeepFocus<HTMLElement>(undefined, root);
  const seen = useInView(root, { once: true, amount: 0.2 });
  const [frame, w] = useWidth<HTMLDivElement>();
  const byId = useMemo(() => new Map(people.map((p) => [p.id, p])), [people]);
  const under = useMemo(() => {
    const out = new Map<string, OrgPerson[]>();
    for (const p of people) if (p.manager && byId.has(p.manager)) out.set(p.manager, [...(out.get(p.manager) ?? []), p]);
    return out;
  }, [people, byId]);
  /** Somebody, then who they report to, and so on up. A ring in the data ends where it closes. */
  const chain = (id?: string) => {
    const out: OrgPerson[] = [];
    for (let p = id ? byId.get(id) : undefined; p && !out.includes(p); p = p.manager ? byId.get(p.manager) : undefined) out.push(p);
    return out;
  };
  const [own, setOwn] = useState(defaultSelected ?? me ?? people.find((p) => !p.manager)?.id ?? people[0]?.id);
  const wanted = selectedProp ?? own;
  const them = wanted !== undefined && byId.has(wanted) ? wanted : people[0]?.id;
  const [opened, setOpened] = useState<Set<string>>(new Set());
  const choose = (id: string) => {
    if (selectedProp === undefined) setOwn(id);
    setOpened(new Set());
    if (id !== them) onSelectedChange?.(id);
  };

  /* ---- the way between you ---- */
  const mine = chain(me);
  const theirs = chain(them);
  const meet = mine.find((p) => theirs.includes(p));
  const up = meet ? mine.slice(0, mine.indexOf(meet) + 1) : [];
  const down = meet ? theirs.slice(0, theirs.indexOf(meet) + 1).reverse() : [];
  const way = new Set([...up, ...down].map((p) => p.id));
  const words = !them
    ? ""
    : !me || !byId.has(me)
      ? `${byId.get(them)!.name} ${under.get(them)?.length ? `has ${under.get(them)!.length} ${under.get(them)!.length === 1 ? "report" : "reports"}` : "has no reports"}${theirs[1] ? `, and reports to ${theirs[1].name}` : ""}.`
      : meet
        ? say(up, down)
        : `You and ${byId.get(them)!.name} don’t come under the same person here.`;

  /* ---- who is shown, and where ---- */
  const steps = Math.max(mine.length, theirs.length + (them && under.get(them)?.length ? 1 : 0));
  const outline = w < 480;
  const wide = outline ? clamp(w - 6 - STEP * (steps - 1), 120, 210) : 168;
  const { nodes, height, across } = useMemo(() => {
    const show = new Set([...mine, ...theirs].map((p) => p.id));
    if (them) for (const p of under.get(them) ?? []) show.add(p.id);
    let nodes: Node[] = [];
    const kids = (id: string) => {
      const all = under.get(id) ?? [];
      const list = opened.has(id) ? all : all.filter((p) => show.has(p.id));
      return { list, more: all.length - list.length };
    };
    let deepest = 0;
    /** The most of a team that stand side by side. With none, it is an outline, each step a little further in. */
    let abreast = 3;
    /** Puts everybody shown under somebody in a column, and theirs under them. Says how far down it got. */
    const column = (p: OrgPerson, x: number, from: number): number => {
      const { list, more } = kids(p.id);
      let y = from;
      for (const k of list) {
        nodes.push({ id: k.id, person: k, parent: p.id, x: x + STEP, y, w: abreast ? wide - 8 : wide, stacked: true });
        y = column(k, x + STEP, y + HIGH + NEXT);
      }
      if (more) {
        nodes.push({ id: `${p.id}+`, more, parent: p.id, x: x + STEP, y, w: MORE, stacked: true });
        y += 28 + NEXT;
      }
      deepest = Math.max(deepest, y - NEXT);
      return y;
    };
    /** Lays out one person and all that is shown under them, and says how wide that was. */
    const lay = (p: OrgPerson, x: number, y: number, parent?: string): number => {
      const { list, more } = kids(p.id);
      const leaves = list.every((k) => !kids(k.id).list.length);
      deepest = Math.max(deepest, y + HIGH);
      if (!list.length || !abreast || (leaves && list.length > abreast)) {
        nodes.push({ id: p.id, person: p, parent, x, y, w: wide });
        if (list.length || more) column(p, x, y + HIGH + 12);
        return wide + (list.length ? 8 : 0);
      }
      const below = y + HIGH + RISE;
      let at = x;
      const middles: number[] = [];
      for (const k of list) {
        const place = nodes.length;
        const used = lay(k, at, below, p.id);
        middles.push(nodes.slice(place).find((n) => n.id === k.id)!.x + wide / 2);
        at += used + 14;
      }
      // the number left out sits beside them, and doesn't pull the manager off centre
      let end = at - 14;
      if (more) {
        nodes.push({ id: `${p.id}+`, more, parent: p.id, x: at - 4, y: below + (HIGH - 28) / 2, w: MORE });
        end = at - 4 + MORE;
      }
      const mid = (middles[0]! + middles[middles.length - 1]!) / 2;
      nodes.push({ id: p.id, person: p, parent, x: mid - wide / 2, y, w: wide });
      return Math.max(end - x, wide);
    };
    const tops = [...new Set([mine[mine.length - 1], theirs[theirs.length - 1]].filter((p): p is OrgPerson => !!p))];
    // side by side if they fit, then teams in columns, and an outline if nothing else will do
    for (abreast of outline ? [0] : [6, 3, 1, 0]) {
      nodes = [];
      deepest = 0;
      let [x, y] = [0, 2];
      for (const t of tops) {
        x += lay(t, x, y) + 24;
        if (!abreast) [x, y] = [0, deepest + 20];
      }
      if (Math.max(0, ...nodes.map((n) => n.x + n.w)) - Math.min(0, ...nodes.map((n) => n.x)) <= w - 4) break;
    }
    const left = Math.min(0, ...nodes.map((n) => n.x));
    for (const n of nodes) n.x -= left;
    const across = Math.max(0, ...nodes.map((n) => n.x + n.w));
    // in the middle if there is room; an outline keeps to its edge
    const off = outline ? 2 : Math.max(2, (w - across) / 2);
    for (const n of nodes) n.x += off;
    return { nodes, height: deepest + 6, across: across + 4 };
  }, [people, me, them, opened, w, wide]); // eslint-disable-line react-hooks/exhaustive-deps

  const spots = useMemo(() => new Map([...nodes.map((n) => [n.id, [n.x, n.y, n.w]] as [string, number[]]), [TALL, [height]]]), [nodes, height]);
  const lastWidth = useRef(w);
  const resized = lastWidth.current !== w;
  lastWidth.current = w;
  const live = useGlideMap(spots, {
    still: still || resized,
    spring: MOVE,
    // somebody new comes out from whoever they report to
    born: (to, id) => {
      const parent = nodes.find((n) => n.id === id)?.parent;
      const from = parent ? spots.get(parent) : undefined;
      return from ? [from[0]! + (from[2]! - to[2]!) / 2, from[1]! + 8, to[2]!] : to;
    },
  });
  const at = (id: string) => live.get(id) ?? spots.get(id)!;

  // whoever was chosen is brought into sight, if the chart is wider than its frame
  useEffect(() => {
    const el = frame.current;
    const spot = them ? spots.get(them) : undefined;
    if (!el || !spot || across <= w) return;
    el.scrollTo({ left: clamp(spot[0]! + spot[2]! / 2 - w / 2, 0, across), behavior: still ? "auto" : "smooth" });
  }, [them, spots, across, w, still, frame]);

  const cards = useRef(new Map<string, HTMLButtonElement>());
  const onKeyDown = (e: React.KeyboardEvent, n: Node) => {
    const level = nodes.filter((o) => o.person && o.parent === n.parent).sort((a, b) => (a.stacked ? a.y - b.y : a.x - b.x));
    const i = level.findIndex((o) => o.id === n.id);
    const child = nodes.filter((o) => o.person && o.parent === n.id).sort((a, b) => a.x - b.x || a.y - b.y)[0];
    const to = n.stacked
      ? { ArrowUp: level[i - 1]?.id ?? n.parent, ArrowDown: level[i + 1]?.id, ArrowLeft: n.parent, ArrowRight: child?.id }[e.key]
      : { ArrowUp: n.parent, ArrowDown: child?.id, ArrowLeft: level[i - 1]?.id, ArrowRight: level[i + 1]?.id }[e.key];
    if (!to) return;
    e.preventDefault();
    cards.current.get(to)?.focus();
  };

  return (
    <section ref={holds} data-slot="moon-org-chart" aria-label={label} data-seen={seen || undefined} className={cn("moon-plot moon-org min-w-0", className)} {...props}>
      <div className="moon-org-bar">
        <p aria-live="polite">{words}</p>
        {!hideSearch && people.length > 6 && (
          <Combobox<OrgPerson> items={people} value={null} itemToStringLabel={(p) => p.name} onValueChange={(p) => p && choose(p.id)}>
            <ComboboxInput aria-label="Find somebody" placeholder="Find somebody" className="moon-org-find" clearable={false} />
            <ComboboxContent>
              {(p: OrgPerson) => (
                <ComboboxItem key={p.id} value={p} description={p.role}>
                  {p.name}
                </ComboboxItem>
              )}
            </ComboboxContent>
          </Combobox>
        )}
      </div>
      <div ref={frame} dir="ltr" className="moon-org-frame" tabIndex={across > w ? 0 : undefined} role={across > w ? "group" : undefined} aria-label={across > w ? `${label}, which scrolls sideways` : undefined}>
        <div className="relative" style={{ height: live.get(TALL)?.[0] ?? height, width: Math.max(w, across) || undefined }}>
          {!people.length && <p className="absolute inset-0 grid place-items-center text-sm text-muted-foreground">Nobody here yet</p>}
          {w > 0 && (
            <svg className="absolute inset-0 block overflow-visible" width={Math.max(w, across)} height={height} aria-hidden focusable="false">
              {[...nodes]
                .sort((a, b) => Number(way.has(a.id) && way.has(a.parent ?? "")) - Number(way.has(b.id) && way.has(b.parent ?? "")))
                .map((n) => {
                  if (!n.parent || !spots.has(n.parent)) return null;
                  const [x, y, wd] = at(n.id) as [number, number, number];
                  const [px, py, pw] = at(n.parent) as [number, number, number];
                  const on = way.has(n.id) && way.has(n.parent);
                  const tall = n.more ? 28 : HIGH;
                  let d: string;
                  if (n.stacked) {
                    const x0 = px + 8;
                    const y1 = y + tall / 2;
                    d = `M${x0} ${py + HIGH}V${y1 - 5}Q${x0} ${y1} ${x0 + 5} ${y1}H${x}`;
                  } else {
                    const [x0, y0] = [px + pw / 2, py + HIGH];
                    const x1 = n.more ? x + 10 : x + wd / 2;
                    const mid = y0 + RISE / 2;
                    const r = Math.min(6, Math.abs(x1 - x0) / 2);
                    const s = Math.sign(x1 - x0);
                    d = `M${x0} ${y0}V${mid - r}Q${x0} ${mid} ${x0 + s * r} ${mid}H${x1 - s * r}Q${x1} ${mid} ${x1} ${mid + r}V${y}`;
                  }
                  return <path key={n.id} className="moon-org-tie" data-on={on || undefined} d={d} />;
                })}
            </svg>
          )}
          {w > 0 &&
            [...nodes]
              .sort((a, b) => a.y - b.y || a.x - b.x)
              .map((n) => {
                const [x, y, wd] = at(n.id) as [number, number, number];
                if (n.more)
                  return (
                    <button
                      key={n.id}
                      type="button"
                      className="moon-org-more moon-target"
                      style={{ transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`, zIndex: 900 - Math.round(n.y / 8) }}
                      onClick={() => setOpened((o) => new Set([...o, n.parent!]))}
                    >
                      +{n.more}
                      <span className="sr-only"> more who report to {byId.get(n.parent!)?.name}</span>
                    </button>
                  );
                const p = n.person!;
                return (
                  <button
                    key={n.id}
                    ref={(el) => {
                      if (el) cards.current.set(n.id, el);
                      else cards.current.delete(n.id);
                    }}
                    type="button"
                    className="moon-org-card"
                    aria-current={p.id === them || undefined}
                    data-me={p.id === me || undefined}
                    data-way={way.has(p.id) || undefined}
                    style={{ transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`, width: wd, zIndex: 900 - Math.round(n.y / 8) }}
                    onKeyDown={(e) => onKeyDown(e, n)}
                    onClick={() => choose(p.id)}
                  >
                    <span aria-hidden className="contents">
                      <Avatar name={p.name} src={p.src} tint={p.tint} size="xs" />
                    </span>
                    <span className="min-w-0">
                      <span className="moon-org-name">{p.name}</span>
                      <span className="moon-org-role">{p.role}</span>
                    </span>
                    {p.id === me && <span className="moon-org-you">You</span>}
                  </button>
                );
              })}
        </div>
      </div>
    </section>
  );
}

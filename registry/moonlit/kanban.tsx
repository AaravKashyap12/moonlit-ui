"use client";

import NumberFlow from "@number-flow/react";
import { animate, motion, motionValue, useMotionValue, useTransform, type MotionValue, type Transition } from "motion/react";
import { CalendarDays, Ellipsis, Plus } from "lucide-react";
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";
import { Avatar } from "./avatar";
import { Moon } from "./badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "./dropdown-menu";
import "./moonlit.css";
import "./kanban.css";

/*
 * Kanban: a board you can throw cards across.
 *
 * Carry a card and the others make room where it would land. Or flick it: let go while it
 * is moving and it flies on to the column it was heading for, two or three along if it was
 * thrown hard, and the place it lands opens before it gets there. A column with a limit
 * that is already full bounces it back and says why. Every move can be undone.
 *
 * Nobody has to drag. Arrow keys walk the board, Space picks a card up, arrows carry it,
 * Space puts it down and Escape takes it back; each card's menu moves it as well.
 *
 * The lifted card is drawn once, over the board, in the board's own coordinates, so it
 * stays under the hand while the board scrolls beneath it. The rest glide by FLIP on
 * their own values and can be sent somewhere else on the way.
 */

export type KanbanColumn = {
  id: string;
  title: string;
  /** The most cards it holds. When it is full, another is sent back. */
  limit?: number;
  /** How far along the work is here, from 0 to 1: the moon beside the title. Worked out from the order if left out. */
  phase?: number;
};

export type KanbanCard = {
  id: string;
  /** The column it is in. */
  column: string;
  title: string;
  /** A small number or code over the title. */
  code?: string;
  /** A coloured dot and a word. */
  tag?: { label: string; color?: string };
  /** When it is due, already in words. */
  due?: string;
  /** It is past due. */
  late?: boolean;
  /** Who has it. */
  who?: { name: string; src?: string; tint?: string };
};

export type KanbanMove = { id: string; from: { column: string; index: number }; to: { column: string; index: number } };

export type KanbanProps<T extends KanbanCard> = Omit<React.ComponentProps<"section">, "children"> & {
  columns: KanbanColumn[];
  /** Every card, in one list. Cards in a column stand in the order they have here. Controlled. */
  cards?: T[];
  defaultCards?: T[];
  /** Called with the whole list after a move, and with the move itself. */
  onCardsChange?: (cards: T[], move: KanbanMove) => void;
  /** Names the board for assistive technology. */
  label: string;
  /** Your own card face, in place of the usual one. */
  children?: (card: T) => React.ReactNode;
  /** Opens a card: a click, or Enter. */
  onOpen?: (card: T) => void;
  /** Puts an Add button at the foot of each column. */
  onAdd?: (column: KanbanColumn) => void;
  /** The most a column takes up before its cards scroll by themselves: a number of pixels, or any CSS length. */
  maxHeight?: number | string;
  /** The line under the board before anything has moved. false hides the row. */
  hint?: React.ReactNode | false;
};

/** Neighbours making room: at once, and slow to finish. */
const GLIDE: Transition = { type: "spring", visualDuration: 0.42, bounce: 0 };
/** Put down where it is. */
const DROP: Transition = { type: "spring", visualDuration: 0.36, bounce: 0.1 };
/** Thrown: it keeps the speed of the hand. */
const THROW: Transition = { type: "spring", visualDuration: 0.52, bounce: 0.06 };
const KEYED: Transition = { type: "spring", visualDuration: 0.3, bounce: 0 };
const LIFT: Transition = { type: "spring", visualDuration: 0.24, bounce: 0 };

/** Slower than this across the board, in pixels a second, and a card is put down, not thrown. */
const FLICK = 520;
/** A finger throws more gently than a mouse. */
const FINGER_FLICK = 360;
/** How far a thrown card carries, in seconds of the speed it left the hand with. */
const CARRY = 0.26;
/** How long a finger rests before the card comes up, so the page can still be scrolled. */
const REST_MS = 220;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
type Place = { column: string; index: number };
type Held = { id: string; via: "hand" | "keys" | "air"; from: Place; to: Place | null; w: number; h: number };

const watchMotion = (told: () => void) => {
  const query = matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", told);
  return () => query.removeEventListener("change", told);
};

/** Takes a card out of the list and puts it at a place in a column. */
function moved<T extends KanbanCard>(cards: T[], id: string, to: Place) {
  const card = cards.find((c) => c.id === id);
  if (!card) return cards;
  const rest = cards.filter((c) => c.id !== id);
  const there = rest.filter((c) => c.column === to.column);
  const before = there[to.index];
  const at = before ? rest.indexOf(before) : there.length ? rest.indexOf(there[there.length - 1]!) + 1 : rest.length;
  return [...rest.slice(0, at), { ...card, column: to.column }, ...rest.slice(at)];
}

/** The usual card: what it is, whose it is and when it is due. */
export function KanbanCardFace({ card }: { card: KanbanCard }) {
  return (
    <>
      {card.code && <span className="moon-kanban-code">{card.code}</span>}
      <span className="moon-kanban-title">{card.title}</span>
      {(card.tag || card.due || card.who) && (
        <span className="moon-kanban-meta">
          {card.tag && (
            <span className="inline-flex min-w-0 items-center gap-1.5">
              <i aria-hidden className="moon-kanban-dot" style={card.tag.color ? { background: card.tag.color } : undefined} />
              <span className="truncate">{card.tag.label}</span>
            </span>
          )}
          {card.due && (
            <span className="moon-kanban-due" data-late={card.late || undefined}>
              <CalendarDays aria-hidden strokeWidth={1.75} />
              {card.due}
              {card.late && <span className="sr-only">, late</span>}
            </span>
          )}
          {card.who && <Avatar name={card.who.name} src={card.who.src} tint={card.who.tint} className="moon-kanban-who" />}
        </span>
      )}
    </>
  );
}

/**
 * Columns of cards. Drag a card, flick it at a column, move it with the keyboard or from its menu.
 * Give it `columns` and `defaultCards`, or keep the cards yourself with `cards` and `onCardsChange`.
 */
export function Kanban<T extends KanbanCard>({
  columns,
  cards: cardsProp,
  defaultCards,
  onCardsChange,
  label,
  children,
  onOpen,
  onAdd,
  maxHeight = "min(620px, 74svh)",
  hint = "Drag a card, or flick it at a column",
  className,
  ...props
}: KanbanProps<T>) {
  const still = useSyncExternalStore(watchMotion, () => matchMedia("(prefers-reduced-motion: reduce)").matches, () => false);
  const help = useId();
  const [own, setOwn] = useState<T[]>(defaultCards ?? []);
  const cards = cardsProp ?? own;
  const byId = useMemo(() => new Map(cards.map((c) => [c.id, c])), [cards]);

  const root = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const lists = useRef(new Map<string, HTMLUListElement>());
  const tiles = useRef(new Map<string, HTMLLIElement>());
  const grips = useRef(new Map<string, HTMLButtonElement>());
  const slotRef = useRef<HTMLLIElement>(null);

  const [held, setHeldState] = useState<Held | null>(null);
  const heldRef = useRef<Held | null>(null);
  const setHeld = (next: Held | null) => {
    heldRef.current = next;
    setHeldState(next);
  };
  const [full, setFull] = useState<string | null>(null);
  const [message, setMessage] = useState<{ text: string; undo?: { id: string; to: Place }; tone?: "full" } | null>(null);
  const [spoken, setSpoken] = useState("");
  const say = (text: string) => setSpoken((s) => (s === text ? `${text} ` : text));

  /* ---- where the lifted card is, in the board's own coordinates ---- */
  const cx = useMotionValue(0);
  const cy = useMotionValue(0);
  const slid = useMotionValue(0);
  const lean = useMotionValue(0);
  const rise = useMotionValue(0);
  const left = useTransform(() => cx.get() - slid.get());
  const scale = useTransform(rise, [0, 1], [1, 1.025]);
  const flight = useRef<{ stop: () => void } | null>(null);

  const inColumn = (id: string, without?: string) => cards.filter((c) => c.column === id && c.id !== without);
  const placeOf = (id: string): Place => {
    const column = byId.get(id)?.column ?? "";
    return { column, index: inColumn(column).findIndex((c) => c.id === id) };
  };
  const titleOf = (id: string) => columns.find((c) => c.id === id)?.title ?? id;
  const isFull = (column: string, without: string) => {
    const limit = columns.find((c) => c.id === column)?.limit;
    return limit !== undefined && inColumn(column, without).length >= limit;
  };
  /** An element's place in the board's coordinates as it is seen, whatever its glide is doing. */
  const spot = (el: HTMLElement) => {
    const board = scroller.current!;
    let x = 0;
    let y = 0;
    for (let e: HTMLElement | null = el; e && e !== board; e = e.offsetParent as HTMLElement | null) {
      x += e.offsetLeft;
      y += e.offsetTop;
      if (e !== el) y -= e.scrollTop; // a tall column scrolls by itself
    }
    return { x, y };
  };

  /** How large a board pixel is on the screen: a board may stand in something that is scaled. */
  const zoomOf = () => scroller.current!.getBoundingClientRect().width / Math.max(1, scroller.current!.offsetWidth) || 1;

  /* ---- neighbours glide to where the layout has put them ---- */
  const values = useRef(new Map<string, MotionValue<number>>());
  const valueFor = (id: string) => {
    let v = values.current.get(id);
    if (!v) values.current.set(id, (v = motionValue(0)));
    return v;
  };
  const shape = `${cards.map((c) => `${c.id}:${c.column}`).join()}|${held?.id}|${held?.to?.column}|${held?.to?.index}`;
  const seats = useRef(new Map<string, { y: number; column: string }>());
  const lastShape = useRef(shape);
  useLayoutEffect(() => {
    const now = new Map<string, { y: number; column: string }>();
    for (const c of cards) {
      const el = tiles.current.get(c.id);
      if (el && heldRef.current?.id !== c.id) now.set(c.id, { y: el.offsetTop, column: c.column });
    }
    if (lastShape.current !== shape) {
      lastShape.current = shape;
      for (const [id, seat] of now) {
        const was = seats.current.get(id);
        if (!was || was.column !== seat.column || was.y === seat.y) continue;
        const v = valueFor(id);
        if (still) {
          v.jump(0);
          continue;
        }
        const speed = v.getVelocity();
        v.jump(v.get() + was.y - seat.y);
        animate(v, 0, { ...GLIDE, velocity: speed } as Transition);
      }
    }
    seats.current = now;
  });

  /* ---- landing ---- */
  const land = () => {
    flight.current?.stop();
    flight.current = null;
    lean.set(0);
    rise.set(0);
    setHeld(null);
  };
  /** Sends the lifted card to an element, keeping whatever speed it has. */
  const flyTo = (target: () => { x: number; y: number } | null, how: Transition, speed: { x: number; y: number }) => {
    flight.current?.stop();
    const to = target();
    if (!to || still) return land();
    const across = animate(cx, to.x, { ...how, velocity: clamp(speed.x, -2200, 2200) } as Transition);
    const down = animate(cy, to.y, { ...how, bounce: 0.04, velocity: clamp(speed.y, -900, 900) } as Transition);
    const settle = animate(rise, 0, { duration: 0.42, ease: [0.3, 0, 0.2, 1] });
    const tilt = lean.get() === 0 && Math.abs(speed.x) < FLICK ? null : animate(lean, [lean.get(), clamp(speed.x / 420, -5, 5), 0], { duration: 0.55, times: [0, 0.22, 1], ease: "easeOut" });
    let over = false;
    flight.current = {
      stop: () => {
        over = true;
        across.stop();
        down.stop();
        settle.stop();
        tilt?.stop();
      },
    };
    Promise.all([across, down]).then(() => !over && land());
  };

  const commit = (id: string, from: Place, to: Place, undoable = true) => {
    const next = moved(cards, id, to);
    if (cardsProp === undefined) setOwn(next);
    onCardsChange?.(next, { id, from, to });
    const name = byId.get(id)?.title ?? "Card";
    const text = from.column === to.column ? `${name}: now ${to.index + 1} of ${inColumn(to.column).length} in ${titleOf(to.column)}.` : `${name}: moved to ${titleOf(to.column)}.`;
    setMessage(undoable ? { text, undo: { id, to: from } } : { text: `${name}: put back.` });
    say(undoable ? text : `${name}: put back in ${titleOf(to.column)}.`);
  };

  /** After the board has been drawn with the card in its new place, fly there. */
  const pendingFlight = useRef<{ id: string; how: Transition; speed: { x: number; y: number }; focus: boolean } | null>(null);
  useLayoutEffect(() => {
    const p = pendingFlight.current;
    if (!p) return;
    pendingFlight.current = null;
    const el = tiles.current.get(p.id);
    if (p.focus) grips.current.get(p.id)?.focus({ preventScroll: true });
    if (el) reveal(el);
    flyTo(() => (el ? spot(el) : null), p.how, p.speed);
  });
  /** Slides the board so a column can be seen, and the column so a card in it can. */
  const reveal = (el: HTMLElement) => {
    const list = el.closest("ul");
    if (list && list.scrollHeight > list.clientHeight + 1) {
      // at once: whatever flies there needs a place that keeps still
      const over = el.offsetTop + el.offsetHeight + 6 - list.scrollTop - list.clientHeight;
      if (over > 0) list.scrollTop += over;
      else if (el.offsetTop - 6 < list.scrollTop) list.scrollTop = el.offsetTop - 6;
    }
    const board = scroller.current;
    if (!board || board.scrollWidth <= board.clientWidth + 1) return;
    const x = spot(el).x;
    const to = x < board.scrollLeft + 12 ? x - 16 : x + el.offsetWidth > board.scrollLeft + board.clientWidth - 12 ? x + el.offsetWidth - board.clientWidth + 16 : null;
    if (to !== null) board.scrollTo({ left: to, behavior: still ? "auto" : "smooth" });
  };

  const letGo = (id: string, from: Place, to: Place, how: Transition, speed = { x: 0, y: 0 }, focus = false, undoable = true) => {
    const h = heldRef.current!;
    setFull(null);
    pendingFlight.current = { id, how, speed, focus };
    if (from.column === to.column && from.index === to.index) setHeld({ ...h, via: "air", to: null });
    else {
      setHeld({ ...h, via: "air", to: null });
      commit(id, from, to, undoable);
    }
  };

  /** A full column sends it back: it meets the edge, and comes home. */
  const nudge = useMotionValue(0);
  const [nudged, setNudged] = useState<string | null>(null);
  const refuse = (id: string, column: string, speed: { x: number; y: number }) => {
    const h = heldRef.current!;
    const limit = columns.find((c) => c.id === column)?.limit;
    const text = `${titleOf(column)} is full. Finish one of its ${limit} first.`;
    setMessage({ text, tone: "full" });
    say(text);
    setFull(column);
    window.setTimeout(() => setFull((f) => (f === column ? null : f)), 1600);
    const list = lists.current.get(column);
    const home = () => {
      pendingFlight.current = { id, how: THROW, speed: { x: -speed.x * 0.3, y: 0 }, focus: false };
      setHeld({ ...h, via: "air", to: null });
    };
    if (!list || still || Math.abs(speed.x) < FLICK) return home();
    const dir = Math.sign(speed.x);
    const edge = spot(list).x + (dir > 0 ? -h.w * 0.62 : list.offsetWidth - h.w * 0.38);
    const far = Math.max(0, (edge - cx.get()) * dir);
    setHeld({ ...h, via: "air", to: h.to });
    flight.current?.stop();
    const run = animate(cx, cx.get() + far * dir, { duration: clamp(far / Math.abs(speed.x), 0.06, 0.24), ease: "linear" });
    let over = false;
    flight.current = { stop: () => ((over = true), run.stop()) };
    run.then(() => {
      if (over) return;
      setNudged(column);
      animate(nudge, [0, dir * 5, 0], { duration: 0.42, times: [0, 0.2, 1], ease: "easeOut" });
      home();
    });
  };

  /* ---- carrying it by hand ---- */
  type Grab = { id: string; pointer: number; /** Somebody's own mouse or finger, and not a script's. */ theirs: boolean; touch: boolean; x: number; y: number; dx: number; dy: number; trail: { t: number; x: number; y: number }[]; down: { t: number; x: number; y: number }; timer?: number; at: { x: number; y: number } };
  const grab = useRef<Grab | null>(null);
  const live = useRef({ cards, held, columns });
  live.current = { cards, held, columns };

  const lift = (id: string, via: "hand" | "keys") => {
    flight.current?.stop();
    const el = tiles.current.get(id)!;
    const { x, y } = spot(el);
    const from = placeOf(id);
    cx.jump(x);
    cy.jump(y + valueFor(id).get());
    slid.jump(scroller.current!.scrollLeft);
    lean.jump(0);
    if (still) rise.jump(1);
    else animate(rise, 1, LIFT);
    setHeld({ id, via, from, to: from, w: el.offsetWidth, h: el.offsetHeight });
    return { x, y };
  };

  /** The column a point across the board is over, or nearest to. */
  const columnAt = (x: number) => {
    let best = columns[0]!;
    let near = Infinity;
    for (const c of columns) {
      const el = lists.current.get(c.id);
      if (!el) continue;
      const a = spot(el).x;
      const off = x < a ? a - x : x > a + el.offsetWidth ? x - a - el.offsetWidth : 0;
      if (off < near) [near, best] = [off, c];
    }
    return best;
  };
  /** The place in a column for a card whose middle is at y. The open slot doesn't count. */
  const indexAt = (column: string, y: number, id: string) => {
    const h = heldRef.current;
    const gap = h ? h.h + 6 : 0;
    let index = 0;
    inColumn(column, id).forEach((c, i) => {
      const el = tiles.current.get(c.id);
      if (!el) return;
      const shifted = h?.to?.column === column && h.via !== "air" && i >= h.to.index ? gap : 0;
      if (spot(el).y - shifted + el.offsetHeight / 2 < y) index = i + 1;
    });
    return index;
  };

  const track = useCallback(() => {
    const g = grab.current;
    const h = heldRef.current;
    if (!g || !h || h.via !== "hand") return;
    const box = scroller.current!.getBoundingClientRect();
    const base = root.current!.getBoundingClientRect();
    const k = zoomOf();
    cx.set((g.at.x - box.left - g.dx) / k + scroller.current!.scrollLeft);
    cy.set((g.at.y - base.top - g.dy) / k);
    const column = columnAt(cx.get() + h.w / 2).id;
    const blocked = column !== h.from.column && isFull(column, h.id);
    setFull(blocked ? column : null);
    const to = blocked ? h.from : { column, index: indexAt(column, cy.get() + h.h / 2, h.id) };
    if (to.column !== h.to?.column || to.index !== h.to?.index) setHeld({ ...h, to });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cards, columns]);
  const trackRef = useRef(track);
  trackRef.current = track;

  // near an edge the board, or the page, slides along under the card
  const pulling = held?.via === "hand";
  useEffect(() => {
    if (!pulling) return;
    let frame = requestAnimationFrame(function step() {
      frame = requestAnimationFrame(step);
      const g = grab.current;
      const board = scroller.current;
      if (!g || !board) return;
      const box = board.getBoundingClientRect();
      const push = (v: number, lo: number, hi: number) => (v < lo ? (v - lo) / 5 : v > hi ? (v - hi) / 5 : 0);
      const x = clamp(push(g.at.x, box.left + 44, box.right - 44), -14, 14);
      const y = clamp(push(g.at.y, 40, innerHeight - 40), -12, 12);
      const before = [board.scrollLeft, scrollY];
      if (x) board.scrollLeft += x;
      // a column under the card scrolls first; the page when it has no further to go, and only for a person: a demonstration
      // that carries cards by itself must not pull the page from under whoever is reading it
      const under = lists.current.get(heldRef.current?.to?.column ?? "");
      const edge = under?.getBoundingClientRect();
      const pull = edge && under!.scrollHeight > under!.clientHeight + 1 ? clamp(push(g.at.y, edge.top + 34, edge.bottom - 34), -10, 10) : 0;
      const was = under?.scrollTop;
      if (pull) under!.scrollTop += pull;
      else if (y && g.theirs) scrollBy(0, y);
      if (board.scrollLeft !== before[0] || scrollY !== before[1] || under?.scrollTop !== was) trackRef.current();
    });
    return () => cancelAnimationFrame(frame);
  }, [pulling]);

  const drop = (cancelled: boolean, now = 0) => {
    const g = grab.current;
    grab.current = null;
    window.clearTimeout(g?.timer);
    const h = heldRef.current;
    if (!g || !h || h.via !== "hand") return;
    if (cancelled) {
      say("Put back.");
      return letGo(h.id, h.from, h.from, GLIDE);
    }
    // how fast it was going as it left the hand
    const end = g.trail[g.trail.length - 1];
    // two points a few milliseconds apart say nothing. On a slow machine they may be all there is of the last 90: then the one before them counts, or where the card was pressed
    const apart = (p: { t: number }, most: number) => !!end && end.t - p.t > 8 && end.t - p.t < most;
    const start = g.trail.find((p) => apart(p, 90)) ?? [g.down, ...g.trail].reverse().find((p) => apart(p, 300)) ?? end;
    const ms = end && start ? end.t - start.t : 0;
    const speed = ms > 8 && now - end!.t < 70 ? { x: ((end!.x - start!.x) / ms / zoomOf()) * 1000, y: ((end!.y - start!.y) / ms / zoomOf()) * 1000 } : { x: 0, y: 0 };
    let to = h.to ?? h.from;
    const thrown = Math.abs(speed.x) > (g.touch ? FINGER_FLICK : FLICK) && Math.abs(speed.x) > Math.abs(speed.y) * 0.8;
    const here = columnAt(cx.get() + h.w / 2).id;
    if (thrown) {
      // a throw goes at least one column the way it was thrown, and further the harder it was
      const order = columns.map((c) => c.id);
      const centre = (id: string) => spot(lists.current.get(id)!).x + lists.current.get(id)!.offsetWidth / 2;
      const dir = centre(order[order.length - 1]!) >= centre(order[0]!) ? Math.sign(speed.x) : -Math.sign(speed.x);
      const aimed = order.indexOf(columnAt(cx.get() + h.w / 2 + speed.x * CARRY).id);
      const from = order.indexOf(h.from.column);
      // where only one column fits on the screen, it goes to the next: nobody aims at what they can't see
      const one = lists.current.get(order[0]!)!.offsetWidth > scroller.current!.clientWidth / 2;
      const next = clamp(one ? from + dir : dir > 0 ? Math.max(aimed, from + 1) : Math.min(aimed, from - 1), 0, order.length - 1);
      const column = order[next]!;
      if (column !== h.from.column && isFull(column, h.id)) return refuse(h.id, column, speed);
      to = { column, index: indexAt(column, cy.get() + h.h / 2 + clamp(speed.y * 0.1, -120, 120), h.id) };
    } else if (here !== h.from.column && isFull(here, h.id)) return refuse(h.id, here, speed);
    letGo(h.id, h.from, to, thrown ? THROW : DROP, speed);
  };
  const dropRef = useRef(drop);
  dropRef.current = drop;

  const onGripDown = (e: React.PointerEvent<HTMLButtonElement>, id: string) => {
    if (e.button !== 0 || grab.current) return;
    if (heldRef.current) land();
    const box = e.currentTarget.getBoundingClientRect();
    const touch = e.pointerType !== "mouse";
    const g: Grab = { id, pointer: e.pointerId, theirs: e.nativeEvent.isTrusted, touch, x: e.clientX, y: e.clientY, dx: e.clientX - box.left, dy: e.clientY - box.top, trail: [], down: { t: e.nativeEvent.timeStamp, x: e.clientX, y: e.clientY }, at: { x: e.clientX, y: e.clientY } };
    grab.current = g;
    if (touch)
      g.timer = window.setTimeout(() => {
        if (grab.current !== g) return;
        navigator.vibrate?.(8);
        lift(id, "hand");
      }, REST_MS);
    const off = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("keydown", onKey, true);
    };
    const onMove = (ev: PointerEvent) => {
      if (ev.pointerId !== g.pointer) return;
      g.at = { x: ev.clientX, y: ev.clientY };
      const h = heldRef.current;
      if (!h || h.via !== "hand") {
        const far = Math.hypot(ev.clientX - g.x, ev.clientY - g.y);
        if (touch && far > 9) {
          window.clearTimeout(g.timer);
          grab.current = null;
          off();
        } else if (!touch && far > 4) lift(id, "hand");
        else return;
      }
      if (grab.current !== g) return;
      // when the hand moved, not when a busy page got round to it
      g.trail.push({ t: ev.timeStamp, x: ev.clientX, y: ev.clientY });
      if (g.trail.length > 24) g.trail.shift();
      trackRef.current();
    };
    const onUp = (ev: PointerEvent) => {
      if (ev.pointerId !== g.pointer) return;
      off();
      if (heldRef.current?.via === "hand") swallow.current = true;
      dropRef.current(false, ev.timeStamp);
    };
    const onCancel = (ev: PointerEvent) => {
      if (ev.pointerId !== g.pointer) return;
      off();
      dropRef.current(true);
    };
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key !== "Escape" || heldRef.current?.via !== "hand") return;
      ev.preventDefault();
      ev.stopPropagation();
      off();
      dropRef.current(true);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    window.addEventListener("keydown", onKey, true);
  };
  /** The click that ends a drag is not a click on the card. */
  const swallow = useRef(false);
  // once a finger has a card, the page must not scroll away with it
  useEffect(() => {
    const el = root.current;
    const stop = (e: TouchEvent) => heldRef.current?.via === "hand" && e.cancelable && e.preventDefault();
    el?.addEventListener("touchmove", stop, { passive: false });
    return () => el?.removeEventListener("touchmove", stop);
  }, []);
  useEffect(() => () => flight.current?.stop(), []);

  /** Marks a column that has more above or below, so its edge can fade. */
  const mark = (list: HTMLUListElement) => {
    list.toggleAttribute("data-above", list.scrollTop > 2);
    list.toggleAttribute("data-below", list.scrollHeight - list.scrollTop - list.clientHeight > 2);
  };
  /** And the board itself, where it has more to one side. Right to left it counts down from nought. */
  const markBoard = () => {
    const board = scroller.current;
    if (!board) return;
    const gone = Math.abs(board.scrollLeft);
    board.toggleAttribute("data-before", gone > 2);
    board.toggleAttribute("data-after", board.scrollWidth - gone - board.clientWidth > 2);
  };
  useLayoutEffect(() => {
    for (const list of lists.current.values()) mark(list);
    markBoard();
  });
  useEffect(() => {
    const watch = new ResizeObserver((all) => all.forEach((e) => (e.target === scroller.current ? markBoard() : mark(e.target as HTMLUListElement))));
    for (const list of lists.current.values()) watch.observe(list);
    if (scroller.current) watch.observe(scroller.current);
    return () => watch.disconnect();
  }, [columns]);

  /* ---- by keyboard ---- */
  const [current, setCurrent] = useState<string | null>(null);
  const entry = current && byId.has(current) ? current : columns.map((c) => inColumn(c.id)[0]?.id).find(Boolean);
  /** While it is carried by keys, the lifted card goes to the slot as it opens. */
  useLayoutEffect(() => {
    if (held?.via !== "keys" || !slotRef.current) return;
    const to = spot(slotRef.current);
    reveal(slotRef.current);
    if (still) {
      cx.jump(to.x);
      cy.jump(to.y);
      return;
    }
    const a = animate(cx, to.x, KEYED);
    const b = animate(cy, to.y, KEYED);
    return () => {
      a.stop();
      b.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [held?.via, held?.to?.column, held?.to?.index]);

  const onGripKey = (e: React.KeyboardEvent, id: string) => {
    const h = heldRef.current;
    const order = columns.map((c) => c.id);
    const carrying = h?.via === "keys" && h.id === id && h.to ? h : null;
    if (h && !carrying) return;
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    const way = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 }[e.key];
    const up = { ArrowUp: -1, ArrowDown: 1 }[e.key];
    if (carrying) {
      const at = carrying.to!;
      const put = (to: Place) => {
        setHeld({ ...carrying, to });
        say(`${titleOf(to.column)}, ${to.index + 1} of ${inColumn(to.column, id).length + 1}.`);
      };
      if (way) {
        e.preventDefault();
        let i = order.indexOf(at.column) + way;
        while (order[i] && order[i] !== carrying.from.column && isFull(order[i]!, id)) {
          say(`${titleOf(order[i]!)} is full.`);
          i += way;
        }
        if (order[i]) put({ column: order[i]!, index: Math.min(at.index, inColumn(order[i]!, id).length) });
      } else if (up) {
        e.preventDefault();
        put({ ...at, index: clamp(at.index + up, 0, inColumn(at.column, id).length) });
      } else if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        letGo(id, carrying.from, at, KEYED, undefined, true);
      } else if (e.key === "Escape" || e.key === "Tab") {
        if (e.key === "Escape") e.preventDefault();
        e.stopPropagation();
        letGo(id, carrying.from, carrying.from, KEYED, undefined, e.key === "Escape");
        say(`Put back in ${titleOf(carrying.from.column)}.`);
      }
      return;
    }
    const { column, index } = placeOf(id);
    const go = (to?: T) => {
      if (!to) return;
      e.preventDefault();
      setCurrent(to.id);
      grips.current.get(to.id)?.focus();
    };
    if (e.key === " " || (e.key === "Enter" && !onOpen)) {
      e.preventDefault();
      lift(id, "keys");
      say(`${byId.get(id)?.title} picked up. Arrow keys carry it, Space puts it down, Escape takes it back.`);
    } else if (up) go(inColumn(column)[index + up]);
    else if (way) {
      let i = order.indexOf(column) + way;
      while (order[i] && !inColumn(order[i]!).length) i += way;
      const there = order[i] ? inColumn(order[i]!) : [];
      go(there[Math.min(index, there.length - 1)]);
    } else if (e.key === "Home") go(inColumn(column)[0]);
    else if (e.key === "End") go(inColumn(column).at(-1));
  };

  /** From the menu, or Undo: up off the board, across, and down. */
  const send = (id: string, to: Place, undoable: boolean) => {
    if (!tiles.current.get(id)) return;
    if (heldRef.current) land();
    lift(id, "hand");
    const from = placeOf(id);
    letGo(id, from, to, { type: "spring", visualDuration: 0.52, bounce: 0.06 }, undefined, false, undoable);
  };

  const face = (card: T) => (children ? children(card) : <KanbanCardFace card={card} />);
  const slot = held && held.to && (
    <li ref={slotRef} key="slot" aria-hidden className="moon-kanban-slot" style={{ height: held.h }} />
  );

  return (
    <section data-slot="moon-kanban" aria-label={label} className={cn("moon-kanban", className)} {...props}>
      <div ref={root} className="relative" data-carrying={held && held.via !== "air" ? held.via : undefined}>
        <div ref={scroller} className="moon-kanban-board" style={{ "--tall": typeof maxHeight === "number" ? `${maxHeight}px` : maxHeight } as React.CSSProperties} onScroll={(e) => (slid.set(e.currentTarget.scrollLeft), markBoard())}>
          {columns.map((column, c) => {
            const own = inColumn(column.id);
            const target = held?.to?.column === column.id;
            const shown = held && held.to ? own.length - (own.some((k) => k.id === held.id) ? 1 : 0) + (target ? 1 : 0) : own.length;
            let seen = 0;
            const list: React.ReactNode[] = [];
            for (const card of own) {
              const isHeld = held?.id === card.id;
              if (target && held && seen === held.to!.index && !isHeld) list.push(slot);
              if (!isHeld) seen++;
              list.push(
                <motion.li
                  key={card.id}
                  ref={(el: HTMLLIElement | null) => {
                    if (el) tiles.current.set(card.id, el);
                    else tiles.current.delete(card.id);
                  }}
                  data-slot="moon-kanban-card"
                  data-away={isHeld ? (held.to ? "out" : "air") : undefined}
                  className="moon-kanban-card group/kanban"
                  style={{ y: valueFor(card.id) }}
                >
                  <button
                    type="button"
                    ref={(el) => {
                      if (el) grips.current.set(card.id, el);
                      else grips.current.delete(card.id);
                    }}
                    className="moon-kanban-grip"
                    aria-label={card.title}
                    aria-describedby={help}
                    tabIndex={card.id === entry ? 0 : -1}
                    onFocus={() => setCurrent(card.id)}
                    onPointerDown={(e) => {
                      swallow.current = false;
                      onGripDown(e, card.id);
                    }}
                    onKeyDown={(e) => onGripKey(e, card.id)}
                    onBlur={() => {
                      const h = heldRef.current;
                      if (h?.via === "keys" && h.id === card.id) letGo(card.id, h.from, h.from, KEYED);
                    }}
                    onContextMenu={(e) => grab.current?.touch && e.preventDefault()}
                    onClick={() => {
                      if (swallow.current) swallow.current = false;
                      else onOpen?.(card);
                    }}
                  />
                  <span className="moon-kanban-face">{face(card)}</span>
                  <DropdownMenu>
                    <DropdownMenuTrigger aria-label={`Move ${card.title}`} tabIndex={card.id === entry ? 0 : -1} className="moon-kanban-more moon-target">
                      <Ellipsis aria-hidden />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-52">
                      {/* a label belongs to a group: on its own Base UI refuses it, and the page with it */}
                      <DropdownMenuGroup>
                        <DropdownMenuLabel>Move to</DropdownMenuLabel>
                        {columns.map((to, i) => {
                          const room = !isFull(to.id, card.id);
                          return (
                            <DropdownMenuItem key={to.id} disabled={to.id === card.column || !room} onClick={() => send(card.id, { column: to.id, index: 0 }, true)}>
                              <Moon phase={to.phase ?? (columns.length > 1 ? i / (columns.length - 1) : 0)} />
                              {to.title}
                              {to.id === card.column ? <span className="ms-auto text-[12px] text-muted-foreground">here</span> : !room ? <span className="ms-auto text-[12px] text-muted-foreground">full</span> : null}
                            </DropdownMenuItem>
                          );
                        })}
                      </DropdownMenuGroup>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </motion.li>,
              );
            }
            if (target && held && seen <= held.to!.index) list.push(slot);
            const atLimit = column.limit !== undefined && own.length >= column.limit;
            return (
              <motion.div key={column.id} role="group" aria-label={`${column.title}, ${own.length}${column.limit ? ` of ${column.limit}` : ""}`} className="moon-kanban-column" data-target={(target && held?.via !== "air" && held?.from.column !== column.id) || undefined} data-full={full === column.id || undefined} style={{ x: nudged === column.id ? nudge : 0 }}>
                <header className="moon-kanban-head">
                  <Moon phase={column.phase ?? (columns.length > 1 ? c / (columns.length - 1) : 0)} />
                  <h3 className="truncate">{column.title}</h3>
                  <span className="moon-kanban-count" data-limit={atLimit || undefined} aria-hidden>
                    <NumberFlow value={shown} animated={!still} />
                    {column.limit !== undefined && <span> / {column.limit}</span>}
                  </span>
                  {onAdd && (
                    <button type="button" className="moon-kanban-add moon-target" aria-label={`Add to ${column.title}`} onClick={() => onAdd(column)}>
                      <Plus aria-hidden />
                    </button>
                  )}
                </header>
                <ul
                  ref={(el) => {
                    if (el) lists.current.set(column.id, el);
                    else lists.current.delete(column.id);
                  }}
                  aria-label={column.title}
                  className="moon-kanban-list"
                  onScroll={(e) => mark(e.currentTarget)}
                >
                  {list}
                  {!own.length && !target && <li className="moon-kanban-empty">Nothing here</li>}
                </ul>
              </motion.div>
            );
          })}
        </div>
        {held && byId.has(held.id) && (
          <motion.div aria-hidden className="moon-kanban-lifted" data-down={held.via === "air" || undefined} style={{ x: left, y: cy, rotate: lean, scale, width: held.w, height: held.h }}>
            <span className="moon-kanban-face">{face(byId.get(held.id)!)}</span>
          </motion.div>
        )}
      </div>
      {hint !== false && (
        <p className="moon-kanban-note" data-tone={message?.tone}>
          <span key={message?.text ?? "hint"}>
            {message ? message.text : hint}
            {message?.undo && (
              <button
                type="button"
                className="moon-kanban-undo moon-target"
                onClick={() => {
                  const { id, to } = message.undo!;
                  send(id, to, false);
                }}
              >
                Undo
              </button>
            )}
          </span>
        </p>
      )}
      <p id={help} hidden>
        Space picks it up, arrow keys carry it, Space puts it down, Escape takes it back.
      </p>
      <p role="status" className="sr-only">
        {spoken}
      </p>
    </section>
  );
}

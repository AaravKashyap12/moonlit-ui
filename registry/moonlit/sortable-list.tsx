"use client";

import { animate, motionValue, motion, useReducedMotion, type MotionValue, type Transition } from "motion/react";
import { ArrowDown, ArrowDownToLine, ArrowUp, ArrowUpToLine, Ellipsis, GripVertical } from "lucide-react";
import { useId, useLayoutEffect, useRef, useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./dropdown-menu";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./sortable-list.css";

/*
 * Sortable list: a stack of slips you reorder by hand.
 *
 * Lift a slip by its handle (pointer, touch or Space). It rises in place:
 * scale 1.01 on a soft spring and a shadow that fades in; it never
 * tilts. While a pointer holds it, it follows 1:1, with rubber-band
 * resistance past the ends of the list. As its middle passes a neighbour's,
 * that neighbour steps aside, so the space it will land in is always open
 * under it and nothing is left to settle but the slip itself. With keys the
 * slip travels to each place in turn, and its neighbours do the same.
 *
 * On drop the order commits where everything already stands (FLIP on Motion
 * values, so a slip can be caught mid-glide and dragged from where it is).
 * A pointer drop carries its release velocity and a touch of bounce; key and
 * menu moves settle with none. Escape puts every slip back.
 * Focus stays on the moved slip's handle and a polite live region says
 * where it went. Each row also has a menu with Move up / down / to top /
 * to bottom, for anyone who would rather not drag.
 *
 * Reduced motion: slips change place at once, nothing scales, and the shadow fades.
 */

/** The dropped slip keeps the hand's speed; its neighbours step aside at once and settle slowly. */
const DROP: Transition = { type: "spring", visualDuration: 0.4, bounce: 0.12 };
const GLIDE: Transition = { type: "spring", visualDuration: 0.46, bounce: 0 };
const KEYED: Transition = { type: "spring", visualDuration: 0.3, bounce: 0 };
const LIFT: Transition = { type: "spring", visualDuration: 0.26, bounce: 0 };

type Via = "pointer" | "keys" | "menu";
type Lift = { id: string; from: number; to: number; via: Via };
type Geometry = { tops: number[]; heights: number[]; gap: number; height: number };

function move<T>(list: T[], from: number, to: number) {
  const next = list.slice();
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item!);
  return next;
}

/** Past the ends the slip still follows, at a fifth of the distance. */
function rubber(v: number, min: number, max: number) {
  if (v < min) return min + (v - min) * 0.2;
  if (v > max) return max + (v - max) * 0.2;
  return v;
}

export type SortableListProps<T extends { id: string }> = Omit<React.ComponentProps<"ul">, "children"> & {
  items: T[];
  /** Called with the new order after a drop or a menu move. */
  onReorder: (items: T[], change: { id: string; from: number; to: number }) => void;
  /** A short name for each item, used in labels and announcements. */
  getLabel: (item: T) => string;
  /** The slip's content. */
  children: (item: T, state: { index: number; lifted: boolean }) => React.ReactNode;
  /** Print each slip's position in its margin. Default true. */
  numbered?: boolean;
};

/**
 * A list reordered by dragging a handle, by keyboard (Space, arrows, Space,
 * Escape) or from each row's menu. Controlled: pass `items` and update them
 * in `onReorder`. Items need a stable `id`.
 */
export function SortableList<T extends { id: string }>({
  items,
  onReorder,
  getLabel,
  children,
  numbered = true,
  className,
  ...props
}: SortableListProps<T>) {
  const reduce = useReducedMotion() ?? false;
  const instructions = useId();
  const listRef = useRef<HTMLDivElement>(null);
  const slips = useRef(new Map<string, HTMLLIElement>());
  const handles = useRef(new Map<string, HTMLButtonElement>());
  const values = useRef(new Map<string, { y: MotionValue<number>; scale: MotionValue<number> }>());
  const geometry = useRef<Geometry | null>(null);
  const pending = useRef<{ id: string; via: Via; velocity: number; tops: Map<string, number>; focus: boolean } | null>(null);

  const [lift, setLiftState] = useState<Lift | null>(null);
  const liftRef = useRef<Lift | null>(null);
  const setLift = (next: Lift | null) => {
    liftRef.current = next;
    setLiftState(next);
  };
  const [settling, setSettling] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const say = (text: string) => setMessage((m) => (m === text ? `${text} ` : text));

  const valuesFor = (id: string) => {
    let v = values.current.get(id);
    if (!v) {
      v = { y: motionValue(0), scale: motionValue(1) };
      values.current.set(id, v);
    }
    return v;
  };

  const measure = (): Geometry => {
    const tops: number[] = [];
    const heights: number[] = [];
    for (const item of items) {
      const el = slips.current.get(item.id);
      tops.push(el?.offsetTop ?? 0);
      heights.push(el?.offsetHeight ?? 0);
    }
    const gap = items.length > 1 ? tops[1]! - (tops[0]! + heights[0]!) : 8;
    return { tops, heights, gap, height: listRef.current?.clientHeight ?? 0 };
  };

  const snapshot = () => new Map(items.map((item) => [item.id, slips.current.get(item.id)?.offsetTop ?? 0]));

  const raise = (id: string) => {
    if (!reduce) animate(valuesFor(id).scale, 1.01, LIFT);
  };
  const lower = (id: string) => {
    const { scale } = valuesFor(id);
    if (reduce) scale.set(1);
    else animate(scale, 1, GLIDE);
  };

  /** Sends a slip home (its y back to 0), then lets its z-index go. */
  const settle = (id: string, transition: Transition, velocity = 0) => {
    const { y } = valuesFor(id);
    setSettling(id);
    const done = () => setSettling((s) => (s === id ? null : s));
    if (reduce || y.get() === 0) {
      y.set(0);
      done();
      return;
    }
    animate(y, 0, { ...transition, velocity, onComplete: done });
  };

  /** Opens the space at `to`: every slip between it and where the lifted one came from steps over by one place. */
  const arrange = (id: string, from: number, to: number, via: Via) => {
    const geo = geometry.current;
    if (!geo) return;
    const step = geo.heights[from]! + geo.gap;
    const send = (key: string, y: number) => {
      const v = valuesFor(key).y;
      if (reduce) v.set(y);
      else animate(v, y, { ...(via === "keys" ? KEYED : GLIDE), velocity: v.getVelocity() });
    };
    items.forEach((item, i) => {
      if (item.id !== id) send(item.id, from < i && i <= to ? -step : to <= i && i < from ? step : 0);
      // a slip in the hand is already where the hand is
      else if (via === "keys") send(id, to > from ? geo.tops[to]! + geo.heights[to]! - geo.heights[from]! - geo.tops[from]! : geo.tops[to]! - geo.tops[from]!);
    });
  };

  /** Commits a move. The layout effect below glides every slip from its old place. */
  const commit = (id: string, from: number, to: number, via: Via, velocity = 0) => {
    if (from === to) return;
    pending.current = { id, via, velocity, tops: snapshot(), focus: via !== "menu" };
    onReorder(move(items, from, to), { id, from, to });
    const n = items.length;
    say(`Moved ${getLabel(items[from]!)} to position ${to + 1} of ${n}.`);
    // a parent that refuses the move: send the slip home
    requestAnimationFrame(() => {
      if (pending.current?.id !== id) return;
      pending.current = null;
      arrange(id, from, from, "keys");
      settle(id, GLIDE, velocity);
    });
  };

  // FLIP: after a reorder, start each slip where it was and spring it home.
  const order = items.map((i) => i.id).join("\u0000");
  useLayoutEffect(() => {
    const p = pending.current;
    if (!p) return;
    pending.current = null;
    for (const item of items) {
      const el = slips.current.get(item.id);
      const before = p.tops.get(item.id);
      if (!el || before == null) continue;
      const delta = before - el.offsetTop;
      const { y } = valuesFor(item.id);
      const moved = item.id === p.id;
      if (delta === 0 && !moved) continue;
      if (reduce) {
        y.set(0);
        continue;
      }
      // read the glide's velocity before the jump, or the jump itself reads as speed
      const velocity = moved ? p.velocity : y.getVelocity();
      y.jump(y.get() + delta);
      const transition = p.via === "pointer" ? (moved ? DROP : GLIDE) : p.via === "keys" ? KEYED : GLIDE;
      if (moved) settle(item.id, transition, velocity);
      else animate(y, 0, { ...transition, velocity });
    }
    if (p.focus) handles.current.get(p.id)?.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order]);

  const position = (index: number) => `position ${index + 1} of ${items.length}`;

  /* ---------- pointer ---------- */

  const onHandlePointerDown = (e: React.PointerEvent<HTMLButtonElement>, id: string, from: number) => {
    if (e.button !== 0 || liftRef.current) return;
    const handle = e.currentTarget;
    const { y } = valuesFor(id);
    y.stop();
    const geo = measure();
    geometry.current = geo;
    const startY = e.clientY;
    const y0 = y.get();
    const h = geo.heights[from]!;
    const min = -geo.tops[from]!;
    const max = geo.height - h - geo.tops[from]!;
    handle.setPointerCapture(e.pointerId);
    setLift({ id, from, to: from, via: "pointer" });
    setSettling(id);
    raise(id);
    const root = document.documentElement;
    const cursor = root.style.cursor;
    root.style.cursor = "grabbing";

    const onMove = (ev: PointerEvent) => {
      const current = liftRef.current;
      if (!current) return;
      const v = rubber(y0 + ev.clientY - startY, min, max);
      y.set(v);
      const centre = geo.tops[from]! + h / 2 + v;
      let to = 0;
      geo.tops.forEach((top, i) => {
        if (i !== from && top + geo.heights[i]! / 2 < centre) to++;
      });
      if (to === current.to) return;
      setLift({ ...current, to });
      arrange(id, from, to, "pointer");
    };
    const end = (drop: boolean) => {
      handle.removeEventListener("pointermove", onMove);
      handle.removeEventListener("pointerup", onUp);
      handle.removeEventListener("pointercancel", onCancel);
      handle.removeEventListener("lostpointercapture", onCancel);
      window.removeEventListener("keydown", onKey, true);
      root.style.cursor = cursor;
      const current = liftRef.current;
      if (!current) return;
      setLift(null);
      lower(id);
      const velocity = y.getVelocity();
      if (drop && current.to !== current.from) {
        commit(id, current.from, current.to, "pointer", velocity);
      } else {
        arrange(id, from, from, "pointer");
        settle(id, DROP, velocity);
        if (!drop) say(`Move cancelled. ${getLabel(items[from]!)} is back at ${position(from)}.`);
      }
    };
    const onUp = () => end(true);
    const onCancel = () => end(false);
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key !== "Escape") return;
      ev.preventDefault();
      ev.stopPropagation();
      end(false);
    };
    handle.addEventListener("pointermove", onMove);
    handle.addEventListener("pointerup", onUp);
    handle.addEventListener("pointercancel", onCancel);
    handle.addEventListener("lostpointercapture", onCancel);
    window.addEventListener("keydown", onKey, true);
  };

  /* ---------- keyboard ---------- */

  const onHandleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, id: string, from: number) => {
    const current = liftRef.current;
    const label = getLabel(items[from]!);
    if (!current) {
      if (e.key !== " " && e.key !== "Enter") return;
      e.preventDefault();
      geometry.current = measure();
      setLift({ id, from, to: from, via: "keys" });
      raise(id);
      say(`Lifted ${label}, ${position(from)}. Arrow keys move it, Space drops it, Escape cancels.`);
      return;
    }
    if (current.id !== id || current.via !== "keys") return;
    const last = items.length - 1;
    const step = (to: number) => {
      e.preventDefault();
      if (to === current.to) return;
      setLift({ ...current, to });
      setSettling(id);
      arrange(id, from, to, "keys");
      say(`${to === current.from ? "Back at " : ""}${position(to)}.`);
    };
    switch (e.key) {
      case "ArrowUp":
      case "ArrowLeft":
        return step(Math.max(current.to - 1, 0));
      case "ArrowDown":
      case "ArrowRight":
        return step(Math.min(current.to + 1, last));
      case "Home":
        return step(0);
      case "End":
        return step(last);
      case " ":
      case "Enter":
        e.preventDefault();
        setLift(null);
        lower(id);
        if (current.to === current.from) say(`${label} dropped at ${position(from)}, unchanged.`);
        else commit(id, current.from, current.to, "keys");
        return;
      case "Escape":
        e.preventDefault();
        e.stopPropagation();
        return cancelKeys(`Move cancelled. ${label} is back at ${position(from)}.`);
      case "Tab":
        return cancelKeys(`Move cancelled. ${label} is back at ${position(from)}.`);
    }
  };

  const cancelKeys = (text: string) => {
    const current = liftRef.current;
    if (!current || current.via !== "keys") return;
    setLift(null);
    lower(current.id);
    arrange(current.id, current.from, current.from, "keys");
    settle(current.id, KEYED);
    say(text);
  };

  return (
    <div
      ref={listRef}
      data-slot="moon-sortable-list"
      data-dragging={lift?.via === "pointer" ? "" : undefined}
      className={cn("relative data-dragging:select-none", className)}
    >
      <ul className="flex flex-col gap-2" {...props}>
        {items.map((item, index) => {
          const { y, scale } = valuesFor(item.id);
          const lifted = lift?.id === item.id;
          const label = getLabel(item);
          // numbers preview the order as it will be after the drop
          let shownPosition = index;
          if (lift) {
            if (lifted) shownPosition = lift.to;
            else if (lift.from < index && index <= lift.to) shownPosition = index - 1;
            else if (lift.to <= index && index < lift.from) shownPosition = index + 1;
          }
          return (
            <motion.li
              key={item.id}
              ref={(el: HTMLLIElement | null) => {
                if (el) slips.current.set(item.id, el);
                else slips.current.delete(item.id);
              }}
              data-slot="moon-sortable-item"
              data-lifted={lifted ? "" : undefined}
              style={{ y, scale, zIndex: lifted || settling === item.id ? 10 : undefined }}
              className="moon-sortable-slip relative flex min-h-13 items-stretch rounded-[10px] bg-card"
            >
              <span aria-hidden className="moon-sortable-shadow" />
              <button
                type="button"
                ref={(el) => {
                  if (el) handles.current.set(item.id, el);
                  else handles.current.delete(item.id);
                }}
                aria-label={`Reorder ${label}`}
                aria-describedby={instructions}
                data-slot="moon-sortable-handle"
                onPointerDown={(e) => onHandlePointerDown(e, item.id, index)}
                onKeyDown={(e) => onHandleKeyDown(e, item.id, index)}
                onBlur={() => {
                  if (liftRef.current?.id === item.id) cancelKeys(`Move cancelled. ${label} is back at ${position(index)}.`);
                }}
                className={cn(
                  "moon-sortable-handle relative my-1 ml-1 flex w-8 shrink-0 cursor-grab touch-none items-center justify-center rounded-[7px] text-(--moon-subtle-foreground) outline-none moon-target",
                  "hover:text-foreground data-lifted:cursor-grabbing data-lifted:text-foreground",
                  "focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-0 focus-visible:outline-ring",
                )}
                data-lifted={lifted ? "" : undefined}
              >
                <GripVertical className="size-4" strokeWidth={1.75} />
              </button>
              {numbered && (
                <span aria-hidden className="mr-2 flex min-w-5 shrink-0 items-center justify-end text-[13px]/[18px] text-muted-foreground tabular-nums">
                  {shownPosition + 1}
                </span>
              )}
              <div className="flex min-w-0 flex-1 items-center border-l border-border py-2.5 pl-3.5">
                {children(item, { index, lifted })}
              </div>
              <div className="flex shrink-0 items-center pr-1.5">
                <DropdownMenu>
                  <DropdownMenuTrigger
                    aria-label={`Actions for ${label}`}
                    data-slot="moon-sortable-menu-trigger"
                    className={cn(
                      "inline-flex size-8 items-center justify-center rounded-md text-muted-foreground outline-none moon-target",
                      "transition-[background-color,color] duration-(--moon-tempo-leave) ease-(--moon-ease-quiet) hover:bg-foreground/[0.05] hover:text-foreground hover:duration-(--moon-tempo-hover)",
                      "data-popup-open:bg-foreground/[0.06] data-popup-open:text-foreground",
                      "focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-1 focus-visible:outline-ring",
                    )}
                  >
                    <Ellipsis className="size-4" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    <DropdownMenuItem disabled={index === 0} onClick={() => commit(item.id, index, index - 1, "menu")}>
                      <ArrowUp /> Move up
                    </DropdownMenuItem>
                    <DropdownMenuItem disabled={index === items.length - 1} onClick={() => commit(item.id, index, index + 1, "menu")}>
                      <ArrowDown /> Move down
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem disabled={index === 0} onClick={() => commit(item.id, index, 0, "menu")}>
                      <ArrowUpToLine /> Move to top
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      disabled={index === items.length - 1}
                      onClick={() => commit(item.id, index, items.length - 1, "menu")}
                    >
                      <ArrowDownToLine /> Move to bottom
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </motion.li>
          );
        })}
      </ul>
      <p id={instructions} hidden>
        Press Space to lift, arrow keys to move, Space to drop, Escape to cancel. Or use the actions menu.
      </p>
      <p role="status" aria-live="polite" className="sr-only">
        {message}
      </p>
    </div>
  );
}

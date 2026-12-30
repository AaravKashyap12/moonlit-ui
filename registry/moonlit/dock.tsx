"use client";

import { Children, createContext, isValidElement, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./dock.css";

/*
 * Dock: a row of apps that says what it would do with what you are carrying.
 *
 * The swell is a lens. Every edge along the bar is moved by one smooth curve
 * that leaves the point under the pointer exactly where it was, so an icon
 * grows round the pointer and never slides out from under it. Only transforms
 * change; the page is not laid out again.
 *
 * Wrap anything in DockCarry and it can be picked up. The icons that can take
 * it stand up, the others sit back, and the one it is held over says what it
 * would do ("Send in a message") before you let go. By keyboard or by tap:
 * press the thing, choose an icon, press again. Files from the computer can be
 * dragged in too.
 *
 * Icons never get too small for a finger. Where they don't all fit, the last
 * ones move together behind one tile, which shows them in little.
 */

/* ---- what is being carried ---- */

type Carried = { thing: unknown; label: string; by: "hand" | "press" | "files"; from: HTMLElement };
type Handle = {
  /** Is this point over the dock? If so, it follows it. */
  over: (x: number, y: number) => boolean;
  leave: () => void;
  /** Gives it to the icon under the point. Returns that icon, or null if it can't take it. */
  give: () => HTMLElement | null;
};

let carried: Carried | null = null;
const watchers = new Set<() => void>();
const docks = new Set<Handle>();
const carry = (next: Carried | null) => {
  carried = next;
  watchers.forEach((w) => w());
};
const watch = (w: () => void) => {
  watchers.add(w);
  return () => void watchers.delete(w);
};
const useCarried = () => useSyncExternalStore(watch, () => carried, () => null);

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v: number, a: number, b: number) => (a > b ? (a + b) / 2 : Math.min(b, Math.max(a, v)));

/** What each icon in the page can do, by element. */
type Can = { label: string; says: (thing: unknown) => string | null; take: (thing: unknown) => unknown };
const abilities = new WeakMap<Element, React.RefObject<Can>>();
const canTake = (el: Element | null) => (el && carried ? (abilities.get(el)?.current.says(carried.thing) ?? null) : null);

const ITEM = "[data-slot='moon-dock-item']";
/** The least room an icon is given, in px: a finger’s width. */
const FINGER = 44;
/** Tells an icon that it is in the panel behind the last tile. */
const TuckedContext = createContext(false);

/** A file dragged in from the computer. Until it is let go the browser only says what type it is. */
export type DockFile = { type: string; file?: File };

/* ---- the dock ---- */

export type DockProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** Names the bar for a screen reader, such as “Apps”. */
  label: string;
  /** An icon’s size at rest, in px. It gets smaller by itself where there isn’t room. */
  size?: number;
  /** How much the icon under the pointer grows. 1 keeps them still. */
  grow?: number;
  /** Takes files dragged in from the computer. Turn them into your own thing: it is asked while they are over the page, when only their types are known, and again when they are let go. */
  files?: (files: DockFile[]) => unknown;
  /** The name of the tile that holds what doesn’t fit. */
  moreLabel?: string;
  children: React.ReactNode;
};

type Said = { el: HTMLElement; text: string; tone: "name" | "offer" | "done" };

/** The area under the swell, from the middle outwards: what each edge is moved by. */
const spread = (t: number) => (t <= -1 ? -0.5 : t >= 1 ? 0.5 : t / 2 + Math.sin(Math.PI * t) / (2 * Math.PI));

/** A row of apps or links. Put DockItem and DockGap inside. */
export function Dock({ label, size = 48, grow = 1.5, files, moreLabel = "More", className, style, children, ...props }: DockProps) {
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const tray = useRef<HTMLSpanElement>(null);
  const tag = useRef<HTMLSpanElement>(null);
  const [said, setSaid] = useState<Said | null>(null);
  const all = Children.toArray(children);
  const isGap = (c: React.ReactNode) => isValidElement(c) && c.type === DockGap;
  /** How many of them there is room for; the rest go behind the last tile. */
  const [room, setRoom] = useState(Infinity);
  const [open, setOpen] = useState(false);
  const apps = all.filter((c) => !isGap(c)).length;
  const shown = apps <= room ? all : all.filter((c) => !isGap(c)).slice(0, Math.max(1, room - 1));
  const tucked = apps <= room ? [] : all.filter((c) => !isGap(c)).slice(Math.max(1, room - 1));
  const count = shown.length + (tucked.length ? 1 : 0);
  const holding = useCarried();

  /** u: where the lens is. k: how strong. Both ease towards aim and goal. */
  const lens = useRef({ u: 0, aim: 0, k: 0, goal: 0, frame: 0, last: 0 });
  const now = useRef<HTMLElement | null>(null);
  const talk = useRef<Said | null>(null);
  const quiet = useRef(0);

  const items = () => [...(list.current?.querySelectorAll<HTMLElement>(ITEM) ?? [])];
  const inside = () => [...(root.current?.querySelectorAll<HTMLElement>(`.moon-dock-more ${ITEM}`) ?? [])];
  const say = useCallback((next: Said | null) => {
    const was = talk.current;
    if (was?.el === next?.el && was?.text === next?.text && was?.tone === next?.tone) return;
    talk.current = next;
    setSaid(next);
  }, []);

  const draw = useCallback(() => {
    const box = list.current;
    const { u, k } = lens.current;
    if (!box || !root.current) return;
    const cells = [...box.children] as HTMLElement[];
    const wide = box.offsetWidth;
    const reach = (box.offsetHeight || 48) * 2.5;
    const swell = (grow - 1) * k * reach;
    const raw = (x: number) => x + swell * (spread((x - u) / reach) - spread(0));
    // where there is no room to grow into, the far icons give way instead
    const frame = root.current.getBoundingClientRect();
    const rest = box.getBoundingClientRect();
    const edge = 10;
    const left = clamp((u + rest.left - frame.left - edge) / Math.max(1, u - raw(0)), 0, 1);
    const right = clamp((frame.right - edge - rest.left - u) / Math.max(1, raw(wide) - u), 0, 1);
    const place = (x: number) => (x < u ? u - (u - raw(x)) * left : u + (raw(x) - u) * right);
    for (const cell of cells) {
      const a = cell.offsetLeft;
      const w = cell.offsetWidth;
      const from = place(a);
      const to = place(a + w);
      const scale = (to - from) / w;
      cell.style.transform = k < 0.001 ? "" : `translateX(${((from + to) / 2 - (a + w / 2)).toFixed(2)}px) scale(${(cell.dataset.slot === "moon-dock-gap" ? 1 : scale).toFixed(4)})`;
    }
    if (tray.current) {
      tray.current.style.left = `${place(0).toFixed(2)}px`;
      tray.current.style.right = `${(wide - place(wide)).toFixed(2)}px`;
    }
    const el = talk.current?.el;
    const cell = el?.closest<HTMLElement>("li");
    if (cell && tag.current && !box.contains(cell)) {
      // over an icon in the panel
      const b = cell.getBoundingClientRect();
      const half = tag.current.offsetWidth / 2;
      const x = clamp(b.left + b.width / 2 - rest.left, frame.left - rest.left + half + 4, frame.right - rest.left - half - 4);
      tag.current.style.transform = `translate(${(x - half).toFixed(2)}px, ${(b.top - rest.bottom - 4).toFixed(2)}px)`;
    } else if (cell && tag.current) {
      const a = place(cell.offsetLeft);
      const b = place(cell.offsetLeft + cell.offsetWidth);
      const half = tag.current.offsetWidth / 2;
      const x = clamp((a + b) / 2, frame.left - rest.left + half + 4, frame.right - rest.left - half - 4);
      tag.current.style.transform = `translate(${(x - half).toFixed(2)}px, ${(-(b - a) - 6).toFixed(2)}px)`;
    }
  }, [grow]);

  const run = useCallback(() => {
    const l = lens.current;
    if (l.frame) return;
    l.last = performance.now();
    const step = (t: number) => {
      const dt = Math.min(40, t - l.last);
      l.last = t;
      // it answers at once and takes its time to settle; letting go is slower still
      l.k += (l.goal - l.k) * (1 - Math.exp(-dt / (l.goal ? 62 : 105)));
      l.u += (l.aim - l.u) * (1 - Math.exp(-dt / 22));
      const still = Math.abs(l.goal - l.k) < 0.002 && Math.abs(l.aim - l.u) < 0.05;
      if (still) {
        l.k = l.goal;
        l.u = l.aim;
      }
      draw();
      l.frame = still ? 0 : requestAnimationFrame(step);
    };
    l.frame = requestAnimationFrame(step);
  }, [draw]);

  const name = useCallback(
    (el: HTMLElement | null) => {
      now.current = el;
      // an answer stays until it has been read, unless another icon has something to say
      const answer = talk.current?.tone === "done" ? talk.current : null;
      if (answer && (!el || answer.el === el)) return;
      if (!el) return say(null);
      clearTimeout(quiet.current);
      const offer = canTake(el);
      say({ el, text: offer ?? abilities.get(el)?.current.label ?? "", tone: offer ? "offer" : "name" });
    },
    [say],
  );

  /** Moves the lens to a point in the window and names the icon there. */
  const follow = useCallback(
    (x: number) => {
      const box = list.current;
      if (!box) return;
      const l = lens.current;
      const at = x - box.getBoundingClientRect().left;
      const still = calm();
      l.aim = clamp(at, 0, box.offsetWidth);
      if (l.k < 0.02) l.u = l.aim;
      l.goal = still ? 0 : 1;
      let near: HTMLElement | null = null;
      let best = Infinity;
      for (const el of items()) {
        const cell = el.closest("li")!;
        const d = Math.abs(cell.offsetLeft + cell.offsetWidth / 2 - l.aim);
        if (d < best) [near, best] = [el, d];
      }
      name(near);
      run();
    },
    [name, run],
  );

  const rest = useCallback(() => {
    lens.current.goal = 0;
    name(null);
    run();
  }, [name, run]);

  /** Gives what is being carried to one icon. It swallows it and says what it did. */
  const give = useCallback(
    (el: HTMLElement | null) => {
      if (!el || !carried || !canTake(el)) return null;
      const can = abilities.get(el)!.current;
      const result = can.take(carried.thing);
      carry(null);
      lens.current.goal = 0;
      run();
      now.current = null;
      const answer = (text: unknown) => {
        clearTimeout(quiet.current);
        if (typeof text !== "string" || !el.isConnected) return say(null);
        say({ el, text, tone: "done" });
        quiet.current = window.setTimeout(() => {
          if (talk.current?.tone !== "done") return;
          talk.current = null;
          setSaid(null);
          if (now.current) name(now.current);
        }, 2400);
      };
      if (result instanceof Promise) result.then(answer, () => answer("That didn’t work"));
      else answer(result);
      if (!calm())
        el.animate([{ scale: "1 1" }, { scale: "1.14 0.84", offset: 0.24 }, { scale: "0.95 1.07", offset: 0.52 }, { scale: "1 1" }], {
          duration: 620,
          delay: 160,
          easing: "cubic-bezier(0.3, 0, 0.3, 1)",
        });
      return el;
    },
    [run, say, name],
  );

  useEffect(() => {
    const handle: Handle = {
      over: (x, y) => {
        const r = list.current?.getBoundingClientRect();
        const panel = root.current?.querySelector(".moon-dock-more")?.getBoundingClientRect();
        if (panel && x > panel.left - 6 && x < panel.right + 6 && y > panel.top - 6 && y < panel.bottom) {
          const at = inside().find((el) => {
            const b = el.getBoundingClientRect();
            return x > b.left && x < b.right && y > b.top && y < b.bottom;
          });
          lens.current.goal = 0;
          run();
          name(at ?? null);
          return true;
        }
        const near = !!r && x > r.left - 28 && x < r.right + 28 && y > r.top - r.height * 0.9 && y < r.bottom + 48;
        if (near) {
          follow(x);
          // held over the last tile for a moment, it opens
          const more = !!now.current?.matches("[data-more]");
          if (!more) clearTimeout(spring.current), (spring.current = 0);
          else if (!spring.current) spring.current = window.setTimeout(() => setOpen(true), 320);
        } else {
          clearTimeout(spring.current);
          spring.current = 0;
          if (now.current) rest();
        }
        return near;
      },
      leave: rest,
      give: () => give(now.current),
    };
    docks.add(handle);
    return () => void docks.delete(handle);
  }, [follow, rest, give, name, run]);
  const spring = useRef(0);

  // picked up by a press: the choice moves to the first icon that can take it
  useEffect(() => {
    if (holding?.by !== "press") return;
    [...inside(), ...items()].find((el) => canTake(el))?.focus({ preventScroll: true });
    const away = (e: PointerEvent) => {
      if (e.target instanceof Node && (root.current?.contains(e.target) || holding.from.contains(e.target))) return;
      carry(null);
    };
    window.addEventListener("pointerdown", away);
    return () => window.removeEventListener("pointerdown", away);
  }, [holding, open]);
  useEffect(() => {
    if (!holding) setOpen(false);
    if (now.current) name(now.current);
  }, [holding, name]);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const look = () => {
      const fits = Math.floor((el.clientWidth - 22) / FINGER);
      const gaps = all.length - apps;
      setRoom((el.clientWidth - 22 - gaps * 13) / FINGER >= apps ? Infinity : Math.max(2, fits));
    };
    look();
    const o = new ResizeObserver(look);
    o.observe(el);
    return () => o.disconnect();
  }, [all.length, apps]);
  useLayoutEffect(draw, [children, count, draw]);
  useEffect(() => {
    if (!tucked.length) setOpen(false);
  }, [tucked.length]);
  // the panel shuts when something else is pressed
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !(e.target instanceof Node && root.current?.contains(e.target)) && setOpen(false);
    window.addEventListener("pointerdown", away);
    return () => window.removeEventListener("pointerdown", away);
  }, [open]);

  /* ---- files from the computer ---- */
  const asThing = useRef(files);
  asThing.current = files;
  const takesFiles = !!files;
  useEffect(() => {
    if (!takesFiles) return;
    const has = (e: DragEvent) => [...(e.dataTransfer?.types ?? [])].includes("Files");
    const over = (e: DragEvent) => {
      if (!has(e) || !asThing.current || e.defaultPrevented) return;
      if (!carried) {
        const list = [...(e.dataTransfer?.items ?? [])].filter((i) => i.kind === "file").map((i) => ({ type: i.type }));
        carry({ thing: asThing.current(list.length ? list : [{ type: "" }]), label: "files", by: "files", from: document.body });
      }
      if (carried?.by !== "files") return;
      // a file let go anywhere else must not open in place of the page
      e.preventDefault();
      let mine = false;
      for (const d of docks) mine = d.over(e.clientX, e.clientY) || mine;
      if (e.dataTransfer) e.dataTransfer.dropEffect = mine && canTake(now.current) ? "copy" : "none";
    };
    const end = () => {
      if (carried?.by !== "files") return;
      carry(null);
      docks.forEach((d) => d.leave());
    };
    const drop = (e: DragEvent) => {
      if (carried?.by !== "files" || e.defaultPrevented) return;
      e.preventDefault();
      const list = [...(e.dataTransfer?.files ?? [])].map((file) => ({ type: file.type, file }));
      carried.thing = asThing.current?.(list);
      if (!give(now.current)) end();
    };
    const out = (e: DragEvent) => e.relatedTarget === null && end();
    window.addEventListener("dragenter", over);
    window.addEventListener("dragover", over);
    window.addEventListener("dragleave", out);
    window.addEventListener("drop", drop);
    return () => {
      window.removeEventListener("dragenter", over);
      window.removeEventListener("dragover", over);
      window.removeEventListener("dragleave", out);
      window.removeEventListener("drop", drop);
      end();
    };
  }, [takesFiles, give]);
  useLayoutEffect(draw, [said, draw]);
  useEffect(() => {
    const l = lens.current;
    return () => {
      cancelAnimationFrame(l.frame);
      l.frame = 0;
      clearTimeout(quiet.current);
    };
  }, []);

  const touch = useRef<{ x: number; moved: boolean } | null>(null);

  return (
    <div
      ref={root}
      data-slot="moon-dock"
      data-holding={holding ? "" : undefined}
      className={cn("moon-dock", className)}
      style={{ "--moon-dock-size": `${size}px`, "--moon-dock-count": count, ...style } as React.CSSProperties}
      {...props}
    >
      <div
        role="toolbar"
        aria-label={label}
        className="moon-dock-bar"
        onPointerMove={(e) => {
          if (e.pointerType === "touch") {
            if (!touch.current) return;
            if (Math.abs(e.clientX - touch.current.x) > 8) touch.current.moved = true;
          }
          if ((e.target as HTMLElement).closest(".moon-dock-more")) return;
          if (carried?.by !== "hand" && carried?.by !== "files") follow(e.clientX);
        }}
        onPointerLeave={(e) => e.pointerType !== "touch" && carried?.by !== "hand" && rest()}
        onPointerDown={(e) => {
          if (e.pointerType !== "touch") return;
          if ((e.target as HTMLElement).closest(".moon-dock-more")) return;
          touch.current = { x: e.clientX, moved: false };
          follow(e.clientX);
        }}
        onPointerUp={(e) => {
          if (e.pointerType !== "touch" || !touch.current) return;
          // slide along to read the names, and let go on the one you want
          if (touch.current?.moved) now.current?.click();
          touch.current = null;
          rest();
        }}
        onPointerCancel={() => {
          touch.current = null;
          rest();
        }}
        onFocus={(e) => {
          const el = (e.target as HTMLElement).closest<HTMLElement>(ITEM);
          if (!el?.matches(":focus-visible")) return;
          if (el.closest(".moon-dock-more")) return name(el);
          const r = el.closest("li")!;
          follow(list.current!.getBoundingClientRect().left + r.offsetLeft + r.offsetWidth / 2);
        }}
        onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && rest()}
        onKeyDown={(e) => {
          if (e.key === "Escape" && open && !carried) {
            setOpen(false);
            return items().at(-1)?.focus();
          }
          if (e.key === "Escape" && carried) {
            const { from } = carried;
            e.stopPropagation();
            carry(null);
            return from.focus();
          }
          const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
          const by = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 }[e.key];
          if (!by && e.key !== "Home" && e.key !== "End") return;
          const from = (e.target as HTMLElement).closest(".moon-dock-more") ? inside() : items();
          const row = from.filter((el) => !carried || canTake(el));
          const i = row.indexOf(document.activeElement as HTMLElement);
          if (!row.length) return;
          e.preventDefault();
          row[by ? (i + by + row.length) % row.length : e.key === "Home" ? 0 : row.length - 1].focus();
        }}
        onClickCapture={(e) => {
          if (!carried) return;
          // while something is being given, a press on an icon gives it
          e.preventDefault();
          e.stopPropagation();
          const { from } = carried;
          const el = (e.target as HTMLElement).closest<HTMLElement>(ITEM);
          if (el?.matches("[data-more]")) return setOpen(true);
          if (give(el)) from.focus({ preventScroll: true });
        }}
      >
        <span ref={tray} aria-hidden className="moon-dock-tray" />
        <ul ref={list} className="moon-dock-list">
          {shown}
          {!!tucked.length && (
            <DockItem
              label={moreLabel}
              data-more=""
              aria-haspopup="true"
              aria-expanded={open}
              count={tucked.reduce<number>((n, c) => n + ((isValidElement<DockItemProps>(c) && c.props.count) || 0), 0)}
              takes={(thing) => tucked.some((c) => isValidElement<DockItemProps>(c) && c.props.takes?.(thing)) && moreLabel}
              onClick={() => setOpen(!open)}
            >
              <span className="moon-dock-little">
                {tucked.slice(0, 4).map((c, i) => (
                  <span key={i}>{isValidElement<DockItemProps>(c) ? c.props.children : null}</span>
                ))}
              </span>
            </DockItem>
          )}
        </ul>
        {open && (
          <TuckedContext value>
            <ul
              className="moon-dock-more"
              onClick={(e) => (e.target as HTMLElement).closest(ITEM) && setOpen(false)}
              onBlur={(e) => !carried && e.relatedTarget && !root.current?.contains(e.relatedTarget) && setOpen(false)}
            >
              {tucked}
            </ul>
          </TuckedContext>
        )}
        <span ref={tag} aria-hidden data-tone={said?.tone} data-open={said ? "" : undefined} className="moon-dock-tag">
          {said?.tone === "done" && (
            <svg viewBox="0 0 16 16" className="moon-dock-tick">
              <path pathLength="1" d="M3.4 8.6 6.5 11.8 12.8 4.4" />
            </svg>
          )}
          {said?.text}
        </span>
      </div>
      <span role="status" className="sr-only">
        {said?.tone === "done" ? said.text : holding?.by === "press" ? `Carrying ${holding.label}. Choose where it goes, or press Escape to put it back.` : ""}
      </span>
    </div>
  );
}

export type DockItemProps = Omit<React.ComponentProps<"button">, "children" | "onClick"> & {
  label: string;
  /** The picture. Any element that fills its box: an svg, an img, an icon on a coloured tile. */
  children: React.ReactNode;
  /** Makes it a link. */
  href?: string;
  onClick?: (event: React.MouseEvent<HTMLElement>) => void;
  /** It is open: a dot under the icon. */
  active?: boolean;
  /** Something waiting there. */
  count?: number;
  /** What the picture itself says, such as “Wed 30” on a calendar, for those who can’t see it. */
  detail?: string;
  /** What it would do with a thing, in a few words, such as “Send in a message”. Return nothing if it can’t take it. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  takes?: (thing: any) => string | false | null | undefined;
  /** Does it. Return what to say afterwards, or a promise of it. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onTake?: (thing: any) => string | void | Promise<string | void>;
};

/** One app in the dock: a button, or a link if it has an `href`. */
export function DockItem({ label, children, href, active, count, detail, takes, onTake, className, ref, ...props }: DockItemProps) {
  const own = useRef<HTMLElement | null>(null);
  const holding = useCarried();
  const can = useRef<Can>({ label, says: () => null, take: () => undefined });
  const says = (thing: unknown) => takes?.(thing) || null;
  useLayoutEffect(() => {
    can.current = { label, says, take: (thing) => onTake?.(thing) };
    if (own.current) abilities.set(own.current, can);
  });
  const offer = holding ? says(holding.thing) : null;
  const tucked = useContext(TuckedContext);
  const named = detail ? `${label}, ${detail}` : label;
  const spoken = offer ? `${offer}: ${named}` : count ? `${named}, ${count} waiting` : named;
  const shared = {
    "data-slot": "moon-dock-item",
    "data-active": active ? "" : undefined,
    "data-offer": holding ? (offer ? "yes" : "no") : undefined,
    "aria-label": spoken,
    "aria-disabled": holding && !offer ? true : undefined,
    className: cn("moon-dock-item", className),
    children: (
      <>
        <span aria-hidden className="moon-dock-face">{children}</span>
        {!!count && (
          <span aria-hidden className="moon-dock-count">
            {count > 99 ? "99+" : count}
          </span>
        )}
        {tucked && (
          <span aria-hidden className="moon-dock-under">
            {label}
          </span>
        )}
      </>
    ),
  };
  const hold = (el: HTMLElement | null) => {
    own.current = el;
    if (typeof ref === "function") ref(el as HTMLButtonElement);
    else if (ref) ref.current = el as HTMLButtonElement;
  };
  return (
    <li className="moon-dock-cell">
      {href !== undefined ? (
        <a ref={hold} href={href} draggable={false} {...(props as unknown as React.ComponentProps<"a">)} {...shared} />
      ) : (
        <button ref={hold} type="button" {...props} {...shared} />
      )}
    </li>
  );
}

/** A thin line between two groups of icons. */
export function DockGap() {
  return <li aria-hidden data-slot="moon-dock-gap" className="moon-dock-gap" />;
}

/* ---- the thing you carry ---- */

export type DockCarryProps = Omit<React.ComponentProps<"button">, "onClick"> & {
  /** Your own object. It is what `takes` and `onTake` are given. */
  thing: unknown;
  /** Its name, such as “Cover.pdf”, said while it is being carried. If there are no words in it, give it an aria-label too. */
  label: string;
};

/** Anything that can be carried to the dock: drag it, or press it and then choose an icon. */
export function DockCarry({ thing, label, className, children, ...props }: DockCarryProps) {
  const holding = useCarried();
  const [away, setAway] = useState(false);
  const own = useRef<HTMLButtonElement>(null);
  const dragged = useRef(false);
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);
  const pressed = holding?.by === "press" && holding.from === own.current;

  const begin = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 || carried) return;
    dragged.current = false;
    const el = e.currentTarget;
    const finger = e.pointerType === "touch";
    const id = e.pointerId;
    const start = { x: e.clientX, y: e.clientY };
    let ghost: HTMLElement | null = null;
    let grab = { x: 0, y: 0 };
    let at = { ...start };
    let lean = 0;
    let past = start.x;
    let frame = 0;
    let timer = 0;

    const sway = () => {
      lean += (clamp((at.x - past) * 0.9, -9, 9) - lean) * 0.14;
      past = at.x;
      ghost?.style.setProperty("--moon-dock-lean", `${lean.toFixed(2)}deg`);
      frame = requestAnimationFrame(sway);
    };
    const lift = () => {
      const r = el.getBoundingClientRect();
      grab = { x: start.x - r.left, y: start.y - r.top };
      ghost = document.createElement("div");
      ghost.className = `moon-dock-ghost ${el.closest(".dark, .light")?.classList.contains("dark") ? "dark" : "light"}`;
      const copy = el.cloneNode(true) as HTMLElement;
      copy.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
      copy.removeAttribute("id");
      ghost.append(copy);
      Object.assign(ghost.style, { width: `${r.width}px`, height: `${r.height}px`, transformOrigin: `${grab.x}px ${grab.y}px` });
      document.body.append(ghost);
      dragged.current = true;
      setAway(true);
      carry({ thing, label, by: "hand", from: el });
      put();
      requestAnimationFrame(() => ghost?.toggleAttribute("data-up", true));
      if (!calm()) frame = requestAnimationFrame(sway);
    };
    const put = () => {
      if (!ghost) return;
      ghost.style.translate = `${at.x - grab.x}px ${at.y - grab.y}px`;
      let over = false;
      for (const d of docks) over = d.over(at.x, at.y) || over;
      ghost.toggleAttribute("data-over", over);
    };
    const move = (m: PointerEvent) => {
      if (m.pointerId !== id) return;
      at = { x: m.clientX, y: m.clientY };
      const far = Math.hypot(at.x - start.x, at.y - start.y);
      if (ghost) put();
      else if (finger && far > 9) end();
      else if (!finger && far > 4) lift();
    };
    /** The page must not scroll under a finger that is carrying something. */
    const hold = (t: TouchEvent) => ghost && t.preventDefault();
    const end = () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", back);
      window.removeEventListener("keydown", key);
      window.removeEventListener("touchmove", hold);
      stop.current = null;
    };
    const finish = (to: DOMRect, into: boolean) => {
      const g = ghost;
      ghost = null;
      if (!g) return;
      const done = () => {
        g.remove();
        setAway(false);
      };
      if (calm()) return done();
      const x = into ? to.left + to.width / 2 - grab.x : to.left;
      const y = into ? to.top + to.height / 2 - grab.y : to.top;
      g.animate(into ? { translate: `${x}px ${y}px`, scale: "0.12", opacity: [1, 1, 0], rotate: "0deg" } : { translate: `${x}px ${y}px`, scale: "1", rotate: "0deg" }, {
        duration: into ? 260 : 460,
        easing: into ? "cubic-bezier(0.5, 0, 0.2, 1)" : "cubic-bezier(0.2, 0.8, 0.12, 1)",
        fill: "forwards",
      }).finished.then(done, done);
    };
    const back = () => {
      end();
      if (!ghost) return;
      docks.forEach((d) => d.leave());
      carry(null);
      finish(el.getBoundingClientRect(), false);
    };
    const up = (m: PointerEvent) => {
      if (m.pointerId !== id) return;
      if (!ghost) return end();
      let into: HTMLElement | null = null;
      for (const d of docks) into ??= d.give();
      if (!into) return back();
      end();
      finish(into.getBoundingClientRect(), true);
    };
    const key = (k: KeyboardEvent) => {
      if (k.key !== "Escape" || !ghost) return;
      k.preventDefault();
      back();
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", back);
    window.addEventListener("keydown", key);
    window.addEventListener("touchmove", hold, { passive: false });
    if (finger) timer = window.setTimeout(lift, 190);
    stop.current = () => {
      end();
      ghost?.remove();
      if (carried?.from === el) carry(null);
    };
  };

  return (
    <button
      ref={own}
      type="button"
      data-slot="moon-dock-carry"
      data-away={away ? "" : undefined}
      data-up={pressed ? "" : undefined}
      aria-description="Press to pick it up, then choose where it goes."
      aria-pressed={pressed}
      className={cn("moon-dock-carry", className)}
      onPointerDown={begin}
      onDragStart={(e) => e.preventDefault()}
      onContextMenu={(e) => dragged.current && e.preventDefault()}
      onClick={(e) => {
        if (dragged.current) {
          dragged.current = false;
          return;
        }
        carry(pressed ? null : { thing, label, by: "press", from: e.currentTarget });
      }}
      {...props}
    >
      {children}
    </button>
  );
}

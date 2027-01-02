"use client";

import { Maximize2, Minimize2, X } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useKeepFocus } from "./keep-focus";
import { makeRoom, stack } from "./make-room";
import "./moonlit.css";
import "./window.css";

/*
 * Window: put one down, and the others make room.
 *
 * Everywhere else windows lie on top of one another, and the one you need is under the one you have. Here nothing ever
 * covers anything. Take a window by its title and throw it. The place it is going to is drawn ahead of it, from how
 * fast and which way your hand is moving: a half, a quarter, the whole of the room, or just here. What lies there has
 * moved over before it arrives, by as little as will do, and goes back if you change your mind. Let go when the drawing
 * is right. It can't end up half out of sight, and beside a window that already has one side it takes exactly what is
 * left. Take the edge between two of them and both change at once.
 *
 * They're drawn as papers: an edge in ink, and the shade each throws is a few level lines. In your hand one is in the
 * live colour, and its shade is further off.
 */

export type WindowPlace = { x: number; y: number; width: number; height: number };
type Zone = "left" | "right" | "top" | "bottom" | "full" | "top-left" | "top-right" | "bottom-left" | "bottom-right";
const NAMES: Record<Zone, string> = { left: "Left side", right: "Right side", top: "Top half", bottom: "Bottom half", full: "The whole room", "top-left": "Top left", "top-right": "Top right", "bottom-left": "Bottom left", "bottom-right": "Bottom right" };

const GAP = 8;
/** This near an edge, or thrown to it, it takes that side. */
const NEAR = 26;
const LEAST = { width: 200, height: 130 };
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v: number, a: number, b: number) => (a > b ? a : Math.min(b, Math.max(a, v)));
/** Where one comes to rest is on whole pixels, or everything on it is smeared over two of them. What was between two of them stays as it was. */
const whole = ({ x, y, width, height }: WindowPlace): WindowPlace => {
  const [left, top] = [Math.round(x), Math.round(y)];
  return { x: left, y: top, width: Math.round(x + width) - left, height: Math.round(y + height) - top };
};

type Held = {
  zone: Zone | null;
  place: () => WindowPlace;
  settle: () => void;
  /** Where it lies when nobody needs the room, and as large as it wants to be. */
  home: () => WindowPlace;
  /** Moves over. To stay there, or only for as long as something is held over its place. */
  go: (to: WindowPlace, how: { stay?: boolean; now?: boolean }) => void;
};
/** Where the room is divided, from 0 to 1: left from right, and top from bottom on each side. */
type Split = { x: number; left: number; right: number };
type Room = {
  el: React.RefObject<HTMLDivElement | null>;
  all: React.RefObject<Map<string, Held>>;
  split: React.RefObject<Split>;
  /** A window has taken a side, or given one up. */
  mark: () => void;
  top: string[];
  raise: (id: string) => void;
  /** Draws the landing place, or takes the drawing away. */
  draw: (place: WindowPlace | null, says?: string) => void;
  /** Everything else makes room for one window at a place, or goes back to where it was. Gives back where that one goes itself: in a narrow room that is its turn in the pile. */
  spread: (id: string, place: WindowPlace | null, how?: { stay?: boolean; now?: boolean }) => WindowPlace | null;
  /** The same sum, without anything moving. */
  fits: (id: string, place: WindowPlace) => boolean;
  /** They have all been put down once. */
  ready: React.RefObject<boolean>;
};
const RoomContext = createContext<Room | null>(null);

export type WindowRoomProps = React.ComponentProps<"div"> & {
  /** They may cover each other, as windows do elsewhere. */
  overlap?: boolean;
};
/** The room the windows are in. Give it a size. */
export function WindowRoom({ overlap, className, children, ...props }: WindowRoomProps) {
  const el = useRef<HTMLDivElement>(null);
  const ghost = useRef<HTMLDivElement>(null);
  const all = useRef(new Map<string, Held>());
  const split = useRef<Split>({ x: 0.5, left: 0.5, right: 0.5 });
  const [, redraw] = useState(0);
  const mark = useCallback(() => redraw((n) => n + 1), []);
  const [top, setTop] = useState<string[]>([]);
  const [says, setSays] = useState("");
  const raise = useCallback((id: string) => setTop((t) => (t[t.length - 1] === id ? t : [...t.filter((x) => x !== id), id])), []);
  const draw = useCallback((p: WindowPlace | null, words = "") => {
    const g = ghost.current;
    if (!g) return;
    if (!p) return void delete g.dataset.on;
    const first = g.dataset.on === undefined;
    // it appears where it belongs, and after that it slides
    if (first) g.style.transition = "none";
    Object.assign(g.style, { translate: `${p.x}px ${p.y}px`, width: `${p.width}px`, height: `${p.height}px` });
    if (first) {
      void g.offsetWidth;
      g.style.transition = "";
    }
    g.dataset.on = "";
    setSays(words);
  }, []);
  const sum = useCallback(
    (id: string, place: WindowPlace | null) => {
      const r = el.current;
      const others = [...all.current].filter(([k]) => k !== id);
      if (!r || overlap || !others.length) return { places: null, others, fits: true };
      const size = { width: r.clientWidth, height: r.clientHeight, gap: GAP, least: LEAST };
      // one that fills the room has all of it
      if (place && place.width >= size.width - 2 * GAP - 1 && place.height >= size.height - 2 * GAP - 1) return { places: null, others, fits: true };
      // in a room too narrow for two abreast nobody has a side, and they stand one under another in the order they were in
      const narrow = size.width < 520;
      const held = narrow ? [] : others.filter(([, h]) => h.zone).map(([, h]) => h.place());
      const loose = others.filter(([, h]) => narrow || !h.zone).map(([k, h]) => [k, h.zone ? h.place() : h.home(), h.place()] as [string, WindowPlace, WindowPlace]);
      let places = makeRoom(size, place ? [place, ...held] : held, loose);
      if (!places && narrow) places = stack(size, place ? [[id, place], ...loose] : loose);
      return { places, others: loose.map(([k]) => [k, all.current.get(k)!] as const), fits: !!places };
    },
    [overlap],
  );
  const fits = useCallback((id: string, place: WindowPlace) => sum(id, place).fits, [sum]);
  const spread = useCallback(
    (id: string, place: WindowPlace | null, how: { stay?: boolean; now?: boolean } = {}) => {
      const { places, others } = sum(id, place);
      // if they can't all have a place, each is left where it was
      if (!overlap) others.forEach(([k, h]) => h.go(places?.get(k) ?? (h.zone ? h.place() : h.home()), { ...how, stay: how.stay && !!places }));
      return places?.get(id) ?? place;
    },
    [sum, overlap],
  );
  const ready = useRef(false);
  const room = useMemo(() => ({ el, all, split, mark, top, raise, draw, spread, fits, ready }), [mark, top, raise, draw, spread, fits]);
  // when they're first put down, and whenever the room changes size
  useLayoutEffect(() => {
    const r = el.current;
    if (!r || overlap) return;
    const lay = () => void spread("", null, { now: true });
    lay();
    ready.current = true;
    const o = new ResizeObserver(lay);
    o.observe(r);
    return () => o.disconnect();
  }, [spread, overlap]);
  // a window that is shut hands the keyboard to the one now in front
  const keep = useKeepFocus<HTMLDivElement>((r) => r.querySelector<HTMLElement>("[data-front] .moon-window-title"), el);
  return (
    <RoomContext value={room}>
      <div ref={keep} data-slot="moon-room" data-overlap={overlap ? "" : undefined} className={cn("moon-room", className)} {...props}>
        {children}
        <Edges />
        <div ref={ghost} aria-hidden className="moon-room-landing">
          <span>{says}</span>
        </div>
      </div>
    </RoomContext>
  );
}

/** The edges between windows that share the room. There when there is something on both sides. */
function Edges() {
  const { el, all, split, mark, spread } = useContext(RoomContext)!;
  const held = [...all.current.values()].map((h) => h.zone);
  const has = (...z: Zone[]) => held.some((h) => h && z.includes(h));
  const W = (el.current?.clientWidth ?? 0) - 2 * GAP;
  const H = (el.current?.clientHeight ?? 0) - 2 * GAP;
  if (W < 520 - 2 * GAP) return null;
  const { x, left, right } = split.current;
  const across = clamp((W - GAP) * x, LEAST.width, W - GAP - LEAST.width);
  const down = (at: number) => GAP + clamp((H - GAP) * at, LEAST.height, H - GAP - LEAST.height);
  const edges = [
    has("left", "top-left", "bottom-left") && has("right", "top-right", "bottom-right") && { part: "x" as const, name: "The edge between left and right", style: { left: GAP + across, top: GAP, width: GAP, height: H }, now: x },
    has("top-left") && has("bottom-left") && { part: "left" as const, name: "The edge between top left and bottom left", style: { left: GAP, top: down(left), width: across, height: GAP }, now: left },
    has("top-right") && has("bottom-right") && { part: "right" as const, name: "The edge between top right and bottom right", style: { left: 2 * GAP + across, top: down(right), width: W - GAP - across, height: GAP }, now: right },
  ].filter((e) => !!e);
  const set = (part: keyof Split, to: number) => {
    const room = part === "x" ? W - GAP : H - GAP;
    const least = (part === "x" ? LEAST.width : LEAST.height) / room;
    split.current = { ...split.current, [part]: clamp(to, least, 1 - least) };
    all.current.forEach((h) => h.settle());
    spread("", null, { stay: true });
    mark();
  };
  return edges.map((e) => (
    <div
      key={e.part}
      role="separator"
      tabIndex={0}
      aria-label={e.name}
      aria-orientation={e.part === "x" ? "vertical" : "horizontal"}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(e.now * 100)}
      data-part={e.part}
      data-slot="moon-room-edge"
      className="moon-room-edge"
      style={e.style}
      onDoubleClick={() => set(e.part, 0.5)}
      onKeyDown={(k) => {
        const [less, more] = e.part === "x" ? ["ArrowLeft", "ArrowRight"] : ["ArrowUp", "ArrowDown"];
        const by = k.key === less ? -1 : k.key === more ? 1 : 0;
        if (!by && k.key !== "Enter") return;
        k.preventDefault();
        set(e.part, by ? split.current[e.part] + by * 0.03 : 0.5);
      }}
      onPointerDown={(p) => {
        if (p.button !== 0) return;
        p.preventDefault();
        const at = p.currentTarget;
        at.setPointerCapture(p.pointerId);
        at.toggleAttribute("data-held", true);
        const start = split.current[e.part];
        const from = e.part === "x" ? p.clientX : p.clientY;
        const move = (m: PointerEvent) => set(e.part, start + ((e.part === "x" ? m.clientX : m.clientY) - from) / (e.part === "x" ? W - GAP : H - GAP));
        const end = () => {
          at.toggleAttribute("data-held", false);
          at.removeEventListener("pointermove", move);
          at.removeEventListener("pointerup", end);
          at.removeEventListener("pointercancel", end);
        };
        at.addEventListener("pointermove", move);
        at.addEventListener("pointerup", end);
        at.addEventListener("pointercancel", end);
      }}
    />
  ));
}

export type WindowProps = Omit<React.ComponentProps<"section">, "title"> & {
  title: string;
  icon?: React.ReactNode;
  /** Where it is to begin with, in px from the top left of the room. */
  defaultPlace: WindowPlace;
  /** Begin on one side, or in one corner, instead. */
  defaultZone?: Zone;
  /** After it has come to rest. */
  onPlaceChange?: (place: WindowPlace) => void;
  /** Gives it a cross. */
  onClose?: () => void;
};

/** One window. Drag it by its title; pull its corner to make it larger. */
export function Window({ title, icon, defaultPlace, defaultZone, onPlaceChange, onClose, className, children, ...props }: WindowProps) {
  const room = useContext(RoomContext);
  if (!room) throw new Error("Put Window inside WindowRoom.");
  const { el: roomEl, all, split, mark, top, raise, draw, spread, fits, ready } = room;
  const id = useId();
  const box = useRef<HTMLElement>(null);
  const [zone, setZone] = useState<Zone | null>(defaultZone ?? null);
  const at = useRef<WindowPlace>({ ...defaultPlace });
  /** The size it had before it took a side, to go back to. */
  const free = useRef<WindowPlace>({ ...defaultPlace });
  const goal = useRef<WindowPlace>({ ...defaultPlace });
  /** Where it lies when nobody needs the room. */
  const home = useRef<WindowPlace>({ ...defaultPlace });
  const v = useRef([0, 0, 0, 0]);
  const loop = useRef(0);
  const side = useRef(zone);
  side.current = zone;
  const told = useRef(onPlaceChange);
  told.current = onPlaceChange;

  const put = useCallback((p: WindowPlace) => {
    at.current = p;
    if (box.current) Object.assign(box.current.style, { translate: `${p.x.toFixed(1)}px ${p.y.toFixed(1)}px`, width: `${p.width.toFixed(1)}px`, height: `${p.height.toFixed(1)}px` });
  }, []);
  const size = useCallback(() => ({ w: roomEl.current?.clientWidth ?? 800, h: roomEl.current?.clientHeight ?? 500 }), [roomEl]);

  /** What a side or a corner comes to, now: as much as the edge between them leaves it. */
  const placeOf = useCallback(
    (asked: Zone): WindowPlace => {
      const { w, h } = size();
      // too narrow for two abreast: they stand one over the other
      const z: Zone = w >= 520 || asked === "full" ? asked : asked === "left" || asked === "top" || asked === "top-left" ? "top" : "bottom";
      const W = w - 2 * GAP;
      const H = h - 2 * GAP;
      if (z === "full") return { x: GAP, y: GAP, width: W, height: H };
      const [l, r] = [z.includes("left"), z.includes("right")];
      const parts = split.current;
      const across = clamp((W - GAP) * parts.x, LEAST.width, W - GAP - LEAST.width);
      const width = l ? across : r ? W - GAP - across : W;
      const down = clamp((H - GAP) * (l ? parts.left : r ? parts.right : 0.5), LEAST.height, H - GAP - LEAST.height);
      const height = z.includes("top") ? down : z.includes("bottom") ? H - GAP - down : H;
      return { x: r ? GAP + W - width : GAP, y: z.includes("bottom") ? GAP + H - height : GAP, width, height };
    },
    [split, size],
  );
  /** Wholly in the room, and no larger than it. */
  const within = useCallback(
    (p: WindowPlace): WindowPlace => {
      const { w, h } = size();
      const width = clamp(p.width, Math.min(LEAST.width, w - 2 * GAP), w - 2 * GAP);
      const height = clamp(p.height, Math.min(LEAST.height, h - 2 * GAP), h - 2 * GAP);
      return { width, height, x: clamp(p.x, GAP, w - GAP - width), y: clamp(p.y, GAP, h - GAP - height) };
    },
    [size],
  );

  const halt = useCallback(() => {
    cancelAnimationFrame(loop.current);
    loop.current = 0;
    v.current = [0, 0, 0, 0];
  }, []);
  const glide = useCallback(
    (place: WindowPlace, speed?: [number, number]) => {
      goal.current = whole(place);
      const end = () => {
        halt();
        put({ ...goal.current });
        told.current?.(goal.current);
      };
      if (calm()) return end();
      if (speed) v.current = [speed[0], speed[1], 0, 0];
      // one that is on its way already goes on at the speed it has, to its new end
      if (loop.current) return;
      let last = performance.now();
      const keys = ["x", "y", "width", "height"] as const;
      const step = (t: number) => {
        const p = { ...at.current };
        const to = goal.current;
        let far = 0;
        for (let left = Math.min(0.032, (t - last) / 1000); left > 0; left -= 0.004) {
          const h = Math.min(left, 0.004);
          keys.forEach((k, i) => {
            v.current[i] += (-170 * (p[k] - to[k]) - 25.5 * v.current[i]) * h;
            p[k] += v.current[i] * h;
          });
        }
        last = t;
        keys.forEach((k, i) => (far = Math.max(far, Math.abs(p[k] - to[k]), Math.abs(v.current[i]) / 30)));
        if (far < 0.4) return end();
        put(p);
        loop.current = requestAnimationFrame(step);
      };
      loop.current = requestAnimationFrame(step);
    },
    [put, halt],
  );
  useEffect(() => halt, [halt]);

  useLayoutEffect(() => {
    const known = all.current;
    known.set(id, {
      get zone() {
        return side.current;
      },
      place: () => goal.current,
      settle: () => {
        if (!side.current) return;
        halt();
        goal.current = whole(placeOf(side.current));
        put({ ...goal.current });
      },
      home: () => within(home.current),
      go: (asked, { stay, now }) => {
        const to = whole(asked);
        // what it was pushed to is its place from now on. How large it wants to be is not forgotten
        if (stay) home.current = { ...home.current, x: to.x, y: to.y };
        const g = goal.current;
        if (Math.abs(g.x - to.x) + Math.abs(g.y - to.y) + Math.abs(g.width - to.width) + Math.abs(g.height - to.height) < 0.5) return;
        if (!now) return glide(to);
        halt();
        goal.current = to;
        put({ ...to });
      },
    });
    mark();
    raise(id);
    const look = () => {
      halt();
      const p = whole(side.current ? placeOf(side.current) : within(goal.current));
      goal.current = p;
      put({ ...p });
    };
    look();
    const o = new ResizeObserver(look);
    if (roomEl.current) o.observe(roomEl.current);
    // one that comes later is made room for, and when it's gone the rest may have it back
    if (ready.current) spread(id, goal.current, { stay: true });
    return () => {
      known.delete(id);
      o.disconnect();
      mark();
      if (roomEl.current) spread("", null);
    };
  }, [all, id, raise, placeOf, within, put, roomEl, mark, glide, halt, spread, ready]);
  useEffect(mark, [zone, mark]);
  // the room may be found only after the first window in it
  useEffect(() => {
    const p = whole(side.current ? placeOf(side.current) : within(goal.current));
    goal.current = p;
    put({ ...p });
  }, [placeOf, within, put]);

  /** A side is shared, top and bottom, if that is the only way for the rest to have a place as well. */
  const share = (z: Zone): Zone => {
    const half = ({ left: "top-left", right: "top-right", top: "top-left", bottom: "bottom-left" } as Partial<Record<Zone, Zone>>)[z];
    return half && size().w >= 520 && !fits(id, placeOf(z)) && fits(id, placeOf(half)) ? half : z;
  };
  const rest = (p: WindowPlace, speed?: [number, number]) => {
    const mine = spread(id, p, { stay: true }) ?? p;
    home.current = { ...p, x: mine.x, y: mine.y };
    glide(mine, speed);
  };
  const take = (asked: Zone | null, speed?: [number, number]) => {
    const z = asked && share(asked);
    if (z && !side.current) free.current = { ...at.current, width: goal.current.width, height: goal.current.height };
    side.current = z;
    setZone(z);
    if (!z) return rest(within(free.current), speed);
    const to = placeOf(z);
    glide(to, speed);
    spread(id, to, { stay: true });
  };

  /** Where this point is heading for: a side, a corner, the whole room, or nowhere special. */
  const zoneAt = (x: number, y: number): Zone | null => {
    const { w, h } = size();
    const narrow = w < 520;
    const l = x < NEAR, r = x > w - NEAR, t = y < NEAR, b = y > h - NEAR;
    if (!narrow) {
      if ((l && y < h * 0.24) || (t && x < w * 0.16)) return "top-left";
      if ((r && y < h * 0.24) || (t && x > w * 0.84)) return "top-right";
      if ((l && y > h * 0.76) || (b && x < w * 0.16)) return "bottom-left";
      if ((r && y > h * 0.76) || (b && x > w * 0.84)) return "bottom-right";
      if (l) return "left";
      if (r) return "right";
    }
    if (t) return narrow ? "top" : "full";
    if (b) return "bottom";
    return null;
  };

  const grab = (e: React.PointerEvent<HTMLElement>) => {
    if (e.button !== 0 || (e.target as Element).closest("button")) return;
    const el = e.currentTarget;
    const win = box.current!;
    const o = roomEl.current!.getBoundingClientRect();
    const start = { x: e.clientX, y: e.clientY };
    let hold = { x: e.clientX - o.left - at.current.x, y: e.clientY - o.top - at.current.y };
    let speed = { x: 0, y: 0 };
    let last = { t: e.timeStamp, x: e.clientX, y: e.clientY };
    let moved = false;
    let landing: Zone | null = null;
    let still = 0;
    const show = () => {
      // where the hand would be in a moment, at this speed
      const px = last.x - o.left;
      const py = last.y - o.top;
      const [fx, fy] = [px + clamp(speed.x * 0.2, -420, 420), py + clamp(speed.y * 0.2, -300, 300)];
      const asked = zoneAt(px, py) ?? (Math.hypot(speed.x, speed.y) > 560 ? zoneAt(fx, fy) : null);
      landing = asked && share(asked);
      const rest = landing ? placeOf(landing) : within({ ...at.current, x: at.current.x + speed.x * 0.09, y: at.current.y + speed.y * 0.09 });
      // what lies there moves over before it arrives
      const mine = spread(id, rest) ?? rest;
      const away = Math.hypot(mine.x - at.current.x, mine.y - at.current.y);
      if (landing) draw(rest, NAMES[landing]);
      else if (away > 14) draw(mine);
      else draw(null);
    };
    const move = (m: PointerEvent) => {
      if (m.pointerId !== e.pointerId) return;
      if (!moved) {
        if (Math.hypot(m.clientX - start.x, m.clientY - start.y) < 4) return;
        moved = true;
        halt();
        if (m.isTrusted) el.setPointerCapture(e.pointerId);
        win.toggleAttribute("data-held", true);
        if (side.current) {
          // off the side it had, and back to its own size, still under the hand
          const share = hold.x / at.current.width;
          const p = { ...at.current, width: free.current.width, height: free.current.height };
          hold = { x: clamp(share * p.width, 40, p.width - 60), y: Math.min(hold.y, 30) };
          goal.current = p;
          side.current = null;
          setZone(null);
          put(p);
        } else if (goal.current.width < home.current.width || goal.current.height < home.current.height) {
          // one that was made smaller to let the others in is its own size again once it's picked up
          const p = { ...at.current, width: home.current.width, height: home.current.height };
          hold = { x: clamp((hold.x / at.current.width) * p.width, 40, p.width - 60), y: Math.min(hold.y, 30) };
          goal.current = p;
          put(p);
        }
      }
      const dt = Math.max(1, m.timeStamp - last.t) / 1000;
      const ease = 1 - Math.exp(-dt / 0.045);
      speed = { x: speed.x + ((m.clientX - last.x) / dt - speed.x) * ease, y: speed.y + ((m.clientY - last.y) / dt - speed.y) * ease };
      last = { t: m.timeStamp, x: m.clientX, y: m.clientY };
      const p = { ...at.current, x: m.clientX - o.left - hold.x, y: m.clientY - o.top - hold.y };
      put(p);
      show();
      // a hand that stops isn’t throwing any more
      clearTimeout(still);
      still = window.setTimeout(() => ((speed = { x: 0, y: 0 }), show()), 70);
    };
    const drop = (m: PointerEvent) => {
      if (m.pointerId !== e.pointerId) return;
      clearTimeout(still);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", drop);
      window.removeEventListener("pointercancel", drop);
      win.toggleAttribute("data-held", false);
      draw(null);
      if (!moved) return;
      const v0: [number, number] = [clamp(speed.x, -2400, 2400), clamp(speed.y, -2400, 2400)];
      if (landing) {
        free.current = { ...within({ ...at.current }), width: goal.current.width, height: goal.current.height };
        side.current = landing;
        setZone(landing);
        const to = placeOf(landing);
        glide(to, v0);
        spread(id, to, { stay: true });
      } else {
        const to = within({ ...at.current, x: at.current.x + v0[0] * 0.09, y: at.current.y + v0[1] * 0.09 });
        free.current = to;
        rest(to, v0);
      }
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", drop);
    window.addEventListener("pointercancel", drop);
  };
  const pull = (e: React.PointerEvent<HTMLElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    halt();
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    const from = { ...at.current };
    const move = (m: PointerEvent) => {
      const { w, h } = size();
      const p = { ...from, width: clamp(from.width + m.clientX - e.clientX, LEAST.width, w - GAP - from.x), height: clamp(from.height + m.clientY - e.clientY, LEAST.height, h - GAP - from.y) };
      goal.current = p;
      free.current = p;
      home.current = p;
      put(p);
      spread(id, p);
    };
    const drop = () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", drop);
      el.removeEventListener("pointercancel", drop);
      side.current = null;
      setZone(null);
      spread(id, goal.current, { stay: true });
      told.current?.(at.current);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", drop);
    el.addEventListener("pointercancel", drop);
  };
  const key = (e: React.KeyboardEvent) => {
    if (e.target !== e.currentTarget) return;
    const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (by && e.altKey) take({ ArrowLeft: "left", ArrowRight: "right", ArrowUp: "full", ArrowDown: "bottom" }[e.key] as Zone);
    else if (by) {
      const p = { ...goal.current };
      if (e.shiftKey) {
        p.width += by[0] * 24;
        p.height += by[1] * 24;
      } else {
        p.x += by[0] * 24;
        p.y += by[1] * 24;
      }
      side.current = null;
      setZone(null);
      free.current = within(p);
      rest(free.current);
    } else if (e.key === "Enter") take(zone === "full" ? null : "full");
    else return;
    e.preventDefault();
  };

  const body = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  useEffect(() => {
    const el = body.current;
    if (!el) return;
    const o = new ResizeObserver(() => setMore(el.scrollHeight > el.clientHeight + 1));
    o.observe(el);
    return () => o.disconnect();
  }, []);
  const name = `${id}-name`;
  return (
    <section
      ref={box}
      aria-labelledby={name}
      data-slot="moon-window"
      data-front={top[top.length - 1] === id ? "" : undefined}
      className={cn("moon-window", className)}
      style={{ zIndex: 1 + top.indexOf(id) }}
      onPointerDownCapture={() => raise(id)}
      onFocusCapture={() => raise(id)}
      {...props}
    >
      <header className="moon-window-bar" onPointerDown={grab} onDoubleClick={(e) => !(e.target as Element).closest("button") && take(zone === "full" ? null : "full")}>
        <div
          role="group"
          tabIndex={0}
          aria-roledescription="window title"
          aria-labelledby={name}
          aria-description="Arrow keys move it, with Shift they change its size, with Alt they send it to a side. Enter fills the room."
          className="moon-window-title"
          onKeyDown={key}
        >
          {icon}
          <span id={name}>{title}</span>
        </div>
        <button type="button" aria-label={zone === "full" ? `Make ${title} smaller` : `Fill the room with ${title}`} className="moon-window-button moon-target" onClick={() => take(zone === "full" ? null : "full")}>
          {zone === "full" ? <Minimize2 aria-hidden /> : <Maximize2 aria-hidden />}
        </button>
        {onClose && (
          <button type="button" aria-label={`Close ${title}`} className="moon-window-button moon-target" onClick={onClose}>
            <X aria-hidden />
          </button>
        )}
      </header>
      {/* when there is more than can be seen, the keyboard has to be able to scroll it */}
      <div ref={body} tabIndex={more ? 0 : undefined} role={more ? "group" : undefined} aria-labelledby={more ? name : undefined} className="moon-window-body">
        {children}
      </div>
      <span aria-hidden className="moon-window-corner" onPointerDown={pull} />
      <span role="status" className="sr-only">
        {zone ? NAMES[zone] : ""}
      </span>
    </section>
  );
}

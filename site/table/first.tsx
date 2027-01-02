"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowRight, Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/registry/moonlit/theme-toggle";
import { SOURCE_URL } from "@/site/config";
import type { Demo } from "@/site/demos/types";
import { demo as weather } from "@/site/demos/weather";
import { lightById } from "@/site/light";
import { Mark } from "@/site/logo";
import type { Act } from "./cell";
import { Command } from "./command";
import { Hand, isHand, Stopped } from "./hand";
import { type Grain, Opening, type Point } from "./opening";
import s from "./first.module.css";

/*
 * The first screen: a table of things as an engraver would have set them down, and one of them is real.
 *
 * Every drawing is of a part, at the size and in the place it has when it is live (tools/art/drawn.mjs). Reach for one
 * and its own lines open, and the part is there, working. Let go and it is a drawing again. So only one is ever alive,
 * there is always something that is first, and the command in the middle is always for that one.
 *
 * Until somebody reaches in, one hand goes round and does it for them. It is heard as anybody's hand is: what opens under
 * it opens under yours. When it has shown three of them it rests, and the third stays. On a phone they wake as they come
 * up the window, and under a finger.
 */

type Lying = {
  id: string;
  /** Which of its examples lies here. */
  state: string;
  /** Its code. The first has come with the page, since it is wanted at once. */
  load: () => Promise<{ demo: Demo }>;
  /** How its drawing runs: that is how it opens. */
  grain: Grain;
  /** How long it goes on by itself when it is new: the globe turns round to you. It does that under its drawing. */
  settle?: number;
  /** It starts as soon as it is there, seen or not: so it isn't laid ready before a hand is near. */
  late?: boolean;
  /** Puts it back as it is drawn, by its own controls. Without this it is taken away and a new one laid down. */
  back?: (part: Element) => void;
  /** Where the hand comes down on it, across and down its drawing, and what it does there. Only the ones it shows have this. */
  spot?: readonly [x: number, y: number];
  act?: Act;
};
const TABLE: Lying[] = [
  {
    id: "weather", state: "turning", load: async () => ({ demo: weather }),
    grain: { as: "ruled", pitch: 5.2, first: 7.6 },
    spot: [0.37, 0.56],
    // the sky, pulled along: the sun goes down, the lamp comes on in the house, and it snows
    act: async (h) => { await h.drag(h.find(".moon-weather-view"), [0.37, 0.56], [0.94, 0.5], 2600); },
    back: (part) => void part.querySelector(".moon-weather-knob")?.dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true })),
  },
  {
    id: "trip", state: "plan", load: () => import("@/site/demos/trip"),
    grain: { as: "ruled", pitch: 6.746, first: 8.37 },
  },
  {
    id: "globe", state: "team", load: () => import("@/site/demos/globe"),
    grain: { as: "ball", lines: 82, lean: 20, r: 270.6, x: 300, y: 300 },
    settle: 2600,
    spot: [0.3, 0.62],
    act: async (h) => {
      await h.drag(h.find(".moon-globe-view"), [0.3, 0.62], [0.52, 0.56], 1400);
      await h.wait(1100);
    },
  },
  {
    id: "model-picker", state: "bare", load: () => import("@/site/demos/model-picker"),
    grain: { as: "ruled", pitch: 5, first: 2.5 },
    late: true,
    spot: [0.12, 0.86],
    // each is turned over as it is pointed at, and runs for as long as you would wait
    act: async (h) => {
      const rows = h.all(".moon-model-row");
      await h.to(rows[1], 0.5, 0.56);
      await h.wait(700);
      await h.click(rows[2], 0.5, 0.62);
      await h.wait(2200);
    },
  },
  {
    id: "turntable", state: "deck", load: () => import("@/site/demos/turntable"),
    grain: { as: "rings", pitch: 7.13, first: 6, x: 230.5, y: 234.4 },
  },
];
/** Which of them is the first, where there is a table and on a phone. */
const FIRST = { table: "weather", phone: "globe" };
/** The ones the hand shows, in this order: its way from one to the next goes past the words and never over them. By the third it is plain what the others are. */
const SHOWN = ["weather", "globe", "model-picker"].map((id) => TABLE.find((t) => t.id === id)!);
const LONGEST = Math.max(...TABLE.map((t) => t.id.length));

/** One column, and a finger instead of a pointer. */
const NARROW = "(max-width: 1100px)";
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const quiet = (most: number) => new Promise<void>((ok) => ("requestIdleCallback" in window ? requestIdleCallback(() => ok(), { timeout: most }) : setTimeout(ok, 120)));
const rest = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms));
// on a phone the globe is the first: its code is asked for before the page has come to life
if (typeof window !== "undefined" && matchMedia(NARROW).matches) void import("@/site/demos/globe");

/** The drawings in the other ink, fetched before the page is turned over. */
const warm = () => {
  const end = `${devicePixelRatio > 1 ? "" : "-plain"}${document.documentElement.classList.contains("dark") ? "" : "-night"}.avif`;
  for (const { id } of TABLE) Object.assign(new Image(), { crossOrigin: "anonymous", src: `/art/drawn-${id}${end}` });
};

/** One of them: its drawing, and the part over it. */
function Drawn({ of, Proof, turn = 0, alive, onShut, onReady, onOpening }: { of: Lying; Proof?: Demo["Proof"]; turn?: number; alive: boolean; onShut: (id: string) => void; onReady: () => void; onOpening: (id: string, o: Opening | null) => void }) {
  const part = useRef<HTMLDivElement>(null), { name } = lightById[of.id];
  const opening = useRef<Opening | null>(null);
  useEffect(() => {
    const o = (opening.current = new Opening(part.current!, of.grain, () => onShut(of.id), onReady));
    onOpening(of.id, o);
    return () => { o.close(); onOpening(of.id, null); };
  }, [of, onShut, onReady, onOpening]);
  // it may open once there is something finished in it, and not before
  useEffect(() => {
    if (!Proof) return;
    let frame = 0, left = 2;
    const look = () => { if (part.current?.firstElementChild) left--; if (left > 0) frame = requestAnimationFrame(look); else opening.current?.has(true, calm()); };
    look();
    opening.current?.stir(of.settle ?? 400);
    return () => { cancelAnimationFrame(frame); opening.current?.has(false); };
  }, [Proof, turn, of]);
  return (
    <div role="group" aria-label={name} data-thing={of.id} data-alive={alive || undefined} className={cn(s.thing, s[of.id])}>
      <a href={`/components/${of.id}`} className={s.name}>{name}<span className="sr-only">: its page. What follows is the part itself</span></a>
      <i aria-hidden className={s.drawn} />
      <div className={s.case}><div ref={part} data-part className={s.part}>{Proof && <Proof key={turn} state={of.state} />}</div></div>
    </div>
  );
}

export function First({ still, onStill }: { still: boolean; onStill: (still: boolean) => void }) {
  const table = useRef<HTMLDivElement>(null), pointer = useRef<SVGSVGElement>(null);
  const openings = useRef(new Map<string, Opening>());
  /** Which of them is alive, and which was last: that is the one the command is for. */
  const [alive, setAlive] = useState<string | null>(null);
  const [last, setLast] = useState<string | null>(null);
  /** The ones that lie ready, and how many times each has been put back. */
  const [up, setUp] = useState<Record<string, { Proof: Demo["Proof"]; turn: number }>>({});
  const [theirs, setTheirs] = useState(false);
  const [narrow, setNarrow] = useState<boolean | null>(null);
  /** Where the hand is now, whoever's it is. */
  const hand = useRef({ over: null as string | null, alive: null as string | null, stays: 0, long: 0, away: 0, narrow: false, held: false });

  const onOpening = useCallback((id: string, o: Opening | null) => void (o ? openings.current.set(id, o) : openings.current.delete(id)), []);
  const laid = useRef(new Set<string>());
  const bring = useCallback(async (id: string) => {
    if (laid.current.has(id)) return;
    laid.current.add(id);
    const { demo } = await TABLE.find((t) => t.id === id)!.load();
    // it may have gone out of sight while its code came
    if (laid.current.has(id)) setUp((was) => ({ ...was, [id]: { Proof: demo.Proof, turn: 0 } }));
  }, []);
  /** Takes it up again, or all of them. */
  const clear = useCallback((id?: string) => {
    for (const it of id ? [id] : laid.current) { laid.current.delete(it); openings.current.get(it)?.drop(); }
    setUp((was) => (id ? Object.fromEntries(Object.entries(was).filter(([it]) => it !== id)) : {}));
  }, []);
  /** A place in the window, in the part's own pixels, and never outside it. */
  const inside = (id: string, x: number, y: number): Point => {
    const box = table.current!.querySelector(`[data-thing="${id}"] [data-part]`)!.getBoundingClientRect();
    return { x: Math.min(box.width, Math.max(0, x - box.left)), y: Math.min(box.height, Math.max(0, y - box.top)) };
  };

  /**
   * The hand is here: over one of them, or over nothing. It is answered at once with a spot of the part itself. When the
   * hand stops there, or has been there a moment, or `now`, the spot runs out to the edges.
   */
  const at = useCallback((id: string | null, x: number, y: number, now: boolean | number = false) => {
    const h = hand.current, all = openings.current;
    const wake = () => {
      clearTimeout(h.stays); clearTimeout(h.long);
      const it = h.over;
      if (!it || h.alive === it) return;
      h.alive = it;
      setAlive(it); setLast(it);
      all.get(it)?.open(typeof now === "number" ? now : undefined);
    };
    if (id !== h.over) {
      clearTimeout(h.stays); clearTimeout(h.long);
      for (const it of new Set([h.over, h.alive])) if (it && it !== id) all.get(it)?.shut(inside(it, x, y));
      if (h.alive !== id) { h.alive = null; setAlive(null); }
      h.over = id;
      if (!id) return;
      void bring(id);
      all.get(id)?.over(inside(id, x, y));
      if (!now) h.long = window.setTimeout(wake, 140);
    } else if (id) all.get(id)?.follow(inside(id, x, y));
    if (!id || h.alive === id) return;
    if (now) return wake();
    clearTimeout(h.stays);
    h.stays = window.setTimeout(wake, 60);
  }, [bring]);

  useLayoutEffect(() => {
    const it = matchMedia(NARROW), look = () => {
      // all of them are drawings again, and nobody has any of them
      clear();
      Object.assign(hand.current, { narrow: it.matches, over: null, alive: null });
      setAlive(null); setNarrow(it.matches);
    };
    look();
    it.addEventListener("change", look);
    return () => it.removeEventListener("change", look);
  }, [clear]);
  useEffect(() => () => { const h = hand.current; clearTimeout(h.stays); clearTimeout(h.long); clearTimeout(h.away); }, []);

  /** The ones that somebody has pressed something in: only what has been done has to be put back. */
  const used = useRef(new Set<string>());
  /** It is a drawing again. What was done with it is put back out of sight, so that the next time it starts as it is drawn. */
  const onShut = useCallback((id: string) => {
    if (!used.current.has(id)) return;
    void (async () => {
      const { back } = TABLE.find((t) => t.id === id)!;
      if (!back) { await rest(700); await quiet(3000); }
      const cell = table.current?.querySelector(`[data-thing="${id}"]`);
      // unless somebody has been back since: then it waits until they have gone again
      if (!cell || hand.current.over === id || openings.current.get(id)?.isLive || cell.contains(document.activeElement)) return;
      used.current.delete(id);
      if (back) return back(cell);
      setUp((was) => (was[id] ? { ...was, [id]: { ...was[id], turn: was[id].turn + 1 } } : was));
    })();
  }, []);

  /** On a phone: the ones in sight, and whether each has come alive. */
  const sight = useRef(new Map<string, boolean>());
  const come = useCallback((id: string, x: number, y: number) => {
    sight.current.set(id, true);
    void bring(id);
    const it = openings.current.get(id);
    it?.over(inside(id, x, y));
    it?.open();
    setLast(id);
  }, [bring]);

  /* ---- somebody's own hand */
  const [somebody, setSomebody] = useState(false);
  const thing = (e: { target: EventTarget }) => (e.target as Element).closest?.<HTMLElement>("[data-thing]") ?? null;
  /** The hand that goes round, while it does. It lets go of everything in the same moment as somebody else comes. */
  const mine = useRef<Hand | null>(null);
  const reach = () => { clearTimeout(hand.current.away); mine.current?.stop(); setTheirs(true); };
  /** They have gone: the hand comes back in a moment, unless the keyboard is still in one of them. */
  const leave = () => {
    clearTimeout(hand.current.away);
    hand.current.away = window.setTimeout(() => !table.current?.querySelector("[data-thing] :focus-visible") && setTheirs(false), 4000);
  };
  const keyboard = (id: string | null) => !!id && !!table.current?.querySelector(`[data-thing="${id}"] :focus-visible`);
  const passes = (e: React.PointerEvent) => {
    if (!e.nativeEvent.isTrusted || e.pointerType === "touch" || hand.current.narrow) return;
    setSomebody(true);
    // what lies near the hand is woken before it gets there
    for (const [it, o] of openings.current) {
      const b = table.current!.querySelector(`[data-thing="${it}"] > i`)!.getBoundingClientRect();
      if (Math.hypot(Math.max(0, b.left - e.clientX, e.clientX - b.right), Math.max(0, b.top - e.clientY, e.clientY - b.bottom)) < 200) { o.stir(); void bring(it); }
    }
    const id = thing(e)?.dataset.thing ?? null, h = hand.current;
    if (id) reach();
    // nothing of theirs to let go of, or something that they haven't
    else if (!theirs || e.buttons || keyboard(h.over)) return;
    else if (h.over) leave();
    at(id, e.clientX, e.clientY);
  };
  /** The press that woke one of them, until it is let go of or handed on. */
  const held = useRef<PointerEvent | null>(null);
  /** It is given to what has come under the finger, which can go on with it: one pull wakes a globe and turns it. */
  const handOn = useCallback(() => {
    const e = held.current, under = e && document.elementFromPoint(e.clientX, e.clientY);
    if (!e || !under?.closest("[data-part]")) return;
    held.current = null;
    const { clientX, clientY, pointerId, pointerType, isPrimary, pressure, width, height } = e;
    // a finger belongs to whatever it came down on, until it is told otherwise
    if (pointerType === "touch") under.setPointerCapture(pointerId);
    under.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, composed: true, view: window, clientX, clientY, pointerId, pointerType, isPrimary, pressure, width, height, button: 0, buttons: 1 }));
  }, []);
  const press = (e: React.PointerEvent) => {
    const cell = thing(e), id = cell?.dataset.thing, { clientX: x, clientY: y } = e;
    if (id) used.current.add(id);
    if (!e.nativeEvent.isTrusted) return;
    setSomebody(true);
    if (!id) { if (e.pointerType === "touch" && theirs && !hand.current.narrow) { at(null, x, y); leave(); } return; }
    if ((e.target as Element).closest("a")) return;
    if (hand.current.narrow) come(id, x, y);
    else { reach(); at(id, x, y, true); }
    if (e.button || cell.querySelector("[data-part]")!.contains(e.target as Node)) return;
    held.current = e.nativeEvent;
    handOn();
  };
  /** Drawn along before it is there: it will be there where the finger is by then. */
  const pull = (e: React.PointerEvent) => {
    const id = thing(e)?.dataset.thing;
    if (held.current?.pointerId !== e.pointerId || !e.nativeEvent.isTrusted || !id) return;
    held.current = e.nativeEvent;
    openings.current.get(id)?.follow(inside(id, e.clientX, e.clientY));
    handOn();
  };
  const lift = () => void (held.current = null);
  const focus = (e: React.FocusEvent | React.KeyboardEvent) => {
    const id = thing(e)?.dataset.thing;
    if (id && e.type === "keydown" && e.nativeEvent.isTrusted) used.current.add(id);
    if (isHand() || !(e.target as Element).matches(":focus-visible")) return;
    setSomebody(true);
    if (!id) return;
    const box = (e.target as Element).getBoundingClientRect();
    if (hand.current.narrow) return come(id, box.left + box.width / 2, box.top + box.height / 2);
    reach();
    if (hand.current.alive !== id) at(id, box.left + box.width / 2, box.top + box.height / 2, true);
  };
  const blur = (e: React.FocusEvent) => {
    const id = thing(e)?.dataset.thing;
    if (!id || isHand() || e.currentTarget.querySelector(`[data-thing="${id}"]`)?.contains(e.relatedTarget) || hand.current.narrow || hand.current.over !== id) return;
    const box = (e.target as Element).getBoundingClientRect();
    if (!e.currentTarget.querySelector(`[data-thing="${id}"]:hover`)) at(null, box.left + box.width / 2, box.top + box.height / 2);
    leave();
  };

  /* ---- a phone: each comes alive as you get to it, from where your finger last was. Once it has gone out of sight it is a drawing again */
  useEffect(() => {
    if (!narrow) return;
    const all = [...table.current!.querySelectorAll<HTMLElement>("[data-thing]")].filter((c) => c.offsetParent), near = sight.current;
    let frame = 0, finger = innerWidth * 0.5, touched = false;
    const look = () => {
      frame = 0;
      for (const c of all) {
        const id = c.dataset.thing!, { top, bottom } = c.getBoundingClientRect();
        if (bottom <= 0 || top >= innerHeight) {
          if (near.delete(id)) clear(id);
        } else if (!near.get(id) && top < innerHeight * 0.56 && bottom > 60) {
          const box = c.querySelector(`.${s.drawn}`)!.getBoundingClientRect();
          come(id, finger, Math.max(innerHeight * 0.1, (box.top + box.bottom) / 2));
        } else if (touched && !near.has(id)) {
          // it is laid ready as it comes in at the foot of the window. Not before a finger has been here: a second one costs Safari a hundred megabytes
          near.set(id, false);
          void quiet(1200).then(() => { if (near.has(id)) void bring(id); });
        }
      }
    };
    const ask = () => { frame ||= requestAnimationFrame(look); };
    const touch = (e: TouchEvent) => { finger = e.touches[0]?.clientX ?? finger; touched = true; ask(); };
    look();
    addEventListener("scroll", ask, { passive: true });
    addEventListener("resize", ask);
    addEventListener("touchstart", touch, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", ask);
      removeEventListener("resize", ask);
      removeEventListener("touchstart", touch);
      near.clear();
      clear();
    };
  }, [narrow, bring, clear, come]);

  /* ---- a table: the first is there at once. The rest are laid ready one by one: by the hand, on its way to each, or as soon as there is somebody who may want any of them */
  useEffect(() => {
    if (narrow !== false) return;
    void (async () => {
      await bring(TABLE[0].id);
      // where nothing may move by itself the first is real from the start, so that it is plain what the others are
      if (calm()) { const b = table.current!.querySelector(`[data-thing="${TABLE[0].id}"]`)!.getBoundingClientRect(); at(TABLE[0].id, b.left + b.width / 2, b.top + b.height / 2, true); }
      await rest(1100);
      for (const { load } of TABLE) await load();
    })();
  }, [narrow, bring, at]);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const all = still || shown || calm();
    if (narrow !== false || !(somebody || all)) return;
    let here = true;
    void (async () => { for (const { id, late } of TABLE) { if (late && !all) continue; await quiet(400); if (!here) return; await bring(id); await rest(30); } })();
    return () => void (here = false);
  }, [narrow, somebody, still, shown, bring]);

  /* ---- and one hand, which shows some of them, for as long as nobody else does */
  const round = useRef(0);
  useEffect(() => {
    const el = table.current, svg = pointer.current;
    if (!el || !svg || still || theirs || narrow !== false || calm()) return;
    let gone = false, near = true;
    const io = new IntersectionObserver(([e]) => { near = e.intersectionRatio > 0.35; if (!near) mine.current?.stop(); }, { threshold: [0, 0.35] });
    io.observe(el);
    if (!svg.dataset.x) {
      // it was painted with the page, on the first of them: it goes on from there
      const a = el.getBoundingClientRect(), b = svg.getBoundingClientRect();
      Object.assign(svg.dataset, { x: b.left - a.left + 2, y: b.top - a.top + 2 });
    }
    void (async () => {
      while (!gone) {
        if (!near || document.hidden || hand.current.held) { await rest(250); continue; }
        const n = round.current, of = SHOWN[n];
        // it has done: what it had last stays, the arrow is put away, and the rest are laid down for whoever reads on without a pointer
        if (!of) { svg.removeAttribute("data-here"); return setShown(true); }
        const cell = el.querySelector<HTMLElement>(`[data-thing="${of.id}"]`)!, drawn = cell.querySelector(`.${s.drawn}`)!;
        const it = (mine.current = new Hand(el, cell.querySelector<HTMLElement>("[data-part]")!, svg));
        // on its way it passes over others, and leaves them be. By where it is, and not by what lies under it: while the page is turned over to the dark, nothing does
        let where: Point = { x: 0, y: 0 };
        const within = (id: string | null) => {
          const cell = id && el.querySelector(`[data-thing="${id}"]`), box = cell && (hand.current.alive === id ? cell : cell.querySelector(`.${s.drawn}`)!).getBoundingClientRect();
          return !!box && where.x >= box.left && where.x <= box.right && where.y >= box.top && where.y <= box.bottom;
        };
        it.moved = (x, y) => {
          where = { x, y };
          at([of.id, hand.current.over].find(within) ?? null, x, y);
        };
        el.dataset.byHand = "";
        try {
          await it.to(drawn, ...of.spot!, n ? undefined : 1);
          // slower than it is for anybody else, since this is there to be seen
          at(of.id, where.x, where.y, 400);
          for (let i = 0; i < 60 && !openings.current.get(of.id)?.isLive; i++) await it.wait(25);
          await it.wait(480);
          await of.act!(it);
          // the next is laid ready while this one is looked at
          const next = SHOWN[n + 1];
          if (next && !next.late) { void bring(next.id); openings.current.get(next.id)?.stir(4000); }
          await it.wait(1500);
          round.current++;
        } catch (e) { if (!(e instanceof Stopped)) throw e; } finally { it.stop(); delete el.dataset.byHand; }
      }
    })();
    return () => { gone = true; mine.current?.stop(); io.disconnect(); };
  }, [still, theirs, narrow, at, bring]);

  const hold = (held: boolean) => () => void (hand.current.held = held);
  return (
    <div ref={table} data-theirs={theirs || undefined} data-still={still || undefined} className={s.first}
      onPointerOver={passes} onPointerMove={passes} onPointerLeave={passes} onPointerDownCapture={press} onPointerMoveCapture={pull} onPointerUpCapture={lift} onPointerCancelCapture={lift} onFocus={focus} onKeyDown={focus} onBlur={blur}>
      <nav aria-label="Pages" className={s.links}>
        <a href="/components">Components</a>
        <a href="/agents">For agents</a>
        <a href={SOURCE_URL}>GitHub</a>
        <span className="contents" onPointerEnter={warm} onFocus={warm}><ThemeToggle className={s.theme} /></span>
      </nav>
      <div className={s.words}>
        <p className={s.brand}><Mark small className="size-[22px]" />Moonlit UI</p>
        <h1 id="table-title" className={s.head}>Try it <span>before <br />you copy it.</span></h1>
        <p className={s.sub}>Free, <a href={SOURCE_URL}>open-source</a> React components. They’re drawings until you touch them.<span className="sr-only"> With a keyboard, each wakes at its name, and its controls come after it.</span></p>
        {/* while somebody is at the command it stays the one they came for */}
        <div className={s.go} onPointerEnter={hold(true)} onPointerLeave={hold(false)} onFocus={hold(true)} onBlur={hold(false)}>
          <a href="/components" className={s.button}>Browse components<ArrowRight aria-hidden /></a>
          <Command id={last} first={FIRST} nameOf={(id) => lightById[id].name} room={LONGEST} />
        </div>
        <button type="button" aria-pressed={still} onClick={() => onStill(!still)} className={s.still}>
          {still ? <Play aria-hidden /> : <Pause aria-hidden />}
          {still ? "Start the hands" : "Stop the hands"}
        </button>
      </div>
      {TABLE.map((of) => <Drawn key={of.id} of={of} {...up[of.id]} alive={alive === of.id} onShut={onShut} onReady={handOn} onOpening={onOpening} />)}
      <svg ref={pointer} aria-hidden data-here="" viewBox="0 0 20 20" className={s.hand}><path d="M2.2 1.6l14 6.5-5.9 1.8-2.6 5.6z" fill="#0c0d10" stroke="#fff" strokeWidth="1.4" strokeLinejoin="round" /></svg>
    </div>
  );
}

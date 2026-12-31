"use client";

import { Armchair, Minus, Plus } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { drawView, EYES, headsInTheWay, type Eye, type Head, type Place } from "./seat-view";
import "./moonlit.css";
import "./seat-picker.css";

/*
 * Seat picker, with the view from the seat.
 *
 * Point at a seat, or slide a finger over the plan, and the window above shows the stage as it looks from there,
 * with the heads of the people already sitting in front. It is drawn from the plan itself, so it works for any
 * house and needs no photographs.
 *
 * Say how many you are and it looks for seats side by side: never across an aisle, and rather not in a way that
 * leaves one lonely seat.
 *
 * The camera walks from seat to seat. Nothing is drawn while it is standing still.
 */

const PITCH = 0.6;
const AISLE = 0.55;
const DEPTH = 0.86;
const FIRST = 4.6;
const RADIUS = 12.5;
/** Room over the first row for the stage's edge, in metres. */
const TOP = 1.9;

export type SeatRow = {
  /** "F" */
  id: string;
  seats: number;
  price: number;
  /** Seat numbers with an aisle after them. */
  aisles?: number[];
};
export type SeatChoice = { id: string; row: string; seat: number; price: number };
type Seat = Place & { id: string; row: number; n: number; price: number; along: number; free: boolean; split: boolean };

export type SeatPickerProps = {
  /** The rows, from the front. */
  plan: SeatRow[];
  /** Seats already gone: "F7". */
  taken?: string[];
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (seats: string[], total: number) => void;
  /** The same, with the row, number and price of each: what a basket needs. */
  onChange?: (seats: SeatChoice[], total: number) => void;
  /** How many are coming. */
  party?: number;
  defaultParty?: number;
  onPartyChange?: (party: number) => void;
  maxParty?: number;
  scene?: "stage" | "screen";
  /** A picture of your own for the stage's back wall, or for the screen. Ours is there until it has loaded. */
  picture?: string;
  /** "GBP", "EUR", "USD". */
  currency?: string;
  /** How the price is written: "en-GB", "de-DE". */
  locale?: string;
  /** Or write the price yourself. */
  format?: (price: number) => string;
  className?: string;
  "aria-label"?: string;
};

/** Puts every seat where it would be: curved rows, each a little higher than the one in front. */
function house(plan: SeatRow[], taken: Set<string>) {
  const seats: Seat[] = [];
  plan.forEach((row, r) => {
    const across: number[] = [];
    let at = 0;
    for (let i = 1; i <= row.seats; i++) {
      across.push(at);
      at += PITCH + (row.aisles?.includes(i) ? AISLE : 0);
    }
    const middle = across[across.length - 1] / 2;
    const radius = RADIUS + r * DEPTH;
    across.forEach((a, i) => {
      const angle = (a - middle) / radius;
      const id = `${row.id}${i + 1}`;
      seats.push({ id, row: r, n: i + 1, price: row.price, along: a - middle, x: Math.sin(angle) * radius, z: FIRST - RADIUS + Math.cos(angle) * radius, floor: r * 0.17, angle, free: !taken.has(id), split: !!row.aisles?.includes(i + 1) });
    });
  });
  return seats;
}

/** The seats side by side, `n` of them, nearest to a place in a row. */
function together(row: Seat[], along: number, n: number) {
  let best: { seats: Seat[]; cost: number } | null = null;
  for (let i = 0; i + n <= row.length; i++) {
    const run = row.slice(i, i + n);
    if (run.some((s, k) => !s.free || (s.split && k < n - 1))) continue;
    // a seat left by itself is a seat nobody buys
    const alone = (a?: Seat, b?: Seat, edge?: boolean) => !!a?.free && (!b?.free || !!edge);
    const left = row[i - 1];
    const right = row[i + n];
    const lonely = (alone(left, row[i - 2], row[i - 2]?.split) && !left?.split ? 1 : 0) + (alone(right, row[i + n + 1], right?.split) && !run[n - 1].split ? 1 : 0);
    const cost = Math.abs((run[0].along + run[n - 1].along) / 2 - along) / PITCH + lonely * 0.7;
    if (!best || cost < best.cost) best = { seats: run, cost };
  }
  return best;
}
const eyeOf = (seats: Seat[]): Eye => {
  const mean = (f: (s: Seat) => number) => seats.reduce((n, s) => n + f(s), 0) / seats.length;
  return { x: mean((s) => s.x), y: mean((s) => s.floor) + EYES, z: mean((s) => s.z) };
};
const numbers = (seats: Seat[]) => (seats.length === 1 ? `seat ${seats[0].n}` : seats.length === 2 ? `seats ${seats[0].n} and ${seats[1].n}` : `seats ${seats[0].n} to ${seats[seats.length - 1].n}`);
const counted = ["", "one head", "two heads", "three heads", "four heads", "five heads"];

export function SeatPicker(props: SeatPickerProps) {
  // a house with no seats has no view
  return props.plan.some((r) => r.seats > 0) ? <House {...props} /> : null;
}

function House({ plan, taken = [], value, defaultValue = [], onValueChange, onChange, party: partyProp, defaultParty = 2, onPartyChange, maxParty = 8, scene = "stage", picture, currency = "GBP", locale = "en-GB", format: written, className, "aria-label": label = "Seats" }: SeatPickerProps) {
  const gone = taken.join();
  const format = useMemo(() => {
    if (written) return written;
    // whole prices are written whole
    const [whole, exact] = [0, undefined].map((n) => new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: n, maximumFractionDigits: n }));
    return (p: number) => (Number.isInteger(p) ? whole : exact).format(p);
  }, [written, locale, currency]);
  const seats = useMemo(() => house(plan, new Set(gone.split(","))), [plan, gone]);
  const rows = useMemo(() => plan.map((_, r) => seats.filter((s) => s.row === r)), [plan, seats]);
  const heads = useMemo<Head[]>(() => seats.filter((s) => !s.free).map((s) => ({ ...s, seed: (s.row * 31 + s.n * 17) % 97 })), [seats]);
  const prices = useMemo(() => [...new Set(plan.map((r) => r.price))].sort((a, b) => b - a), [plan]);
  const [own, setOwn] = useState(defaultValue);
  const chosen = value ?? own;
  const [ownParty, setOwnParty] = useState(defaultParty);
  const party = partyProp ?? ownParty;
  /** The seats being looked at, before they are chosen. */
  const [look, setLook] = useState<Seat[] | null>(null);
  /** The seat pointed at where so many can't sit together. */
  const [none, setNone] = useState<Seat | null>(null);
  const mine = seats.filter((s) => chosen.includes(s.id));
  const best = useMemo(() => {
    let top: { seats: Seat[]; score: number } | null = null;
    rows.forEach((row) =>
      row.forEach((s) => {
        const run = together(row, s.along, party)?.seats;
        if (!run) return;
        const eye = eyeOf(run);
        // near the middle, seven or eight metres back, and nobody in the way
        const score = -Math.abs(eye.x) * 0.55 - Math.abs(eye.z - 7.6) * 0.5 - headsInTheWay(eye, heads) * 0.9;
        if (!top || score > top.score) top = { seats: run, score };
      }),
    );
    return top as { seats: Seat[]; score: number } | null;
  }, [rows, heads, party]);
  /** When there is nowhere left for so many: how many can still sit together. */
  const most = useMemo(() => {
    if (best) return party;
    for (let n = party - 1; n > 0; n--) if (rows.some((row) => together(row, 0, n))) return n;
    return 0;
  }, [best, rows, party]);

  const seen = look ?? (mine.length ? mine : (best?.seats ?? seats.slice(0, 1)));
  const eye = useMemo(() => eyeOf(seen), [seen]);
  const inFront = useMemo(() => headsInTheWay(eye, heads), [eye, heads]);
  const total = mine.reduce((n, s) => n + s.price, 0);

  const [active, setActive] = useState<string | null>(null);
  const tab = active ?? mine[0]?.id ?? best?.seats[0]?.id ?? seats[0]?.id;
  const box = useRef<HTMLDivElement>(null);

  // the plan, in metres, and where that is on the page
  const deep = Math.max(...seats.map((s) => s.z)) + 0.35;
  const half = Math.max(4.4, Math.max(...seats.map((s) => Math.abs(s.x))) + 0.75);
  const high = deep;
  const px = (x: number) => `${(((x + half) / (half * 2)) * 100).toFixed(3)}%`;
  const py = (z: number) => `${(((z - FIRST + TOP) / (high - FIRST + TOP)) * 100).toFixed(3)}%`;
  const tall = (high - FIRST + TOP) / (half * 2);

  const give = (run: Seat[]) => {
    const ids = run.map((s) => s.id);
    const sum = run.reduce((n, s) => n + s.price, 0);
    if (value === undefined) setOwn(ids);
    onValueChange?.(ids, sum);
    onChange?.(run.map((s) => ({ id: s.id, row: plan[s.row].id, seat: s.n, price: s.price })), sum);
  };
  const choose = (run: Seat[] | null) => {
    if (!run) return;
    const ids = run.map((s) => s.id);
    const same = ids.length === chosen.length && ids.every((i) => chosen.includes(i));
    setNone(null);
    give(same ? [] : run);
  };
  const at = (e: { clientX: number; clientY: number }) => {
    const b = box.current!.getBoundingClientRect();
    const x = ((e.clientX - b.left) / b.width) * half * 2 - half;
    const z = ((e.clientY - b.top) / b.height) * (high - FIRST + TOP) + FIRST - TOP;
    let near = seats[0];
    let least = Infinity;
    for (const s of seats) {
      const d = (s.x - x) ** 2 + ((s.z - z) * 1.1) ** 2;
      if (d < least) [near, least] = [s, d];
    }
    return least < 1.6 ? near : null;
  };
  const blockAt = (s: Seat | null) => (s ? (together(rows[s.row], s.along, party)?.seats ?? null) : null);
  const setParty = (n: number) => {
    if (partyProp === undefined) setOwnParty(n);
    onPartyChange?.(n);
    setLook(null);
    // keep the place if it can be kept
    if (mine.length) {
      const middle = (mine[0].along + mine[mine.length - 1].along) / 2;
      const free = rows[mine[0].row];
      const run = together(free, middle, n)?.seats ?? null;
      give(run ?? []);
      setNone(run ? null : mine[0]);
    } else setNone(null);
  };
  const step = (from: Seat, key: string) => {
    const row = rows[from.row];
    const i = row.indexOf(from);
    if (key === "ArrowLeft") return row[i - 1];
    if (key === "ArrowRight") return row[i + 1];
    if (key === "Home") return row[0];
    if (key === "End") return row[row.length - 1];
    const next = rows[from.row + (key === "ArrowUp" ? -1 : key === "ArrowDown" ? 1 : NaN)];
    return next?.reduce((a, b) => (Math.abs(b.x - from.x) < Math.abs(a.x - from.x) ? b : a));
  };
  const looked = new Set(look?.map((s) => s.id));

  return (
    <div role="group" aria-label={label} data-slot="moon-seats" className={cn("moon-seats", className)}>
      <div className="moon-seats-panel">
        <View eye={eye} seats={seats} heads={heads} scene={scene} picture={picture} label={`The ${scene === "stage" ? "stage" : "screen"} from row ${plan[seen[0].row].id}, ${numbers(seen)}`} />
        <p className="moon-seats-about" aria-live="polite">
          <b>{none ? `Row ${plan[none.row].id}` : best || mine.length ? `Row ${plan[seen[0].row].id}, ${numbers(seen)}` : most ? `No ${party} together are left` : "Every seat is taken"}</b>
          <span>
            {none ? `No ${party} together here` : !best && !mine.length ? (most ? `${most} together at most` : "") : `${Math.round(Math.hypot(eye.x, eye.z))} m away, ${inFront ? `${counted[inFront] ?? `${inFront} heads`} in the way` : "nobody in the way"}`}
          </span>
        </p>
        <div
          ref={box}
          dir="ltr"
          className="moon-seats-plan"
          style={{ aspectRatio: `1 / ${tall.toFixed(4)}`, "--seat": `${((0.5 / (half * 2)) * 100).toFixed(3)}%` } as React.CSSProperties}
          onPointerMove={(e) => {
            if (e.pointerType === "touch" && !e.buttons) return;
            const s = at(e);
            const run = blockAt(s);
            setNone(best && !run ? s : null);
            if (run?.map((x) => x.id).join() !== look?.map((x) => x.id).join()) setLook(run);
          }}
          onPointerLeave={(e) => e.pointerType !== "touch" && (setLook(null), setNone(null))}
          onPointerDown={(e) => e.pointerType === "touch" && setLook(blockAt(at(e)))}
          onPointerCancel={() => setLook(null)}
          onPointerUp={(e) => {
            if (e.button !== 0) return;
            const s = at(e);
            if (s) choose(blockAt(s));
            if (e.pointerType === "touch") setLook(null);
          }}
          onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setLook(null)}
        >
          <svg aria-hidden viewBox={`${-half} ${FIRST - TOP} ${half * 2} ${high - FIRST + TOP}`} preserveAspectRatio="none">
            <path className="moon-seats-sight" d={`M${eye.x.toFixed(2)} ${eye.z.toFixed(2)}L${-half * 0.62} ${FIRST - 1.35}Q0 ${FIRST - 0.8} ${half * 0.62} ${FIRST - 1.35}Z`} />
            <path className="moon-seats-stage" d={`M${-half * 0.62} ${FIRST - 1.35}Q0 ${FIRST - 0.8} ${half * 0.62} ${FIRST - 1.35}`} />
          </svg>
          <span aria-hidden className="moon-seats-name">
            {scene === "stage" ? "Stage" : "Screen"}
          </span>
          {plan.map((r, i) => {
            const [a, z] = [rows[i][0], rows[i][rows[i].length - 1]];
            return [a, z].map((s, k) => (
              <span key={`${r.id}${k}`} aria-hidden className="moon-seats-row" style={{ left: px(s.x + (k ? 0.52 : -0.52)), top: py(s.z - 0.02) }}>
                {r.id}
              </span>
            ));
          })}
          {seats.map((s) => (
            <button
              key={s.id}
              type="button"
              tabIndex={s.id === tab ? 0 : -1}
              data-seat={s.id}
              data-band={Math.min(3, prices.indexOf(s.price))}
              data-gone={s.free ? undefined : ""}
              data-look={looked.has(s.id) ? "" : undefined}
              aria-pressed={chosen.includes(s.id)}
              aria-disabled={!s.free || undefined}
              aria-label={`Row ${plan[s.row].id}, seat ${s.n}, ${s.free ? format(s.price) : "taken"}`}
              className="moon-seats-seat"
              style={{ left: px(s.x), top: py(s.z), rotate: `${(-s.angle * 57.3).toFixed(2)}deg` }}
              onFocus={(e) => {
                setActive(s.id);
                if (e.currentTarget.matches(":focus-visible")) setLook(blockAt(s));
              }}
              onClick={(e) => e.detail === 0 && choose(blockAt(s))}
              onKeyDown={(e) => {
                const next = step(s, e.key);
                if (!next) return;
                e.preventDefault();
                box.current?.querySelector<HTMLElement>(`[data-seat="${next.id}"]`)?.focus();
              }}
            />
          ))}
        </div>
        <p className="moon-seats-key">
          {prices.map((p, i) => (
            <span key={p}>
              <i data-band={Math.min(3, i)} className="moon-seats-swatch" />
              {format(p)}
            </span>
          ))}
          <span>
            <i data-gone="" className="moon-seats-swatch" />
            Taken
          </span>
        </p>
      </div>
      <div className="moon-seats-foot">
        <span className="moon-seats-party">
          <button type="button" aria-label="One fewer" disabled={party <= 1} onClick={() => setParty(party - 1)}>
            <Minus aria-hidden />
          </button>
          <span aria-live="polite">
            <b>{party}</b> {party === 1 ? "seat" : "together"}
          </span>
          <button type="button" aria-label="One more" disabled={party >= maxParty} onClick={() => setParty(party + 1)}>
            <Plus aria-hidden />
          </button>
        </span>
        {mine.length ? (
          <span className="moon-seats-total">
            {mine.length > 2 ? `${mine[0].id} to ${mine[mine.length - 1].id}` : mine.map((s) => s.id).join(", ")}
            <b>{format(total)}</b>
          </span>
        ) : !best ? (
          most > 0 && (
            <button type="button" className="moon-seats-best" onClick={() => setParty(most)}>
              <Armchair aria-hidden /> {most === 1 ? "Find one" : `Find ${most} together`}
            </button>
          )
        ) : (
          best && (
            <button type="button" className="moon-seats-best" onPointerEnter={(e) => e.pointerType !== "touch" && setLook(best.seats)} onPointerLeave={() => setLook(null)} onClick={() => (setLook(null), choose(best.seats))}>
              <Armchair aria-hidden /> Best left
            </button>
          )
        )}
      </div>
    </div>
  );
}

/* ---- the view */

function View({ eye, seats, heads, scene, picture, label }: { eye: Eye; seats: Place[]; heads: Head[]; scene: "stage" | "screen"; picture?: string; label: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const at = useRef<Eye>(eye);
  const frame = useRef(0);
  const hung = useRef<HTMLImageElement | null>(null);
  const draw = useRef(() => {});
  draw.current = () => {
    const el = canvas.current;
    const c = el?.getContext("2d");
    if (!el || !c || !el.clientWidth) return;
    const sharp = Math.min(2, window.devicePixelRatio || 1);
    const [w, h] = [Math.round(el.clientWidth * sharp), Math.round(el.clientHeight * sharp)];
    if (el.width !== w || el.height !== h) Object.assign(el, { width: w, height: h });
    drawView(c, w, h, at.current, seats, heads, scene, hung.current);
  };
  useEffect(() => {
    const watch = new ResizeObserver(() => draw.current());
    if (canvas.current) watch.observe(canvas.current);
    return () => {
      watch.disconnect();
      cancelAnimationFrame(frame.current);
    };
  }, []);
  useEffect(() => draw.current(), [seats, heads, scene]);
  useEffect(() => {
    hung.current = null;
    if (!picture) return draw.current();
    let here = true;
    const image = new Image();
    image.src = picture;
    // one that never comes leaves ours in its place
    image.decode().then(
      () => {
        if (!here) return;
        hung.current = image;
        draw.current();
      },
      () => {},
    );
    return () => void (here = false);
  }, [picture]);
  useEffect(() => {
    cancelAnimationFrame(frame.current);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      at.current = eye;
      return draw.current();
    }
    let was = performance.now();
    const tick = (now: number) => {
      // walks there: most of the way soon, the rest in its own time
      const k = 1 - Math.exp(-(now - was) / 130);
      was = now;
      const p = at.current;
      const to = { x: p.x + (eye.x - p.x) * k, y: p.y + (eye.y - p.y) * k, z: p.z + (eye.z - p.z) * k };
      const there = Math.hypot(eye.x - to.x, eye.y - to.y, eye.z - to.z) < 0.004;
      at.current = there ? eye : to;
      draw.current();
      if (!there) frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame.current);
  }, [eye]);
  return <canvas ref={canvas} role="img" aria-label={label} className="moon-seats-view" />;
}

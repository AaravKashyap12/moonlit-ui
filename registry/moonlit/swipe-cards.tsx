"use client";

import { Check, X } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./swipe-cards.css";

/*
 * Swipe cards: what you have decided stays on the table.
 *
 * Take the top card and send it one way or the other. It isn't gone: it goes
 * to a pile on that side, small, face up, where you can count it and see the
 * last few. Change your mind about any of them, press it, and it is back in
 * your hand. So you can go quickly, because nothing is final.
 */

export type SwipeCard = { id: string; /** Said to a screen reader, and when it is taken back. */ label: string };
export type SwipeSide = "left" | "right";
type Decided = { id: string; side: SwipeSide };

export type SwipeCardsProps<T extends SwipeCard> = Omit<React.ComponentProps<"div">, "children" | "onChange"> & {
  /** Names what is being gone through: “Photographs for the book”. */
  label: string;
  cards: T[];
  /** Draws one card. It fills its place. */
  children: (card: T) => React.ReactNode;
  /** What the two sides mean. */
  left?: string;
  right?: string;
  /** Each time one is decided or taken back, with everything decided so far. */
  onChange?: (decided: { left: string[]; right: string[] }) => void;
  /** Shown when there are none left. */
  end?: React.ReactNode;
  /** The card’s shape, width over height. */
  ratio?: number;
};

/** This many of a pile can be seen. */
const SEEN = 5;
const SMALL = 0.27;

export function SwipeCards<T extends SwipeCard>({ label, cards, children, left = "No", right = "Yes", onChange, end, ratio = 0.78, className, ...props }: SwipeCardsProps<T>) {
  const [decided, setDecided] = useState<Decided[]>([]);
  const [pull, setPull] = useState<{ x: number; y: number } | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const box = useRef<HTMLDivElement>(null);
  const [told, setTold] = useState("");
  const said = useRef(onChange);
  said.current = onChange;

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const look = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    look();
    const o = new ResizeObserver(look);
    o.observe(el);
    return () => o.disconnect();
  }, []);

  const rest = cards.filter((c) => !decided.some((d) => d.id === c.id));
  const pile = (side: SwipeSide) => decided.filter((d) => d.side === side);
  const change = useCallback(
    (next: Decided[]) => {
      setDecided(next);
      said.current?.({ left: next.filter((d) => d.side === "left").map((d) => d.id), right: next.filter((d) => d.side === "right").map((d) => d.id) });
    },
    [],
  );
  const back = (id: string) => {
    const card = cards.find((c) => c.id === id);
    change(decided.filter((d) => d.id !== id));
    setTold(`${card?.label} is back.`);
    box.current?.focus({ preventScroll: true });
  };
  // one that is taken back lies on top, whatever its place in the list
  const [hand, setHand] = useState<string | null>(null);
  const order = hand && rest.some((c) => c.id === hand) ? [rest.find((c) => c.id === hand)!, ...rest.filter((c) => c.id !== hand)] : rest;
  const first = order[0];
  useEffect(() => {
    if (hand && decided.some((d) => d.id === hand)) setHand(null);
  }, [decided, hand]);

  /* ---- where everything lies ---- */
  const foot = 126;
  const ch = Math.max(120, Math.min(size.h - foot - 8, (size.w - 56) / ratio));
  const cw = ch * ratio;
  const middle = { x: (size.w - cw) / 2, y: Math.max(4, (size.h - foot - ch) / 2) };
  const small = { w: cw * SMALL, h: ch * SMALL };
  const step = Math.min(27, (size.w * 0.5 - small.w - 26) / (SEEN - 1));
  /** Room for a whole pile, drawn from the start. */
  const tray = { width: small.w + (SEEN - 1) * step + 12, height: small.h + 14, top: size.h - small.h - 19 };
  const place = (c: T): { x: number; y: number; turn: number; scale: number; z: number; seen: boolean; pile?: SwipeSide } => {
    const d = decided.findIndex((x) => x.id === c.id);
    if (d >= 0) {
      const { side } = decided[d];
      const mine = pile(side);
      const i = mine.findIndex((x) => x.id === c.id);
      const from = mine.length - 1 - i; // nought is the last one laid down
      const out = 8 + (Math.min(SEEN, mine.length) - 1 - Math.min(SEEN - 1, from)) * step;
      const y = size.h - small.h - 12;
      return { x: side === "left" ? out : size.w - small.w - out, y, turn: (((i * 47) % 9) - 4) * (side === "left" ? 1 : -1), scale: SMALL, z: 20 + i, seen: from < SEEN, pile: side };
    }
    const i = order.findIndex((x) => x.id === c.id);
    if (i === 0 && pull) return { x: middle.x + pull.x, y: middle.y + pull.y, turn: pull.x * 0.045, scale: 1, z: 300, seen: true };
    // the rest of the pack: a little lower and smaller, so its thickness shows
    const deep = Math.min(i, 3);
    const scale = 1 - deep * 0.04;
    return { x: middle.x + (cw * (1 - scale)) / 2, y: middle.y + ch * (1 - scale) + deep * 7, turn: 0, scale, z: 200 - i, seen: i < 4 };
  };

  const going: SwipeSide | null = pull && Math.abs(pull.x) > Math.min(90, cw * 0.3) ? (pull.x < 0 ? "left" : "right") : null;
  const send = (side: SwipeSide) => {
    if (!first) return;
    change([...decided, { id: first.id, side }]);
    setTold(`${first.label}: ${side === "left" ? left : right}. ${rest.length - 1} left.`);
  };

  const grab = (e: React.PointerEvent<HTMLElement>) => {
    if (e.button !== 0 || !first) return;
    const el = e.currentTarget;
    const from = { x: e.clientX, y: e.clientY };
    let trail = [{ t: e.timeStamp, x: 0 }];
    let on = false;
    const move = (m: PointerEvent) => {
      if (m.pointerId !== e.pointerId) return;
      const [x, y] = [m.clientX - from.x, m.clientY - from.y];
      if (!on) {
        if (Math.hypot(x, y) < 5) return;
        on = true;
        if (m.isTrusted) el.setPointerCapture(e.pointerId);
      }
      trail = [...trail, { t: m.timeStamp, x }].filter((q) => m.timeStamp - q.t < 90);
      setPull({ x, y: y * 0.5 });
    };
    const up = (m: PointerEvent) => {
      if (m.pointerId !== e.pointerId) return;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      if (!on) return;
      const x = m.clientX - from.x;
      const [a, z] = [trail[0], trail[trail.length - 1]];
      const speed = z && a && z.t > a.t && m.timeStamp - z.t < 60 ? ((z.x - a.x) / (z.t - a.t)) * 1000 : 0;
      setPull(null);
      const far = Math.min(90, cw * 0.3);
      if (m.type !== "pointercancel" && (Math.abs(x) > far || (Math.abs(speed) > 700 && Math.sign(speed) === Math.sign(x)))) send(x < 0 ? "left" : "right");
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  const answer = (side: SwipeSide, name: string) => (
    <button type="button" data-side={side} data-going={going === side ? "" : undefined} disabled={!first} className="moon-cards-side" onClick={() => send(side)}>
      {side === "left" ? <X aria-hidden /> : <Check aria-hidden />}
      <span>{name}</span>
      <span className="moon-cards-many">
        {pile(side).length}
        <span className="sr-only"> so far</span>
      </span>
    </button>
  );

  return (
    <div data-slot="moon-cards" className={cn("moon-cards", className)} {...props}>
      <div
        ref={box}
        role="group"
        aria-label={label}
        aria-description="Left and right arrows decide the top card. Backspace takes the last one back."
        tabIndex={0}
        className="moon-cards-table"
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return;
          if (e.key === "ArrowLeft") send("left");
          else if (e.key === "ArrowRight") send("right");
          else if (e.key === "Backspace" && decided.length) {
            const { id } = decided[decided.length - 1];
            setHand(id);
            back(id);
          } else return;
          e.preventDefault();
        }}
      >
        {!first && size.w > 0 && <div className="moon-cards-end">{end ?? "That was the last one."}</div>}
        {size.w > 0 &&
          (["left", "right"] as const).map((side) => (
            <span key={side} aria-hidden data-side={side} data-going={going === side ? "" : undefined} className="moon-cards-tray" style={tray}>
              {side === "left" ? <X /> : <Check />}
            </span>
          ))}
        {size.w > 0 &&
          cards.map((c) => {
            const p = place(c);
            const isTop = first?.id === c.id;
            const body = <div className="moon-cards-card">{children(c)}</div>;
            const style = {
              width: cw,
              height: ch,
              zIndex: p.z,
              transform: `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) rotate(${p.turn.toFixed(2)}deg) scale(${p.scale.toFixed(3)})`,
              opacity: p.seen ? 1 : 0,
            };
            if (p.pile)
              return (
                <button
                  key={c.id}
                  type="button"
                  aria-label={`Take back ${c.label}`}
                  tabIndex={p.seen ? 0 : -1}
                  aria-hidden={!p.seen || undefined}
                  data-pile={p.pile}
                  className="moon-cards-place"
                  style={style}
                  onClick={() => {
                    setHand(c.id);
                    back(c.id);
                  }}
                >
                  {body}
                </button>
              );
            return (
              <div key={c.id} aria-hidden={!isTop || undefined} aria-label={isTop ? c.label : undefined} role={isTop ? "img" : undefined} data-top={isTop ? "" : undefined} data-pulled={isTop && pull ? "" : undefined} className="moon-cards-place" style={style} onPointerDown={isTop ? grab : undefined} onDragStart={(e) => e.preventDefault()}>
                {body}
                {isTop && going && (
                  <span data-side={going} className="moon-cards-word">
                    {going === "left" ? left : right}
                  </span>
                )}
              </div>
            );
          })}
      </div>
      <div className="moon-cards-foot">
        {answer("left", left)}
        <span className="moon-cards-left">{rest.length ? `${rest.length} left` : "All done"}</span>
        {answer("right", right)}
      </div>
      <span role="status" className="sr-only">
        {told}
      </span>
    </div>
  );
}

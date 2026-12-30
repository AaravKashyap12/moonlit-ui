"use client";

import { Search } from "lucide-react";
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { faces, findEmoji, groups, spread, toned, type Emoji } from "./emoji-words";
import { SegmentedControl } from "./segmented-control";
import "./moonlit.css";
import "./emoji-picker.css";

/*
 * Emoji picker with the faces laid out by feeling.
 *
 * In every other picker a face is somewhere in a grid of three hundred, beside whichever came before it in a
 * standard. Here it is where it feels: happier to the right, stronger towards the top. So you go to the feeling, and
 * the ones around it are the ones a shade more or less so.
 *
 * And it says how a face is often taken, which isn't always how it was meant.
 */

export type { Emoji } from "./emoji-words";
export type EmojiPickerProps = {
  onPick?: (emoji: string, about: Emoji) => void;
  /** Skin for hands: 0 is none, 1 the lightest and 5 the darkest. */
  tone?: number;
  defaultTone?: number;
  onToneChange?: (tone: number) => void;
  label?: string;
  className?: string;
};

const H = 292;
/** Drawn large and shown small, so that a face is sharp when it comes forward. */
const REST = 0.54;
const TABS = ["Faces", ...groups.map((g) => g.id)];
const TONE = ["#f7c948", "#f6d7bd", "#e0b68f", "#bd8b62", "#94603f", "#573a2c"];
const TONE_NAMES = ["No skin colour", "Light", "Medium light", "Medium", "Medium dark", "Dark"];

export function EmojiPicker({ onPick, tone: toneProp, defaultTone = 0, onToneChange, label = "Emoji", className }: EmojiPickerProps) {
  const [tab, setTab] = useState("Faces");
  const [q, setQ] = useState("");
  const [on, setOn] = useState<Emoji | null>(null);
  const [ownTone, setOwnTone] = useState(defaultTone);
  const id = useId();
  const tone = toneProp ?? ownTone;
  const found = useMemo(() => (q.trim() ? findEmoji(q) : null), [q]);
  const pick = (e: Emoji) => onPick?.(toned(e, tone), e);
  const list = found ?? groups.find((g) => g.id === tab)?.list;

  return (
    <div className={cn("moon-emoji", className)} data-slot="moon-emoji" role="group" aria-label={label}>
      <div className="moon-emoji-panel">
        <label className="moon-emoji-find">
          <Search aria-hidden />
          <input type="search" placeholder="A feeling, or a thing" aria-label="Find an emoji" value={q} onChange={(e) => (setQ(e.target.value), setOn(null))} onKeyDown={(e) => e.key === "Enter" && found?.[0] && (e.preventDefault(), pick(found[0]))} />
        </label>
        {list ? <Grid key={found ? "found" : tab} list={list} tone={tone} on={on} onLook={setOn} onPick={pick} name={found ? "Found" : tab} /> : <Faces on={on} onLook={setOn} onPick={pick} />}
      </div>
      <div className="moon-emoji-foot">
        <span className="moon-emoji-big" aria-hidden data-on={on ? "" : undefined}>
          {on ? toned(on, tone) : null}
        </span>
        <p>
          {on ? (
            <>
              <b>{on.name}</b>
              <span>{on.note ?? ""}</span>
            </>
          ) : (
            <span>{found ? (found.length ? `${found.length} found` : "Nothing by that name. Try a feeling") : tab === "Faces" ? "Go to the feeling. A press takes the face" : `${tab}. A press takes one`}</span>
          )}
        </p>
        {tab === "Hands" && !found && (
          <span role="radiogroup" aria-label="Skin colour" className="moon-emoji-tones">
            {TONE.map((c, i) => (
              <label key={c} className="moon-target" title={TONE_NAMES[i]} style={{ "--c": c } as React.CSSProperties}>
                <input
                  type="radio"
                  name={`${id}-tone`}
                  aria-label={TONE_NAMES[i]}
                  checked={tone === i}
                  onChange={() => {
                    if (toneProp === undefined) setOwnTone(i);
                    onToneChange?.(i);
                  }}
                />
              </label>
            ))}
          </span>
        )}
      </div>
      <SegmentedControl
        full
        label="Kind"
        options={TABS}
        value={found ? "" : tab}
        onValueChange={(t) => {
          setTab(t);
          setQ("");
          setOn(null);
        }}
      />
    </div>
  );
}

type PartProps = { on: Emoji | null; onLook: (e: Emoji | null) => void; onPick: (e: Emoji) => void };

/** The map. Faces near the hand come forward and the others make way. */
function Faces({ on, onLook, onPick }: PartProps) {
  const box = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLSpanElement | null)[]>([]);
  const [w, setW] = useState(360);
  const room = w < 320 ? 25 : 29;
  const spots = useMemo(() => spread(faces, w, H, room), [w, room]);
  const hand = useRef<{ x: number; y: number } | null>(null);
  const near = useRef(0); // how far the glass is down, 0 to 1
  const frame = useRef(0);
  const last = useRef({ x: 0, y: 0 });
  const id = useId();

  const draw = useCallback(() => {
    const p = last.current;
    const k = near.current;
    items.current.forEach((el, i) => {
      if (!el) return;
      const s = spots[i];
      const [dx, dy] = [s.x - p.x, s.y - p.y];
      const d = Math.hypot(dx, dy);
      const pull = Math.exp(-((d / 40) ** 2)) * k;
      const push = (d < 1 ? 0 : (17 * Math.exp(-((d - 30) ** 2) / 1100)) / d) * k;
      const size = 1 + 0.85 * pull;
      const edge = 12.5 * size;
      const x = Math.min(w - edge, Math.max(edge, s.x + dx * push));
      const y = Math.min(H - edge, Math.max(edge, s.y + dy * push));
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%) scale(${(REST * size).toFixed(3)})`;
      el.style.zIndex = pull > 0.35 ? "2" : "1";
    });
  }, [spots, w]);
  const run = useCallback(() => {
    if (frame.current) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let was = performance.now();
    const step = (t: number) => {
      const dt = Math.min(120, t - was);
      was = t;
      const goal = hand.current ? 1 : 0;
      near.current += (goal - near.current) * (still ? 1 : 1 - Math.exp(-dt / 70));
      if (hand.current) {
        const g = still ? 1 : 1 - Math.exp(-dt / 34);
        last.current.x += (hand.current.x - last.current.x) * g;
        last.current.y += (hand.current.y - last.current.y) * g;
      }
      draw();
      const moving = Math.abs(goal - near.current) > 0.004 || (hand.current && Math.hypot(hand.current.x - last.current.x, hand.current.y - last.current.y) > 0.2);
      frame.current = moving ? requestAnimationFrame(step) : 0;
    };
    frame.current = requestAnimationFrame(step);
  }, [draw]);
  useLayoutEffect(draw, [draw]);
  useEffect(() => {
    const seen = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    if (box.current) seen.observe(box.current);
    return () => {
      seen.disconnect();
      cancelAnimationFrame(frame.current);
      frame.current = 0;
    };
  }, []);

  const go = (x: number, y: number) => {
    if (!hand.current && near.current < 0.02) last.current = { x, y };
    hand.current = { x, y };
    run();
  };
  const at = (e: React.PointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    const k = r.width / box.current!.clientWidth;
    const [x, y] = [(e.clientX - r.left) / k, (e.clientY - r.top) / k];
    go(x, y);
    let best = 0;
    spots.forEach((s, i) => Math.hypot(s.x - x, s.y - y) < Math.hypot(spots[best].x - x, spots[best].y - y) && (best = i));
    const inside = x > -8 && y > -30 && x < w + 8 && y < H + 12;
    onLook(inside && Math.hypot(spots[best].x - x, spots[best].y - y) < 46 ? faces[best] : null);
  };
  const leave = () => {
    hand.current = null;
    onLook(null);
    run();
  };
  const i = on ? faces.indexOf(on) : -1;

  return (
    <div
      ref={box}
      dir="ltr"
      role="listbox"
      aria-label="Faces, happier to the right and stronger towards the top"
      aria-activedescendant={i >= 0 ? `${id}-${i}` : undefined}
      tabIndex={0}
      className="moon-emoji-map"
      style={{ height: H }}
      onPointerDown={(e) => {
        if (e.pointerType !== "mouse") e.currentTarget.setPointerCapture(e.pointerId);
        at(e);
      }}
      onPointerMove={at}
      onPointerUp={(e) => {
        if (on) onPick(on);
        if (e.pointerType !== "mouse") leave();
      }}
      onPointerCancel={leave}
      onPointerLeave={(e) => e.pointerType === "mouse" && leave()}
      onBlur={leave}
      onKeyDown={(e) => {
        if ((e.key === "Enter" || e.key === " ") && on) return e.preventDefault(), onPick(on);
        const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
        if (!d) return;
        e.preventDefault();
        // to the nearest face that way; the first press goes to the middle
        const from = i >= 0 ? spots[i] : { x: w / 2, y: H / 2 };
        let best = -1;
        let least = Infinity;
        spots.forEach((s, j) => {
          const [dx, dy] = [s.x - from.x, s.y - from.y];
          const on = dx * d[0] + dy * d[1];
          const off = Math.abs(dx * d[1] + dy * d[0]);
          const cost = i < 0 ? Math.hypot(dx, dy) : on > 3 ? on + off * 2.2 : Infinity;
          if (j !== i && cost < least) [best, least] = [j, cost];
        });
        if (best < 0) return;
        onLook(faces[best]);
        go(spots[best].x, spots[best].y);
      }}
    >
      <i aria-hidden data-side="left">
        unhappy
      </i>
      <i aria-hidden data-side="right">
        happy
      </i>
      <i aria-hidden data-side="top">
        strong
      </i>
      <i aria-hidden data-side="bottom">
        quiet
      </i>
      {faces.map((f, n) => (
        <span key={f.char} ref={(el) => void (items.current[n] = el)} id={`${id}-${n}`} role="option" aria-selected={on === f} aria-label={`${f.name}. ${f.note}`}>
          {f.char}
        </span>
      ))}
    </div>
  );
}

function Grid({ list, tone, name, onLook, onPick }: PartProps & { list: Emoji[]; tone: number; name: string }) {
  const [at, setAt] = useState(0);
  return (
    <div
      className="moon-emoji-grid"
      style={{ height: H }}
      role="group"
      aria-label={name}
      onPointerLeave={() => onLook(null)}
      onKeyDown={(e) => {
        const kids = [...e.currentTarget.querySelectorAll("button")];
        const cols = getComputedStyle(e.currentTarget).gridTemplateColumns.split(" ").length;
        const rtl = getComputedStyle(e.currentTarget).direction === "rtl" ? -1 : 1;
        const by = { ArrowLeft: -rtl, ArrowRight: rtl, ArrowUp: -cols, ArrowDown: cols }[e.key];
        if (!by) return;
        e.preventDefault();
        kids[at + by]?.focus();
      }}
    >
      {list.map((e, i) => (
        <button key={e.char} type="button" tabIndex={i === Math.min(at, list.length - 1) ? 0 : -1} aria-label={`${e.name}${e.note ? `. ${e.note}` : ""}`} onPointerEnter={() => onLook(e)} onFocus={() => (setAt(i), onLook(e))} onClick={() => onPick(e)}>
          {toned(e, tone)}
        </button>
      ))}
    </div>
  );
}

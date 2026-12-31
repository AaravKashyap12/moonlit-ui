"use client";

import { Popover as BasePopover } from "@base-ui/react/popover";
import { Check, Copy, Plus, Trash2 } from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { ColorPicker } from "./color-picker";
import { nameOf, parseColor } from "./color-words";
import { along, clearAlong, colourAt, gradientCss, nearestClear, unclearLetters, unclearMask, type Gradient, type Letter, type Point } from "./gradient-line";
import "./moonlit.css";
import "./gradient-editor.css";

/*
 * Gradient editor that knows words will go on it.
 *
 * The gradient is edited in the picture: a line, with its colours sitting on it. On top are your own words. They
 * can be read on some of it and not the rest, and that is what nobody finds out until it is live. So the part where
 * these words can't be read is hatched, the very letters caught in it are marked, and one press moves the words to
 * the nearest place that is clear.
 */

export type { Gradient, GradientStop, Point } from "./gradient-line";
export { gradientCss } from "./gradient-line";

export type GradientEditorProps = {
  value?: Gradient;
  defaultValue?: Gradient;
  /** The gradient, and the CSS for it. */
  onValueChange?: (value: Gradient, css: string) => void;
  /** What will be written on it. */
  words?: string;
  /** Their real size in pixels. From 24 up, words are easier to read, and are held to 3 to 1 in place of 4.5. */
  size?: number;
  /** Where the middle of the words is, as parts of the picture. */
  place?: Point;
  defaultPlace?: Point;
  onPlaceChange?: (place: Point) => void;
  defaultInk?: "white" | "black";
  /** The size of what it is for, in pixels. The picture is a true miniature of it, words and all. */
  width?: number;
  height?: number;
  className?: string;
};

const DAWN: Gradient = {
  shape: "linear",
  from: { x: 0.12, y: 0.16 },
  to: { x: 0.86, y: 0.84 },
  stops: [
    { color: "#15264b", at: 0 },
    { color: "#b86b7b", at: 0.52 },
    { color: "#f8deb4", at: 1 },
  ],
};
const INK = { white: "#ffffff", black: "#0b0b0f" };
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const said = (c: string) => nameOf(parseColor(c) ?? { l: 0, c: 0, h: 0, a: 1 });
const AWAY = 0.17;

type Hold = { what: "knob" | "words"; i: number; x: number; y: number; from: Point; moved: boolean; wasOpen: boolean };

export function GradientEditor({ value: valueProp, defaultValue = DAWN, onValueChange, words = "Slow mornings", size = 34, place: placeProp, defaultPlace = { x: 0.5, y: 0.5 }, onPlaceChange, defaultInk = "white", width = 430, height = 270, className }: GradientEditorProps) {
  const ratio = width / height;
  const [own, setOwn] = useState(defaultValue);
  const g = valueProp ?? own;
  const [ownPlace, setOwnPlace] = useState(defaultPlace);
  const place = placeProp ?? ownPlace;
  const [ink, setInk] = useState(defaultInk);
  const [letters, setLetters] = useState<Letter[]>([]);
  const [busy, setBusy] = useState<"" | "knob" | "words">("");
  const [off, setOff] = useState<number | null>(null);
  const [ghost, setGhost] = useState<number | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const [glide, setGlide] = useState(false);
  const [copied, setCopied] = useState<"" | "yes" | "no">("");
  const pic = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLSpanElement>(null);
  const knobs = useRef<(HTMLButtonElement | null)[]>([]);
  const hold = useRef<Hold | null>(null);
  const now = useRef(g);
  useLayoutEffect(() => void (now.current = g));
  /** The one last opened: focus goes back to it. */
  const opened = useRef(0);
  useLayoutEffect(() => {
    if (open !== null) opened.current = open;
  }, [open]);

  const css = gradientCss(g, ratio);
  const least = size >= 24 ? 3 : 4.5;
  const clear = useMemo(() => clearAlong(g.stops, INK[ink], least), [g.stops, ink, least]);
  const bad = unclearLetters(g, ratio, clear, place, letters);
  const wrong = bad.filter(Boolean).length;
  const other = ink === "white" ? "black" : "white";
  // only asked when something is wrong
  const lastWay = useRef<{ to: Point; ink: "white" | "black" } | null>(null);
  const way = useMemo(() => {
    if (busy) return lastWay.current;
    if (!wrong) return null;
    const to = nearestClear(g, ratio, clear, place, letters);
    if (to) return { to, ink };
    const clear2 = clearAlong(g.stops, INK[other], least);
    const to2 = nearestClear(g, ratio, clear2, place, letters);
    return to2 && { to: to2, ink: other as "white" | "black" };
  }, [busy, wrong, g, ratio, clear, place, letters, ink, other, least]);
  useEffect(() => void (lastWay.current = way));

  const change = (next: Gradient) => {
    now.current = next;
    if (valueProp === undefined) setOwn(next);
    onValueChange?.(next, gradientCss(next, ratio));
  };
  const movePlace = (p: Point) => {
    if (placeProp === undefined) setOwnPlace(p);
    onPlaceChange?.(p);
  };
  const setStop = (i: number, to: Partial<Gradient["stops"][number]>) => change({ ...now.current, stops: now.current.stops.map((s, j) => (j === i ? { ...s, ...to } : s)) });
  const drop = (i: number) => {
    if (i === 0 || i === now.current.stops.length - 1) return;
    change({ ...now.current, stops: now.current.stops.filter((_, j) => j !== i) });
    knobs.current[i - 1]?.focus();
  };
  const add = (at: number) => {
    const { stops } = now.current;
    const i = stops.length - 1;
    change({ ...now.current, stops: [...stops.slice(0, i), { color: colourAt(stops, at), at }, stops[i]] });
    return i;
  };

  // each letter is measured once, from the middle of the words; moving them after that is only sums
  useLayoutEffect(() => {
    const measure = () => {
      const box = pic.current?.getBoundingClientRect();
      const node = text.current?.firstChild;
      if (!box?.width || !node || !text.current) return;
      const own = text.current.getBoundingClientRect();
      const [mx, my] = [(own.left + own.right) / 2, (own.top + own.bottom) / 2];
      const range = document.createRange();
      const out: Letter[] = [];
      for (let i = 0; i < words.length; i++) {
        if (/\s/.test(words[i])) continue;
        range.setStart(node, i);
        range.setEnd(node, i + 1);
        const r = range.getBoundingClientRect();
        const trim = r.height * 0.2;
        out.push({ l: (r.left - mx) / box.width, r: (r.right - mx) / box.width, t: (r.top + trim - my) / box.height, b: (r.bottom - trim - my) / box.height });
      }
      setLetters(out);
    };
    measure();
    void document.fonts?.ready.then(measure);
    const seen = new ResizeObserver(measure);
    if (pic.current) seen.observe(pic.current);
    return () => seen.disconnect();
  }, [words, size, width, height]);
  useEffect(() => {
    if (!glide) return;
    const t = setTimeout(() => setGlide(false), 800);
    return () => clearTimeout(t);
  }, [glide]);

  const at = (e: { clientX: number; clientY: number }): Point => {
    const r = pic.current!.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
  };
  const onLine = (t: number): Point => ({ x: g.from.x + (g.to.x - g.from.x) * t, y: g.from.y + (g.to.y - g.from.y) * t });
  const keep = (p: Point): Point => {
    if (!letters.length) return p;
    const half = { x: Math.max(...letters.map((k) => k.r)), y: Math.max(...letters.map((k) => k.b)) };
    return { x: clamp(p.x, Math.min(0.5, half.x + 0.02), Math.max(0.5, 0.98 - half.x)), y: clamp(p.y, Math.min(0.5, half.y + 0.03), Math.max(0.5, 0.97 - half.y)) };
  };
  const moveEnd = (i: number, p: Point, square = false) => {
    const end = i === 0 ? "from" : "to";
    const still = i === 0 ? now.current.to : now.current.from;
    let to = { x: clamp(p.x, 0, 1), y: clamp(p.y, 0, 1) };
    if (square) {
      const [dx, dy] = [(p.x - still.x) * ratio, p.y - still.y];
      const a = (Math.round(Math.atan2(dy, dx) / (Math.PI / 12)) * Math.PI) / 12;
      const d = Math.hypot(dx, dy);
      to = { x: still.x + (Math.cos(a) * d) / ratio, y: still.y + Math.sin(a) * d };
    }
    if (Math.hypot((to.x - still.x) * ratio, to.y - still.y) < 0.12) return;
    change({ ...now.current, [end]: to });
  };
  const last = g.stops.length - 1;
  const [A, B] = [onLine(0), onLine(1)];

  // letters side by side share one mark
  const marks: Letter[] = [];
  letters.forEach((k, i) => {
    if (!bad[i]) return;
    const m = marks.at(-1);
    if (m && bad[i - 1] && Math.abs(m.b - k.b) < 0.01 && k.l - m.r < 0.004) m.r = k.r;
    else marks.push({ ...k });
  });
  const total = letters.length;

  return (
    <div className={cn("moon-gradient", className)} data-slot="moon-gradient" role="group" aria-label="Gradient">
      <div
        ref={pic}
        dir="ltr"
        className="moon-gradient-picture"
        data-busy={busy || undefined}
        data-wrong={wrong ? "" : undefined}
        style={{ aspectRatio: ratio, backgroundImage: css, "--ink": INK[ink], "--not": INK[other] } as React.CSSProperties}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          const el = e.target as Element;
          const p = at(e);
          let h: Omit<Hold, "x" | "y" | "moved" | "wasOpen"> | null = null;
          const knob = el.closest<HTMLElement>("[data-knob]");
          if (knob) {
            knob.focus();
            h = { what: "knob", i: Number(knob.dataset.knob), from: p };
          } else if (el.closest("[data-line]")) {
            const i = add(clamp(along({ ...g, shape: "linear" }, ratio, p), 0.02, 0.98));
            h = { what: "knob", i, from: p };
          } else if (el.closest("[data-words]")) {
            el.closest<HTMLElement>("[data-words]")!.focus();
            h = { what: "words", i: 0, from: place };
          }
          if (!h) return;
          e.preventDefault();
          setGhost(null);
          setGlide(false);
          e.currentTarget.setPointerCapture(e.pointerId);
          hold.current = { ...h, x: e.clientX, y: e.clientY, moved: !knob && h.what === "knob", wasOpen: open !== null };
          if (hold.current.moved) setBusy("knob");
        }}
        onPointerMove={(e) => {
          const h = hold.current;
          const p = at(e);
          if (!h) {
            const near = (e.target as Element).closest("[data-line]");
            return setGhost(near && e.pointerType === "mouse" ? clamp(along({ ...g, shape: "linear" }, ratio, p), 0.02, 0.98) : null);
          }
          if (!h.moved && Math.hypot(e.clientX - h.x, e.clientY - h.y) < 4) return;
          h.moved = true;
          setBusy(h.what);
          if (open !== null) setOpen(null);
          if (h.what === "words") {
            const r = pic.current!.getBoundingClientRect();
            return movePlace(keep({ x: h.from.x + (e.clientX - h.x) / r.width, y: h.from.y + (e.clientY - h.y) / r.height }));
          }
          if (h.i === 0 || h.i === last) return moveEnd(h.i, p, e.shiftKey);
          const line = { ...g, shape: "linear" as const };
          const t = along(line, ratio, p);
          const q = onLine(clamp(t, 0, 1));
          setOff(Math.hypot((p.x - q.x) * ratio, p.y - q.y) > AWAY ? h.i : null);
          setStop(h.i, { at: clamp(t, 0.02, 0.98) });
        }}
        onPointerUp={() => {
          const h = hold.current;
          hold.current = null;
          setBusy("");
          if (!h) return;
          if (off !== null) drop(off);
          setOff(null);
          if (h.what === "knob" && !h.moved && !h.wasOpen) setOpen(h.i);
        }}
        onPointerCancel={() => {
          hold.current = null;
          setBusy("");
          setOff(null);
        }}
        onPointerLeave={() => setGhost(null)}
      >
        <span className="moon-gradient-unclear" aria-hidden style={{ maskImage: unclearMask(g, ratio, clear), WebkitMaskImage: unclearMask(g, ratio, clear) }} />
        <svg className="moon-gradient-line" aria-hidden>
          <line x1={`${A.x * 100}%`} y1={`${A.y * 100}%`} x2={`${B.x * 100}%`} y2={`${B.y * 100}%`} className="moon-gradient-edge" />
          <line x1={`${A.x * 100}%`} y1={`${A.y * 100}%`} x2={`${B.x * 100}%`} y2={`${B.y * 100}%`} />
          <line x1={`${A.x * 100}%`} y1={`${A.y * 100}%`} x2={`${B.x * 100}%`} y2={`${B.y * 100}%`} className="moon-gradient-grab" data-line />
        </svg>
        {words && (
          <span
            data-words
            role="button"
            tabIndex={0}
            aria-label={`${words}. Arrow keys move the words`}
            className="moon-gradient-words"
            data-glide={glide ? "" : undefined}
            style={{ left: `${place.x * 100}%`, top: `${place.y * 100}%`, fontSize: `calc(${size / width} * var(--pw))`, lineHeight: size < 20 ? 1.36 : undefined }}
            onKeyDown={(e) => {
              const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
              if (!d) return;
              e.preventDefault();
              const by = e.shiftKey ? 0.1 : 0.02;
              movePlace(keep({ x: place.x + d[0] * by, y: place.y + d[1] * by * ratio }));
            }}
          >
            <span ref={text}>{words}</span>
            {/* under the letters that can't be read, in the colour that can */}
            {marks.map((m) => (
              <i key={`${m.l.toFixed(3)} ${m.t.toFixed(3)}`} aria-hidden style={{ left: `calc(50% + ${m.l.toFixed(4)} * var(--pw))`, width: `calc(${(m.r - m.l).toFixed(4)} * var(--pw))`, top: `calc(50% + ${m.b.toFixed(4)} * var(--pw) / ${ratio})` }} />
            ))}
          </span>
        )}
        {ghost !== null && <span className="moon-gradient-ghost" aria-hidden style={{ left: `${onLine(ghost).x * 100}%`, top: `${onLine(ghost).y * 100}%` }} />}
        {g.stops.map((s, i) => {
          const p = onLine(s.at);
          const end = i === 0 ? "First colour" : i === last ? "Last colour" : `Colour at ${Math.round(s.at * 100)}%`;
          return (
            <button
              key={i === last ? "last" : i}
              ref={(el) => void (knobs.current[i] = el)}
              type="button"
              data-knob={i}
              data-off={off === i ? "" : undefined}
              data-open={open === i ? "" : undefined}
              className="moon-gradient-knob moon-target"
              aria-label={`${end}: ${said(s.color)}, ${s.color}`}
              aria-haspopup="dialog"
              style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%`, "--c": s.color } as React.CSSProperties}
              onClick={(e) => e.detail === 0 && setOpen(i)}
              onKeyDown={(e) => {
                const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
                if (d) {
                  e.preventDefault();
                  const by = e.shiftKey ? 0.1 : 0.02;
                  if (i === 0 || i === last) moveEnd(i, { x: p.x + d[0] * by, y: p.y + d[1] * by * ratio });
                  else setStop(i, { at: clamp(s.at + (d[0] || d[1]) * by, 0.02, 0.98) });
                } else if (e.key === "Delete" || e.key === "Backspace") {
                  e.preventDefault();
                  drop(i);
                }
              }}
            />
          );
        })}
      </div>

      <div className="moon-gradient-foot">
        {words && (
          <p className="moon-gradient-said" role="status">
            {wrong ? (
              <span>
                <b>{wrong === total ? "Every letter" : `${wrong} of ${total} letters`}</b> {wrong === total || wrong === 1 ? "is" : "are"} too faint
              </span>
            ) : (
              <span data-ok>
                <Check aria-hidden /> Every letter can be read
              </span>
            )}
          </p>
        )}
        {words && wrong > 0 && (
          <button
            type="button"
            className="moon-gradient-fix moon-target"
            disabled={!way}
            onClick={() => {
              if (!way) return;
              setGlide(true);
              setInk(way.ink);
              movePlace(way.to);
            }}
          >
            {!way ? "Nowhere is clear" : way.ink === ink ? "Move them clear" : `Make them ${way.ink}`}
          </button>
        )}
        <span className="moon-gradient-tools">
          <span role="group" aria-label="Shape" className="moon-gradient-pair">
            {(["linear", "radial"] as const).map((k) => (
              <button key={k} type="button" className="moon-target" aria-pressed={g.shape === k} aria-label={k === "linear" ? "Straight" : "Round"} title={k === "linear" ? "Straight" : "Round"} onClick={() => change({ ...g, shape: k })}>
                <i data-shape={k} />
              </button>
            ))}
          </span>
          {words && (
            <span role="group" aria-label="Words" className="moon-gradient-pair">
              {(["white", "black"] as const).map((k) => (
                <button key={k} type="button" className="moon-target" aria-pressed={ink === k} aria-label={`${k === "white" ? "White" : "Black"} words`} title={`${k === "white" ? "White" : "Black"} words`} onClick={() => setInk(k)}>
                  <i data-ink={k} />
                </button>
              ))}
            </span>
          )}
          <button
            type="button"
            className="moon-gradient-tool moon-target"
            aria-label="Add a colour"
            title="Add a colour"
            onClick={() => {
              // in the middle of the widest gap
              const all = g.stops.map((s) => s.at).sort((a, b) => a - b);
              const gaps = all.slice(1).map((v, i) => ({ by: v - all[i], at: (v + all[i]) / 2 }));
              add(gaps.reduce((a, b) => (b.by > a.by + 0.001 ? b : a)).at);
            }}
          >
            <Plus aria-hidden />
          </button>
        </span>
        <button
          type="button"
          className="moon-gradient-copy moon-target"
          title={css}
          aria-label={copied === "yes" ? "Copied" : copied ? "Couldn’t copy" : "Copy CSS"}
          onClick={() => {
            const say = (how: "yes" | "no") => {
              setCopied(how);
              setTimeout(() => setCopied(""), how === "yes" ? 1600 : 4000);
            };
            // said only when it is true
            if (!navigator.clipboard) return say("no");
            navigator.clipboard.writeText(css).then(() => say("yes"), () => say("no"));
          }}
        >
          {copied === "yes" ? <Check aria-hidden /> : <Copy aria-hidden />}
          <span>{copied === "yes" ? "Copied" : copied ? "Couldn’t copy" : "Copy CSS"}</span>
        </button>
      </div>

      <BasePopover.Root open={open !== null} onOpenChange={(on) => !on && setOpen(null)}>
        <BasePopover.Portal>
          <BasePopover.Positioner anchor={() => knobs.current[open ?? opened.current]} side="bottom" align="center" sideOffset={10} collisionPadding={8} className="moon-color-positioner">
            <BasePopover.Popup data-slot="moon-gradient-popup" className="moon-color-popup" finalFocus={() => knobs.current[opened.current] ?? knobs.current[0]} aria-label="Colour">
              {open !== null && g.stops[open] && (
                <>
                  <ColorPicker aria-label="Colour" value={g.stops[open].color} against={words ? INK[ink] : undefined} onValueChange={(v) => setStop(open, { color: v })} />
                  {open > 0 && open < last && (
                    <button
                      type="button"
                      className="moon-gradient-drop"
                      onClick={() => {
                        setOpen(null);
                        drop(open);
                      }}
                    >
                      <Trash2 aria-hidden /> Take this colour off
                    </button>
                  )}
                </>
              )}
            </BasePopover.Popup>
          </BasePopover.Positioner>
        </BasePopover.Portal>
      </BasePopover.Root>
    </div>
  );
}

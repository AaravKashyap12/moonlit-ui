"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { sew, sews, strands, type Sewn } from "./sewing";
import "./moonlit.css";
import "./reword.css";

/*
 * Reword: one word in a sentence, changing.
 *
 * The word is sewn into the sentence with a single thread, in the colour your theme has for what is live, and the needle
 * is still in it: you can see that this is the one that isn’t finished with, even while it stands still. To change it
 * the thread is pulled out, from the end back to the beginning, and the same thread sews the next one. The rest of the
 * sentence moves up to make room.
 *
 * The thread has an alphabet of its own (sewing.ts). A word it can’t spell, from any other writing, is woven on a
 * label instead, in your own typeface: there the threads lie level, and slide along into the next word. Or the word can
 * be left in the sentence as it is, and only change.
 *
 * At rest it is ordinary text that can be selected and read aloud. It goes through the words a few times and then stays
 * on the first, because a sentence that never holds still can’t be read. It waits while a pointer rests on it, and out
 * of sight.
 */

export type RewordLook = "sewn" | "woven" | "plain";
export type RewordProps = Omit<React.ComponentProps<"span">, "children"> & {
  words: readonly string[];
  /** How the word is put in. Left out, it’s sewn, unless one of the words can’t be: then they are all woven. */
  look?: RewordLook;
  /** Milliseconds each word stays. */
  hold?: number;
  /** Milliseconds a change takes. Left out, it goes by how it’s put in. */
  duration?: number;
  /** Times through the list before it rests on the first word. 0 goes on for ever. */
  rounds?: number;
  /** What lies under the word as long as the word is, which says that this is the part that changes: the needle and the end of the thread, or in a plain one a line. */
  rule?: boolean;
  /** Which word to show, if you change it yourself. */
  index?: number;
  onIndexChange?: (index: number) => void;
};

const useIsoLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const soft = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/* ------------------------------------------------------------------ sewn */

/** How big the alphabet is drawn: a small letter is 32 tall in it, and here a little under half an em. */
const EM = 0.0148;
/** The line the letters stand on, and the top and the foot of the picture. */
const FOOT = 64;
const TALL: [top: number, height: number] = [2, 104];
/** What is left of the thread, brought back under the word, with the needle through the cloth at the end of it. */
function tail({ end: [x, y], width }: Sewn, rule: boolean) {
  const to = Math.max(width * 0.34, 34);
  return rule ? `M${x} ${y}C${x + 8} ${y - 7} ${x + 12} ${y + 15} ${x - 9} 77C${x - (x - to) * 0.36} 89 ${to + (x - to) * 0.3} 73 ${to} 82` : `M${x} ${y}L${x + 0.1} ${y}`;
}
/** How much room a sewn word takes, in em: with the bend of the thread after it, where there is one. */
const room = (s: Sewn, rule: boolean) => (s.width + (rule ? 9 : 0)) * EM;

/* ------------------------------------------------------------------ woven, and plain: a word as the level lines it is made of */

/** Thinnest the lines get, as a share of the space between them. */
const THIN = 0.5;
type Cut = { canvas: HTMLCanvasElement; runs: [number, number][][] };

/** A word drawn as it is on the page, and where there is ink along each level of it. */
function cutWord(word: string, style: CSSStyleDeclaration, d: number, box: { w: number; h: number; pad: number; base: number }, rows: number, pitch: number, natural: number, left: number): Cut {
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(box.w * d);
  canvas.height = Math.ceil(box.h * d);
  const g = canvas.getContext("2d", { willReadFrequently: true })!;
  g.scale(d, d);
  g.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  g.fillStyle = "#000";
  g.textBaseline = "alphabetic";
  g.direction = style.direction as CanvasDirection;
  g.textAlign = "left";
  if ("letterSpacing" in g) (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = style.letterSpacing === "normal" ? "0px" : style.letterSpacing;
  // a canvas may not use the same cut of a typeface as the page: made up for in width, so nothing jumps
  const mine = g.measureText(word).width || 1;
  const k = natural / mine;
  g.save();
  g.translate(left, box.base);
  g.scale(k, 1);
  g.fillText(word, 0, 0);
  g.restore();
  const px = g.getImageData(0, 0, canvas.width, canvas.height).data;
  const runs: [number, number][][] = [];
  for (let r = 0; r < rows; r++) {
    const y = clamp(Math.round((r + 0.5) * pitch * d), 0, canvas.height - 1);
    const list: [number, number][] = [];
    let from = -1;
    for (let x = 0; x <= canvas.width; x++) {
      const on = x < canvas.width && px[(y * canvas.width + x) * 4 + 3] > 110;
      if (on && from < 0) from = x;
      if (!on && from >= 0) {
        list.push([from / d, x / d]);
        from = -1;
      }
    }
    runs.push(list);
  }
  return { canvas, runs };
}

/** Pairs up the ink on one level of two words, in order; where there is more on one side, the other's is parted. */
function pair(a: [number, number][], b: [number, number][], mid: number): { a: [number, number]; b: [number, number] }[] {
  if (!a.length && !b.length) return [];
  const part = (few: [number, number][], n: number): [number, number][] => {
    if (!few.length) return Array.from({ length: n }, () => [mid, mid]);
    const total = few.reduce((s, r) => s + r[1] - r[0], 0) || 1;
    // the longest are parted into the most
    const share = few.map((r) => Math.max(1, Math.floor(((r[1] - r[0]) / total) * n)));
    let left = n - share.reduce((s, v) => s + v, 0);
    for (let i = 0; left !== 0; i = (i + 1) % few.length) {
      if (left > 0) { share[i]++; left--; }
      else if (share[i] > 1) { share[i]--; left++; }
      else if (share.every((v) => v === 1)) break;
    }
    return few.flatMap((r, i) => Array.from({ length: share[i] }, (_, j): [number, number] => [r[0] + ((r[1] - r[0]) * j) / share[i], r[0] + ((r[1] - r[0]) * (j + 1)) / share[i]]));
  };
  const n = Math.max(a.length, b.length);
  const [p, q] = [a.length === n ? a : part(a, n), b.length === n ? b : part(b, n)];
  return p.map((r, i) => ({ a: r, b: q[i] }));
}

/* ------------------------------------------------------------------ the part */

export function Reword({ words, look, hold = 2400, duration, rounds = 3, rule = true, index, onIndexChange, className, style, ...props }: RewordProps) {
  const id = `sewn-${useId().replace(/[^\w-]/g, "")}`;
  const how: RewordLook = look === "sewn" || !look ? (words.every(sews) ? "sewn" : "woven") : look;
  const time = duration ?? (how === "sewn" ? 2100 : 980);
  const [own, setOwn] = useState(0);
  const at = words.length ? clamp(index ?? own, 0, words.length - 1) : 0;
  const word = words[at] ?? "";
  /** The word on the page. It changes over once the next one is in its place. */
  const [shown, setShown] = useState(word);
  const slot = useRef<HTMLSpanElement>(null);
  const text = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const m = useRef({ raf: 0, timer: undefined as ReturnType<typeof setTimeout> | undefined, seen: false, over: false, turns: 0 });
  const tell = useRef(onIndexChange);
  tell.current = onIndexChange;

  const now = useMemo(() => (how === "sewn" ? sew(shown) : null), [how, shown]);
  /** The word on its way in, while there is one. */
  const [coming, setComing] = useState<{ word: string; sewn: Sewn } | null>(null);

  /* sewn: out comes the thread, and in it goes again */
  useIsoLayout(() => {
    if (how !== "sewn" || shown === word) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !m.current.seen || document.hidden) {
      setShown(word);
      return;
    }
    if (coming?.word !== word) {
      setComing({ word, sewn: sew(word) });
      return;
    }
    const s = m.current;
    const box = slot.current!;
    const el = svg.current!;
    const needle = el.querySelector<SVGGElement>(".moon-reword-needle")!;
    /** Each piece of a word, how long it is, and how far along the whole of it it begins. */
    const measure = (which: string) => {
      let from = 0;
      return [...el.querySelectorAll<SVGPathElement>(`[data-cut="${which}"] path`)].map((path) => {
        const long = path.getTotalLength();
        from += long;
        return { path, long, from: from - long };
      });
    };
    const [old, next] = [measure("now"), measure("next")];
    const all = (list: typeof old) => list.reduce((n, p) => n + p.long, 0);
    const show = (list: typeof old, far: number) =>
      list.forEach((p) => {
        const seen = clamp(far - p.from, 0, p.long);
        // a round end is drawn even where no thread is out yet, so a piece that hasn’t begun isn’t drawn at all
        p.path.setAttribute("visibility", seen > 0.05 ? "visible" : "hidden");
        p.path.setAttribute("stroke-dasharray", `${seen} ${p.long + 20}`);
      });
    const point = (list: typeof old, far: number) => {
      const p = list.find((q) => far <= q.from + q.long) ?? list[list.length - 1];
      return p ? p.path.getPointAtLength(clamp(far - p.from, 0, p.long)) : { x: 0, y: FOOT };
    };
    const [wideA, wideB] = [room(now!, rule), room(coming.sewn, rule)];
    const [longA, longB] = [all(old), all(next)];
    let lean = Number(needle.dataset.lean ?? 172);
    let past = false;
    const began = performance.now();
    const frame = (when: number) => {
      const t = clamp((when - began) / time, 0, 1);
      // pulling out is quicker than putting in
      const out = ease(clamp(t / 0.38, 0, 1));
      const into = clamp((t - 0.4) / 0.6, 0, 1);
      const put = into < 1 ? into * 0.72 + 0.28 * ease(into) : 1;
      const [a, b] = [longA * (1 - out), longB * put];
      show(old, a);
      show(next, b);
      const list = t < 0.4 ? old : next;
      const far = t < 0.4 ? a : b;
      const [p, q] = [point(list, far), t < 0.4 ? point(list, Math.max(0, far - 14)) : point(list, Math.min(longB, far + 14))];
      const want = Math.hypot(q.x - p.x, q.y - p.y) > 1 ? (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI : lean;
      // a hand doesn’t turn a needle as sharply as the letter turns
      lean += ((((want - lean) % 360) + 540) % 360 - 180) * (t > 0.985 ? 0.4 : 0.13);
      needle.setAttribute("transform", `translate(${p.x} ${p.y}) rotate(${lean})`);
      box.style.width = `${wideA + (wideB - wideA) * ease(clamp((t - 0.16) / 0.5, 0, 1))}em`;
      past = t > 0.4;
      if (t < 1) s.raf = requestAnimationFrame(frame);
      else {
        setShown(word);
        setComing(null);
      }
    };
    box.setAttribute("data-lines", "");
    s.raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(s.raf);
      box.removeAttribute("data-lines");
      // asked for yet another word: on from whichever this was nearer to
      if (past) setShown(word);
    };
  }, [how, word, shown, coming, time, rule]);

  /* woven or plain: from the word that is there to the word that is wanted */
  useIsoLayout(() => {
    if (how === "sewn" || shown === word) return;
    const s = m.current;
    const el = text.current!;
    const box = slot.current!;
    const c = canvas.current!;
    const finish = () => {
      cancelAnimationFrame(s.raf);
      box.style.width = "";
      box.removeAttribute("data-lines");
      c.getContext("2d")!.clearRect(0, 0, c.width, c.height);
    };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !s.seen || document.hidden) {
      setShown(word);
      return;
    }
    const css = getComputedStyle(el);
    const size = parseFloat(css.fontSize);
    const scale = el.getBoundingClientRect().width / (el.offsetWidth || 1) || 1;
    const wideA = parseFloat(css.width);
    // measured where it stands, so it is as wide as it will be
    const probe = el.cloneNode() as HTMLElement;
    probe.textContent = word;
    probe.style.cssText = "position:absolute;visibility:hidden;white-space:pre";
    box.append(probe);
    const wideB = parseFloat(getComputedStyle(probe).width);
    probe.remove();

    // room for a letter that leans out of its place, but never past the side of the page. In a line that is
    // centred, the place itself moves across as the word gets shorter, by no more than what it loses
    const place = el.getBoundingClientRect();
    const wide = Math.max(wideA, wideB);
    const sides = Math.min(place.left, document.documentElement.clientWidth - place.left - wide * scale);
    const room = sides / scale - Math.abs(wideA - wideB) - 1;
    const pad = clamp(room, 0, size * (how === "woven" ? 0.1 : 0.3));
    const h = size * 1.5;
    const w = wide + pad * 2;
    // where the baseline is, from the top of the word's place: an empty box stands on it
    const foot = document.createElement("span");
    foot.style.cssText = "display:inline-block;width:0;height:0";
    el.append(foot);
    // and a browser sets letters on a whole pixel, wherever the line falls
    const top = (Math.round(foot.getBoundingClientRect().bottom) - box.getBoundingClientRect().top) / scale;
    foot.remove();
    const inset = el.offsetLeft;
    const base = Math.round(size * 1.08);
    const d = Math.min(2.5, (devicePixelRatio || 1) * Math.max(1, scale));
    const pitch = Math.max(2.4, size / (how === "woven" ? 20 : 14));
    const rows = Math.floor(h / pitch);
    const rtl = css.direction === "rtl";
    // the words share the end the line is read from
    const A = cutWord(shown, css, d, { w, h, pad, base }, rows, pitch, wideA, rtl ? w - pad - wideA : pad);
    const B = cutWord(word, css, d, { w, h, pad, base }, rows, pitch, wideB, rtl ? w - pad - wideB : pad);
    const lines = A.runs.map((r, i) => pair(r, B.runs[i], rtl ? w - pad - Math.min(wideA, wideB) / 2 : pad + Math.min(wideA, wideB) / 2));
    c.width = Math.ceil(w * d);
    c.height = Math.ceil(h * d);
    c.style.width = `${w}px`;
    c.style.height = `${h}px`;
    c.style.top = `${top - base}px`;
    c.style[rtl ? "right" : "left"] = `${inset - pad}px`;
    c.style[rtl ? "left" : "right"] = "auto";
    const g = c.getContext("2d")!;
    const look = getComputedStyle(box);
    const ink = how === "woven" ? look.color : css.color;
    const live = how === "woven" ? "" : look.getPropertyValue("--moon-reword-line").trim();
    box.setAttribute("data-lines", "");
    el.style.width = `${wideA}px`;
    let past = false;
    const t0 = performance.now();
    const frame = (now: number) => {
      const t = clamp((now - t0) / time, 0, 1);
      g.setTransform(d, 0, 0, d, 0, 0);
      g.clearRect(0, 0, w, h);
      const width = wideA + (wideB - wideA) * ease(clamp((t - 0.14) / 0.7, 0, 1));
      el.style.width = `${width}px`;
      for (let r = 0; r < rows; r++) {
        if (!lines[r].length) continue;
        // from the top line down, each a moment behind the one above
        const late = (r / rows) * 0.2;
        const q = clamp((t - late) / 0.8, 0, 1);
        const y = r * pitch;
        const slide = ease(clamp((q - 0.2) / 0.6, 0, 1));
        const thick = 1 - (1 - THIN) * soft(0, 0.24, q) * (1 - soft(0.76, 1, q));
        g.save();
        g.beginPath();
        g.rect(0, y, w, pitch + (thick > 0.995 ? 0.4 : 0));
        g.clip();
        if (slide <= 0 || slide >= 1) {
          // still a word: its own letters, with the light let in between the lines
          const k = slide <= 0 ? A : B;
          g.beginPath();
          const gap = (pitch * (1 - thick)) / 2;
          g.rect(0, y + gap, w, pitch - gap * 2 + (thick > 0.995 ? 0.4 : 0));
          g.clip();
          g.drawImage(k.canvas, 0, 0, w, h);
        } else {
          g.fillStyle = "#000";
          const tall = pitch * thick;
          for (const { a, b } of lines[r]) {
            const x0 = a[0] + (b[0] - a[0]) * slide;
            const x1 = a[1] + (b[1] - a[1]) * slide;
            if (x1 - x0 < 0.3) continue;
            g.beginPath();
            g.roundRect(x0, y + (pitch - tall) / 2, x1 - x0, tall, Math.min(tall / 2, (x1 - x0) / 2));
            g.fill();
          }
        }
        g.restore();
      }
      // the ink: the text's own, and while the lines are on the move, the live colour
      g.globalCompositeOperation = "source-in";
      g.fillStyle = ink;
      g.fillRect(0, 0, w, h);
      if (live) {
        g.globalCompositeOperation = "source-atop";
        g.globalAlpha = soft(0.04, 0.3, t) * (1 - soft(0.7, 0.98, t));
        g.fillStyle = live;
        g.fillRect(0, 0, w, h);
        g.globalAlpha = 1;
      }
      g.globalCompositeOperation = "source-over";
      past = t > 0.55;
      if (t < 1) s.raf = requestAnimationFrame(frame);
      else {
        setShown(word);
        requestAnimationFrame(finish);
      }
    };
    s.raf = requestAnimationFrame(frame);
    return () => {
      finish();
      el.style.width = "";
      // asked for yet another word: on from whichever this was nearer to
      if (past) setShown(word);
    };
  }, [how, word, shown, time]);

  /* going through them */
  const count = words.length;
  const next = useCallback(() => {
    const s = m.current;
    clearTimeout(s.timer);
    if (index !== undefined || count < 2 || !s.seen || s.over || document.hidden) return;
    if (rounds > 0 && s.turns >= rounds) return;
    s.timer = setTimeout(() => {
      setOwn((o) => {
        const to = (o + 1) % count;
        if (to === 0) s.turns++;
        queueMicrotask(() => tell.current?.(to));
        return to;
      });
    }, hold);
  }, [index, count, rounds, hold]);
  useEffect(() => {
    if (shown === word) next();
  }, [shown, word, next]);
  useEffect(() => {
    const s = m.current;
    const eye = new IntersectionObserver(([e]) => {
      s.seen = e.isIntersecting;
      next();
    });
    eye.observe(slot.current!);
    document.addEventListener("visibilitychange", next);
    return () => {
      eye.disconnect();
      document.removeEventListener("visibilitychange", next);
      clearTimeout(s.timer);
    };
  }, [next]);

  const way = (s: Sewn | undefined | null) => (s ? [...s.strokes, tail(s, rule)] : []);
  const [pieces, more] = [way(now), way(coming?.sewn)];
  // and how the thread looks there: in stitches, and what is left of it loose
  const sewnAs = useMemo(() => [now, coming?.sewn].map((s) => (s ? [...s.strokes.flatMap((d) => strands(d)), ...(rule ? strands(tail(s, rule), { wide: 4.4, stitch: 0 }) : [])] : [])), [now, coming, rule]);
  const wide = Math.max(now?.width ?? 0, coming?.sewn.width ?? 0);
  return (
    <span
      ref={slot}
      data-slot="moon-reword"
      data-look={how}
      data-rule={rule ? undefined : "none"}
      className={cn("moon-reword", className)}
      style={now && !coming ? { width: `${room(now, rule).toFixed(3)}em`, ...style } : style}
      onPointerEnter={(e) => {
        if (e.pointerType !== "mouse") return;
        m.current.over = true;
        clearTimeout(m.current.timer);
      }}
      onPointerLeave={() => {
        m.current.over = false;
        next();
      }}
      {...props}
    >
      <span ref={text} className="moon-reword-text">{shown}</span>
      {now ? (
        <svg ref={svg} aria-hidden focusable="false" className="moon-reword-thread" viewBox={`0 ${TALL[0]} ${wide} ${TALL[1]}`} style={{ width: `${(wide * EM).toFixed(3)}em`, height: `${(TALL[1] * EM).toFixed(3)}em`, top: `calc(50% - ${((FOOT - TALL[0]) * EM - 0.35).toFixed(3)}em)` }}>
          {coming && (
            <defs>
              {(["now", "next"] as const).map((k) => (
                <mask key={k} id={`${id}-${k}`} maskUnits="userSpaceOnUse" x={-90} y={-60} width={wide + 220} height={240}>
                  <g data-cut={k} fill="none" stroke="#fff" strokeWidth={9} strokeLinecap="round" strokeLinejoin="round">
                    {(k === "now" ? pieces : more).map((d, i) => (
                      <path key={i} d={d} visibility={k === "now" ? undefined : "hidden"} />
                    ))}
                  </g>
                </mask>
              ))}
            </defs>
          )}
          {sewnAs.map((stitches, k) => (
            <g key={k} data-layer={k ? undefined : "thread"} mask={coming ? `url(#${id}-${k ? "next" : "now"})` : undefined}>
              {stitches.map((d, i) => (
                <path key={i} className="moon-reword-stitch" d={d} />
              ))}
            </g>
          ))}
          <Needle at={now} rule={rule} />
        </svg>
      ) : (
        <canvas ref={canvas} aria-hidden />
      )}
    </span>
  );
}

/** Where the thread ends there is a needle, with its eye on the end of it. At rest it lies through the paper, under the word. */
function Needle({ at, rule }: { at: Sewn; rule: boolean }) {
  const [x, y, lean] = rule ? [Math.max(at.width * 0.34, 34), 82, 172] : [at.end[0], at.end[1], -24];
  return (
    <g className="moon-reword-needle" data-lean={lean} transform={`translate(${x} ${y}) rotate(${lean})`}>
      <path data-layer="steel" d="M-8.8 0C-8.8 -2.4 -2.5 -2.7 7.5 -2.4L29 -2L52 0L29 2L7.5 2.4C-2.5 2.7 -8.8 2.4 -8.8 0Z" />
      <path data-layer="shade" d="M8 0.6L30 0.5L48 0.1L30 1.5L8 2Z" />
      <ellipse data-layer="eye" cx={-0.6} rx={5.4} ry={1} />
    </g>
  );
}

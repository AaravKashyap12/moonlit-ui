"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./reword.css";

/*
 * Reword: one word in a sentence, changing.
 *
 * Nothing scrolls past and nothing fades. The word thins until it is only level lines, as a word in an
 * engraving is; the lines slide along, stretch and part until they are where the next word needs them; and
 * they thicken into it. The rest of the sentence moves up to make room.
 *
 * At rest it is ordinary text, in your typeface, that can be selected and read aloud. The lines are drawn on
 * a canvas over it and only while a word is changing. They are found by looking along each level of the two
 * words for where there is ink, so it works in any alphabet, at any size.
 *
 * It goes through the words a few times and then stays on the first, because a sentence that never holds
 * still can't be read. It waits while a pointer rests on it, and out of sight.
 */

export type RewordProps = Omit<React.ComponentProps<"span">, "children"> & {
  words: readonly string[];
  /** Milliseconds each word stays. */
  hold?: number;
  /** Milliseconds a change takes. */
  duration?: number;
  /** Times through the list before it rests on the first word. 0 goes on for ever. */
  rounds?: number;
  /** The line under the word, as long as the word is, which says that this is the part that changes. */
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

export function Reword({ words, hold = 2100, duration = 980, rounds = 3, rule = true, index, onIndexChange, className, style, ...props }: RewordProps) {
  const [own, setOwn] = useState(0);
  const at = words.length ? clamp(index ?? own, 0, words.length - 1) : 0;
  const word = words[at] ?? "";
  /** The word on the page. It changes over once the lines have filled in. */
  const [shown, setShown] = useState(word);
  const slot = useRef<HTMLSpanElement>(null);
  const text = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const m = useRef({ raf: 0, timer: undefined as ReturnType<typeof setTimeout> | undefined, seen: false, over: false, turns: 0 });
  const tell = useRef(onIndexChange);
  tell.current = onIndexChange;

  /* from the word that is there to the word that is wanted */
  useIsoLayout(() => {
    if (shown === word) return;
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
    const wideA = parseFloat(getComputedStyle(box).width);
    // measured where it stands, so it is as wide as it will be
    const probe = el.cloneNode() as HTMLElement;
    probe.textContent = word;
    probe.style.cssText = "position:absolute;visibility:hidden;white-space:pre";
    box.append(probe);
    const wideB = parseFloat(getComputedStyle(probe).width);
    probe.remove();

    // room for a letter that leans out of its place, but never past the side of the page. In a line that is
    // centred, the place itself moves across as the word gets shorter, by no more than what it loses
    const place = box.getBoundingClientRect();
    const wide = Math.max(wideA, wideB);
    const sides = Math.min(place.left, document.documentElement.clientWidth - place.left - wide * scale);
    const room = sides / scale - Math.abs(wideA - wideB) - 1;
    const pad = clamp(room, 0, size * 0.3);
    const h = size * 1.5;
    const w = wide + pad * 2;
    // where the baseline is, from the top of the word's place: an empty box stands on it
    const foot = document.createElement("span");
    foot.style.cssText = "display:inline-block;width:0;height:0";
    el.append(foot);
    // and a browser sets letters on a whole pixel, wherever the line falls
    const top = (Math.round(foot.getBoundingClientRect().bottom) - box.getBoundingClientRect().top) / scale;
    foot.remove();
    const base = Math.round(size * 1.08);
    const d = Math.min(2.5, (devicePixelRatio || 1) * Math.max(1, scale));
    const pitch = Math.max(2.4, size / 14);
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
    c.style[rtl ? "right" : "left"] = `${-pad}px`;
    c.style[rtl ? "left" : "right"] = "auto";
    const g = c.getContext("2d")!;
    const ink = css.color;
    const live = getComputedStyle(box).getPropertyValue("--moon-reword-ink").trim();
    box.setAttribute("data-lines", "");
    box.style.width = `${wideA}px`;
    let past = false;
    const t0 = performance.now();
    const frame = (now: number) => {
      const t = clamp((now - t0) / duration, 0, 1);
      g.setTransform(d, 0, 0, d, 0, 0);
      g.clearRect(0, 0, w, h);
      const width = wideA + (wideB - wideA) * ease(clamp((t - 0.14) / 0.7, 0, 1));
      box.style.width = `${width}px`;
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
      // asked for yet another word: on from whichever this was nearer to
      if (past) setShown(word);
    };
  }, [word, shown, duration]);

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

  return (
    <span
      ref={slot}
      data-slot="moon-reword"
      data-rule={rule ? undefined : "none"}
      className={cn("moon-reword", className)}
      style={style}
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
      <canvas ref={canvas} aria-hidden />
    </span>
  );
}

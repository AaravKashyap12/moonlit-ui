"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./skim.css";

/*
 * Skim: a long text you can read by its important sentences.
 *
 * You say which sentences matter by putting two asterisks round them. Skimming leaves those where they can be
 * read and thins everything between them to lines, as print looks from across a room: as many lines as there
 * were, with the gaps where the words end, so you can see how much is folded away. Press any of it to read it.
 *
 * Nothing is rewritten and nothing is hidden for good. The words that stay walk to their new places, so the
 * eye can go with them. When all of it is shown it is ordinary paragraphs of ordinary text.
 */

export type SkimProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** The text. A blank line parts two paragraphs, and **these** are round the sentences that matter. */
  text: string;
  skim?: boolean;
  defaultSkim?: boolean;
  onSkimChange?: (skim: boolean) => void;
  /** Words read in a minute, for the times on the buttons. */
  pace?: number;
};

type Part = { key: boolean; text: string; id: string };
type Box = { x: number; y: number; w: number; h: number };

const useIsoLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;
const read = (text: string): Part[][] =>
  text.trim().split(/\n\s*\n/).map((p, i) =>
    p.replace(/\s+/g, " ").split(/(\*\*.+?\*\*)/).filter((s) => s.trim()).map((s, j) => ({ key: s.startsWith("**"), text: s.replace(/\*\*/g, "").trim(), id: `${i}.${j}` })));
const count = (s: string) => s.split(/\s+/).filter(Boolean).length;
const sentences = (s: string) => Math.max(1, (s.match(/[.!?…。！？]+(?=\s|$)/g) ?? []).length);
const lasts = (words: number, pace: number) => { const s = (words / pace) * 60; return s < 50 ? `${Math.max(5, Math.round(s / 5) * 5)} s` : `${Math.max(1, Math.round(s / 60))} min`; };

/** The text as it looks from too far away to read: each line as a run of dashes, a dash to a word. */
function far(text: string, wide: number): { d: string; len: number }[] {
  const out: { d: string; len: number }[] = [];
  let d = "M0 .5";
  let x = 0;
  for (const w of text.split(" ")) {
    if (x && x + w.length > wide) {
      out.push({ d, len: x - 1 });
      d = "M0 .5";
      x = 0;
    }
    d += `h${w.length}m1 0`;
    x += w.length + 1;
  }
  out.push({ d, len: x - 1 });
  return out;
}

export function Skim({ text, skim, defaultSkim = false, onSkimChange, pace = 230, className, ...props }: SkimProps) {
  const pages = useMemo(() => read(text), [text]);
  const [own, setOwn] = useState(defaultSkim);
  const on = skim ?? own;
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const [wide, setWide] = useState(72);
  const root = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const id = useId();
  const words = useMemo(() => {
    const all = pages.flat();
    return { all: all.reduce((s, p) => s + count(p.text), 0), key: all.filter((p) => p.key).reduce((s, p) => s + count(p.text), 0) };
  }, [pages]);

  /** Where everything is: words that stay, lines of text, and dashes. */
  const before = useRef<{ boxes: Map<string, Box[]>; tall: number } | null>(null);
  const look = useCallback(() => {
    const b = body.current!;
    const o = b.getBoundingClientRect();
    const boxes = new Map<string, Box[]>();
    const box = (r: DOMRect): Box => ({ x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height });
    b.querySelectorAll<HTMLElement>("[data-w]").forEach((el) => boxes.set(el.dataset.w!, [box(el.getBoundingClientRect())]));
    b.querySelectorAll<HTMLElement>("[data-far]").forEach((el) => boxes.set(`far ${el.dataset.far}`, [...el.querySelectorAll("svg")].map((s) => box(s.getBoundingClientRect()))));
    b.querySelectorAll<HTMLElement>("[data-near]").forEach((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      const lines: Box[] = [];
      for (const r of range.getClientRects()) {
        const last = lines[lines.length - 1];
        const q = box(r);
        if (last && Math.abs(last.y - q.y) < 4) last.w = Math.max(last.x + last.w, q.x + q.w) - last.x;
        else if (q.w > 1) lines.push(q);
      }
      boxes.set(`near ${el.dataset.near}`, lines);
    });
    return { boxes, tall: b.offsetHeight };
  }, []);

  const go = (next: () => void) => {
    before.current = look();
    next();
  };
  const set = (to: boolean) => {
    if (to === on) return;
    go(() => {
      if (skim === undefined) setOwn(to);
      setOpen(new Set());
      onSkimChange?.(to);
    });
  };

  useIsoLayout(() => {
    const was = before.current;
    before.current = null;
    if (!was || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const b = body.current!;
    const now = look();
    const ease = "cubic-bezier(0.42, 0, 0.1, 1)";
    const all: Animation[] = [];
    const ghosts: Element[] = [];
    const time = 720;
    all.push(b.animate([{ height: `${was.tall}px` }, { height: `${now.tall}px` }], { duration: time, easing: ease }));
    b.querySelectorAll<HTMLElement>("[data-w]").forEach((el) => {
      const [a, z] = [was.boxes.get(el.dataset.w!)?.[0], now.boxes.get(el.dataset.w!)![0]];
      // the first words of a sentence walk; any that were on its next line would have to cross them, and fade instead
      const first = el.dataset.w!.replace(/\d+$/, "0");
      const [fa, fz] = [was.boxes.get(first)?.[0], now.boxes.get(first)?.[0]];
      const turned = a && fa && fz && Math.abs((a.y - fa.y) - (z.y - fz.y)) > 6;
      if (turned) all.push(el.animate([{ opacity: 0 }, { opacity: 0, offset: 0.45 }, { opacity: 1 }], { duration: time, easing: "linear" }));
      else if (a && Math.abs(a.x - z.x) + Math.abs(a.y - z.y) > 0.5) all.push(el.animate([{ left: `${a.x - z.x}px`, top: `${a.y - z.y}px` }, { left: "0px", top: "0px" }], { duration: time, easing: ease }));
    });
    /** A dash takes the place of a line of print: as wide, and as tall as its small letters. */
    const at = (line: Box, dash: Box) => `translate(${line.x - dash.x}px, ${line.y + line.h * 0.52 - dash.y - dash.h / 2}px) scale(${(line.w / dash.w).toFixed(4)}, ${((line.h * 0.34) / dash.h).toFixed(2)})`;
    // print that thins to dashes
    b.querySelectorAll<HTMLElement>("[data-far]").forEach((el) => {
      const lines = was.boxes.get(`near ${el.dataset.far}`);
      const old = was.boxes.get(`far ${el.dataset.far}`);
      const dashes = now.boxes.get(`far ${el.dataset.far}`)!;
      el.querySelectorAll("svg").forEach((s, i) => {
        if (lines?.length) all.push(s.animate([{ transform: at(lines[Math.min(i, lines.length - 1)], dashes[i]), opacity: 0.55 }, { opacity: 1, offset: 0.4 }, { transform: "none", opacity: 1 }], { duration: time, easing: ease }));
        else if (old?.[i]) all.push(s.animate([{ transform: `translate(${old[i].x - dashes[i].x}px, ${old[i].y - dashes[i].y}px)` }, { transform: "none" }], { duration: time, easing: ease }));
      });
    });
    // dashes that thicken into print, and fade as it can be read
    b.querySelectorAll<HTMLElement>("[data-near]").forEach((el) => {
      const dashes = was.boxes.get(`far ${el.dataset.near}`);
      const old = was.boxes.get(`near ${el.dataset.near}`);
      const lines = now.boxes.get(`near ${el.dataset.near}`)!;
      if (dashes?.length && lines.length) {
        all.push(el.animate([{ opacity: 0 }, { opacity: 0, offset: 0.35 }, { opacity: 1 }], { duration: time, easing: "linear" }));
        lines.forEach((l, i) => {
          const d = dashes[Math.min(i, dashes.length - 1)];
          const g = document.createElement("i");
          g.className = "moon-skim-ghost";
          g.style.cssText = `left:${d.x}px;top:${d.y}px;width:${d.w}px;height:${d.h}px`;
          b.append(g);
          ghosts.push(g);
          all.push(g.animate([{ transform: "none", opacity: 1 }, { opacity: 0.5, offset: 0.4 }, { transform: at(l, d), opacity: 0 }], { duration: time, easing: ease, fill: "forwards" }));
        });
      } else if (old?.[0] && lines[0]) all.push(el.animate([{ left: `${old[0].x - lines[0].x}px`, top: `${old[0].y - lines[0].y}px` }, { left: "0px", top: "0px" }], { duration: time, easing: ease }));
    });
    b.setAttribute("data-moving", "");
    const end = setTimeout(() => {
      ghosts.forEach((g) => g.remove());
      b.removeAttribute("data-moving");
    }, time + 20);
    return () => {
      clearTimeout(end);
      all.forEach((a) => a.cancel());
      ghosts.forEach((g) => g.remove());
      b.removeAttribute("data-moving");
    };
  }, [on, open, look]);

  // changed from outside: where everything was has to be looked up now, while it is still there
  if (skim !== undefined && body.current && body.current.hasAttribute("data-on") !== skim) before.current ??= look();

  /* as many letters to a line as the text has */
  useIsoLayout(() => {
    const b = body.current!;
    const fit = () => setWide(Math.max(20, Math.floor(b.clientWidth / (parseFloat(getComputedStyle(b).fontSize) * 0.468))));
    fit();
    const size = new ResizeObserver(fit);
    size.observe(b);
    return () => size.disconnect();
  }, []);

  return (
    <div ref={root} data-slot="moon-skim" className={cn("moon-skim", className)} {...props}>
      <div role="group" aria-label="How much to show" className="moon-skim-choose" data-on={on || undefined}>
        <button type="button" aria-pressed={!on} aria-controls={id} onClick={() => set(false)}>Read all <span>{lasts(words.all, pace)}</span></button>
        <button type="button" aria-pressed={on} aria-controls={id} onClick={() => set(true)}>Skim <span>{lasts(words.key, pace)}</span></button>
      </div>
      <div ref={body} id={id} className="moon-skim-body" data-on={on || undefined}>
        {pages.map((parts, i) => (
          <div key={i} className="moon-skim-page">
            {parts.map((p, j) => {
              const gap = j && !on ? " " : "";
              if (p.key) return <span key={p.id} className="moon-skim-key">{gap}{p.text.split(" ").map((w, k) => <span key={k}>{k ? " " : ""}<span data-w={`${p.id}.${k}`} className="moon-skim-word">{w}</span></span>)}</span>;
              if (!on || open.has(p.id)) return <span key={p.id} className="moon-skim-rest">{gap}<span data-near={p.id} className="moon-skim-word">{p.text}</span></span>;
              const n = sentences(p.text);
              return (
                <button key={p.id} type="button" className="moon-skim-far" data-far={p.id} aria-label={`Show ${n} more ${n === 1 ? "sentence" : "sentences"}`} onClick={() => go(() => setOpen((o) => new Set(o).add(p.id)))}>
                  {far(p.text, wide).map((l, k) => <svg key={k} aria-hidden viewBox={`0 0 ${l.len} 1`} preserveAspectRatio="none" style={{ width: `${Math.min(100, (l.len / wide) * 100).toFixed(2)}%` }}><path d={l.d} vectorEffect="non-scaling-stroke" /></svg>)}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

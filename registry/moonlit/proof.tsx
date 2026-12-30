"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Check, Undo2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import "./moonlit.css";
import "./proof.css";

/*
 * Proof: what to change in a piece of writing, marked on it in red pencil.
 *
 * Give it the words as they were and as they should be. What goes is struck through with the printer's loop
 * at the end of the stroke; what comes is written above, over a caret. The text underneath stays as it was,
 * so it can still be read. Press a mark to take it: the old words close up, the new ones drop into the line,
 * and the pencil is gone. Press it again to put it back.
 *
 * It is a list of real insertions and deletions, so a screen reader says what is what. The strokes are drawn
 * from the size of the words and never twice alike.
 */

export type ProofProps = Omit<React.ComponentProps<"div">, "children" | "onChange"> & {
  /** The words as they are. Blank lines part the paragraphs. */
  was: string;
  /** The words as they should be. */
  now: string;
  /** Whose pencil it is. */
  by?: string;
  /** The text as it stands, each time a mark is taken or put back. */
  onChange?: (text: string, left: number) => void;
  /** Take all, and put all back. */
  controls?: boolean;
};

type Piece = { kind: "same"; text: string } | { kind: "edit"; id: number; out: string; into: string; before: string; after: string };

const useIsoLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;
/** Words, spaces, and points on their own, so that a comma can stay where it is. */
const tokens = (s: string) => s.match(/\s+|[\p{L}\p{N}\p{M}]+(?:['’\-][\p{L}\p{N}\p{M}]+)*|[^\s\p{L}\p{N}]/gu) ?? [];
const words = (s: string) => s.match(/\s+|[^\s]+/g) ?? [];

/** The longest run of words the two have in common, kept; the rest gathered into changes. */
function marks(was: string, now: string): Piece[] {
  const a = tokens(was);
  const b = tokens(now);
  let head = 0;
  while (head < a.length && head < b.length && a[head] === b[head]) head++;
  let tail = 0;
  while (tail < a.length - head && tail < b.length - head && a[a.length - 1 - tail] === b[b.length - 1 - tail]) tail++;
  const [x, y] = [a.slice(head, a.length - tail), b.slice(head, b.length - tail)];
  const [n, m] = [x.length, y.length];
  const t = new Uint16Array((n + 1) * (m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) t[i * (m + 1) + j] = x[i] === y[j] ? t[(i + 1) * (m + 1) + j + 1] + (/\S/.test(x[i]) ? 3 : 1) : Math.max(t[(i + 1) * (m + 1) + j], t[i * (m + 1) + j + 1]);
  const raw: { same: boolean; out: string; into: string }[] = [];
  const add = (same: boolean, out: string, into: string) => {
    const last = raw[raw.length - 1];
    if (last && last.same === same) {
      last.out += out;
      last.into += into;
    } else raw.push({ same, out, into });
  };
  if (head) add(true, a.slice(0, head).join(""), "");
  for (let i = 0, j = 0; i < n || j < m; ) {
    if (i < n && j < m && x[i] === y[j]) add(true, x[i++], ""), j++;
    else if (j >= m || (i < n && t[(i + 1) * (m + 1) + j] >= t[i * (m + 1) + j + 1])) add(false, x[i++], "");
    else add(false, "", y[j++]);
  }
  if (tail) add(true, a.slice(a.length - tail).join(""), "");
  // two changes with only a space between them are one
  const joined: typeof raw = [];
  raw.forEach((r, i) => {
    const last = joined[joined.length - 1];
    if (r.same && last && !last.same && /^[^\S\n]+$/.test(r.out) && raw[i + 1] && !raw[i + 1].same) {
      last.out += r.out;
      last.into += r.out;
    } else if (!r.same && last && !last.same) {
      last.out += r.out;
      last.into += r.into;
    } else joined.push({ ...r });
  });
  let id = 0;
  return joined.map((r): Piece => {
    if (r.same) return { kind: "same", text: r.out };
    // the spaces either side belong to the line, not to the change
    const lead = (s: string) => s.match(/^\s*/)![0];
    const end = (s: string) => (/\S/.test(s) ? s.match(/\s*$/)![0] : "");
    const [o, n2] = [r.out, r.into];
    return { kind: "edit", id: id++, out: o, into: n2, before: o && n2 ? (lead(o) === lead(n2) ? lead(o) : "") : lead(o || n2), after: o && n2 ? (end(o) === end(n2) ? end(o) : "") : end(o || n2) };
  });
}

const LONG = 34; // longer than this and it is written in the line, not over it
/** Text with each word marked, so it can be moved. They stay in the line, which breaks where it would. */
const set = (text: string, name: string, old = false, from?: string) =>
  words(text).map((w, k) => (/\S/.test(w) ? <span key={k} data-w={`${name}.${k}`} data-old={old ? "" : undefined} data-from={from} className="moon-proof-word">{w}</span> : w));

/** A number that is always the same for the same mark. */
const chance = (i: number, k: number) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };

/** A stroke through a word, not quite straight, with the loop that means take it out. */
function strike(w: number, h: number, id: number, loop: boolean) {
  const r = (k: number) => chance(id, k) - 0.5;
  const y = h * 0.54;
  const n = Math.max(2, Math.round(w / 46));
  let d = `M${(-1.5 + r(1) * 1.6).toFixed(1)} ${(y + 1.4 + r(2) * 2).toFixed(1)}`;
  for (let i = 1; i <= n; i++) d += ` Q${((w * (i - 0.5)) / n).toFixed(1)} ${(y + r(i + 4) * 3.4).toFixed(1)} ${((w * i) / n).toFixed(1)} ${(y + r(i + 9) * 1.8 - (i / n) * 1.5).toFixed(1)}`;
  // up and over to the left, in the space above the next word
  if (loop) d += ` c${(4 + r(20)).toFixed(1)} -0.6 ${(6.5 + r(21) * 2).toFixed(1)} -${(h * 0.3).toFixed(1)} ${(3.4 + r(22)).toFixed(1)} -${(h * 0.48).toFixed(1)} c-2 -${(h * 0.12).toFixed(1)} -8.5 -${(h * 0.06).toFixed(1)} -7.6 ${(h * 0.1).toFixed(1)} c0.8 ${(h * 0.13).toFixed(1)} 7.4 ${(h * 0.12).toFixed(1)} 12.6 ${(h * -0.04).toFixed(1)}`;
  return d;
}

export function Proof({ was, now, by, onChange, controls = true, className, ...props }: ProofProps) {
  const pieces = useMemo(() => marks(was, now), [was, now]);
  const edits = pieces.filter((p) => p.kind === "edit");
  const [taken, setTaken] = useState<ReadonlySet<number>>(new Set());
  const [key, setKey] = useState(`${was}\0${now}`);
  if (key !== `${was}\0${now}`) {
    setKey(`${was}\0${now}`);
    setTaken(new Set());
  }
  const root = useRef<HTMLDivElement>(null);
  const tell = useRef(onChange);
  tell.current = onChange;
  const left = edits.length - taken.size;

  /** Where every word was, just before something changes. */
  const before = useRef<Map<string, DOMRect> | null>(null);
  const change = (next: ReadonlySet<number>) => {
    const at = new Map<string, DOMRect>();
    root.current?.querySelectorAll<HTMLElement>("[data-w]").forEach((el) => at.set(el.dataset.w!, el.getBoundingClientRect()));
    before.current = at;
    setTaken(next);
    tell.current?.(pieces.map((p) => (p.kind === "same" ? p.text : next.has(p.id) ? p.into : p.out)).join(""), edits.length - next.size);
  };

  /* the pencil: drawn to fit the words, wherever the lines break */
  const draw = useCallback(() => {
    const r = root.current;
    if (!r) return;
    const page = r.getBoundingClientRect();
    /** What is written above, a line at a time, so nothing is written over anything else. */
    const rows = new Map<number, { el: HTMLElement; x: number; w: number; from: number }[]>();
    for (const el of r.querySelectorAll<HTMLElement>("[data-mark]")) {
      const id = Number(el.dataset.mark);
      const o = el.querySelector<HTMLElement>("[data-origin]")?.getBoundingClientRect();
      if (!o) continue;
      const lines: { l: number; t: number; r: number; b: number }[] = [];
      for (const w of el.querySelectorAll<HTMLElement>("[data-old]")) {
        const b = w.getBoundingClientRect();
        const last = lines[lines.length - 1];
        if (last && Math.abs(last.t - b.top) < b.height * 0.6) last.r = Math.max(last.r, b.right), last.l = Math.min(last.l, b.left);
        else lines.push({ l: b.left, t: b.top, r: b.right, b: b.bottom });
      }
      el.querySelectorAll<SVGPathElement>("[data-stroke]").forEach((p, i) => {
        const b = lines[i];
        p.setAttribute("d", b ? strike(b.r - b.l, b.b - b.t, id * 7 + i, i === lines.length - 1) : "");
        if (b) p.setAttribute("transform", `translate(${(b.l - o.left).toFixed(1)} ${(b.t - o.top).toFixed(1)})`);
      });
      const above = el.querySelector<HTMLElement>("[data-above]");
      if (!above) continue;
      const w = above.offsetWidth;
      const x = lines[0] ? Math.min(lines[0].l, Math.max(lines[0].l, (lines[0].l + lines[0].r - w) / 2)) : o.left - w / 2;
      const row = Math.round(o.top / 12);
      rows.set(row, [...(rows.get(row) ?? []), { el: above, x, w, from: o.left }]);
    }
    for (const row of rows.values()) {
      row.sort((a, b) => a.x - b.x);
      row.forEach((c, i) => { c.x = Math.max(c.x, page.left, i ? row[i - 1].x + row[i - 1].w + 10 : 0); });
      for (let i = row.length - 1; i >= 0; i--) row[i].x = Math.min(row[i].x, (i < row.length - 1 ? row[i + 1].x - 10 : page.right) - row[i].w);
      for (const c of row) c.el.style.left = `${(c.x - c.from).toFixed(1)}px`;
    }
  }, []);
  useIsoLayout(() => {
    const r = root.current!;
    draw();
    const size = new ResizeObserver(draw);
    size.observe(r);
    void document.fonts?.ready.then(draw);
    const eye = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      r.setAttribute("data-seen", "");
      eye.disconnect();
    }, { threshold: 0.3 });
    eye.observe(r);
    return () => {
      size.disconnect();
      eye.disconnect();
    };
  }, [draw, pieces]);

  /* the words close up, or make room, from wherever they were */
  useIsoLayout(() => {
    const from = before.current;
    before.current = null;
    draw();
    if (!from || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const all = [...root.current!.querySelectorAll<HTMLElement>("[data-w]")];
    const now = all.map((el) => el.getBoundingClientRect());
    all.forEach((el, i) => {
      const a = from.get(el.dataset.w!) ?? from.get(el.dataset.from ?? "");
      const b = now[i];
      if (!a) return void el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: "ease-out" });
      const [dx, dy] = [a.left - b.left, a.top - b.top];
      if (Math.abs(dx) + Math.abs(dy) < 0.5) return;
      const drop = el.dataset.from !== undefined && !from.has(el.dataset.w!);
      // to another line: gone from there and here
      if (Math.abs(dy) > 8 && !drop) return void el.animate([{ opacity: 0 }, { opacity: 0, offset: 0.25 }, { opacity: 1 }], { duration: 480, easing: "ease-out" });
      el.animate([{ left: `${dx}px`, top: `${dy}px`, ...(drop ? { color: "var(--moon-proof-red)" } : {}) }, { left: "0px", top: "0px" }], { duration: 480, easing: "cubic-bezier(0.2, 0.8, 0.12, 1)" });
    });
    const t0 = performance.now();
    const follow = (t: number) => {
      draw();
      raf = t - t0 < 520 ? requestAnimationFrame(follow) : 0;
    };
    raf = requestAnimationFrame(follow);
    return () => cancelAnimationFrame(raf);
  }, [taken, draw]);

  const all = left === 0;
  return (
    <div ref={root} data-slot="moon-proof" className={cn("moon-proof", className)} {...props}>
      <div className="moon-proof-text">
        {pieces.map((p, i) => {
          if (p.kind === "same") return <span key={i}>{set(p.text, `s${i}`)}</span>;
          const on = taken.has(p.id);
          const cut = (t: string) => t.slice(p.before.length, t.length - p.after.length);
          const [o, n] = [cut(p.out), cut(p.into)];
          // the space beside a word that goes, goes with it; the space beside one that comes, comes with it
          const spaced = (on ? n : o) !== "";
          const said = !o ? `Put in: ${n}` : !n ? `Take out: ${o}` : `Change ${o} to ${n}`;
          const long = n.length > LONG;
          const flip = () => { const s = new Set(taken); if (!s.delete(p.id)) s.add(p.id); change(s); };
          return (
            <span key={i}>
              {(o && n) || spaced ? p.before : p.before.slice(1)}
              <span
                role="button"
                tabIndex={0}
                data-mark={p.id}
                className="moon-proof-mark"
                aria-pressed={on}
                // both sets of words are to be seen until it is taken, so both are in the button; after that it needs telling
                aria-label={!on && o && n ? undefined : said}
                style={{ "--moon-proof-turn": `${Math.min(p.id * 110, 1400)}ms` } as React.CSSProperties}
                onClick={flip}
                onKeyDown={(e) => {
                  if (e.key !== "Enter" && e.key !== " ") return;
                  e.preventDefault();
                  flip();
                }}
              >
                {!on && <span data-origin="" data-w={`o${p.id}`} className="moon-proof-origin" aria-hidden>
                  {n && !long && <span data-above="" data-w={`a${p.id}`} className="moon-proof-above" style={{ rotate: `${((chance(p.id, 3) - 0.5) * 2.4).toFixed(2)}deg` }}>{n}</span>}
                  <svg className="moon-proof-pencil">
                    {o && [0, 1, 2, 3, 4, 5, 6, 7].map((k) => <path key={k} data-stroke="" pathLength={1} />)}
                    {n && !o && <path d="M-5 8.4 Q-1.8 3.6 0 -1.4 Q1.6 3.8 5.4 7.8" pathLength={1} />}
                  </svg>
                </span>}
                {o && !on && <del>{n && <span className="moon-proof-said">Change </span>}{set(o, `d${p.id}`, true)}{n && <span className="moon-proof-said"> to {long ? "" : n}</span>}</del>}
                {n && (on || long) && <ins data-pencil={!on || undefined}>{o && !on ? " " : ""}{set(n, `n${p.id}`, false, on && !long ? `a${p.id}` : undefined)}</ins>}
              </span>
              {(o && n) || spaced ? p.after : ""}
            </span>
          );
        })}
      </div>
      {controls && edits.length > 0 && (
        <div className="moon-proof-foot">
          <p role="status">{all ? "All taken." : `${left} ${left === 1 ? "mark" : "marks"}${by ? ` by ${by}` : ""}. Press one to take it.`}</p>
          <div>
            {taken.size > 0 && <Button variant="ghost" size="sm" onClick={() => change(new Set())}><Undo2 aria-hidden />Put back</Button>}
            {!all && <Button variant="outline" size="sm" onClick={() => change(new Set(edits.map((e) => (e as { id: number }).id)))}><Check aria-hidden />Take all</Button>}
          </div>
        </div>
      )}
    </div>
  );
}

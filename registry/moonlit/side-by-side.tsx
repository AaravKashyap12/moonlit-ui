"use client";

import { ChevronDown, ChevronUp } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./side-by-side.css";

/*
 * Side by side: what belongs together stays level.
 *
 * Put two versions of a text beside each other and scroll, and within a page
 * they are talking about different things. Here the same clause is always
 * opposite itself, whichever side you move. Between them each pair is joined;
 * where one side has something the other has not, the join runs to a point, and
 * you see where it would go.
 */

export type SidePiece = {
  /** The same on both sides for what belongs together. */
  id: string;
  /** Words are compared one by one. Anything else is shown as it is. */
  text?: string;
  heading?: string;
  children?: React.ReactNode;
};
export type SideBySideProps = Omit<React.ComponentProps<"div">, "children"> & {
  left: { label: string; pieces: SidePiece[] };
  right: { label: string; pieces: SidePiece[] };
  /** Mark the words that differ. Turned off, for two languages, only what one side lacks counts as a difference. */
  words?: boolean;
  /** What a difference is called in the count: `["change", "changes"]`. */
  noun?: [string, string];
};

type Pair = { id: string; l: number; r: number; kind: "same" | "changed" | "gone" | "new" };
/** Where in the box what you are reading is: a little above the middle. */
const LINE = 0.36;

/** Both sides in one order, as in a zip: what only one of them has is put after what comes before it there. */
function pairUp(left: SidePiece[], right: SidePiece[], words: boolean): Pair[] {
  const at = new Map(right.map((p, i) => [p.id, i]));
  const out: Pair[] = [];
  let r = 0;
  const news = (to: number) => {
    for (; r < to; r++) if (!left.some((p) => p.id === right[r].id)) out.push({ id: right[r].id, l: -1, r, kind: "new" });
  };
  left.forEach((p, l) => {
    const i = at.get(p.id);
    if (i === undefined) return out.push({ id: p.id, l, r: -1, kind: "gone" });
    news(i);
    out.push({ id: p.id, l, r: i, kind: !words || (p.text === right[i].text && p.heading === right[i].heading) ? "same" : "changed" });
    r = Math.max(r, i + 1);
  });
  news(right.length);
  return out;
}

/** The words of one side, and whether the other has them: the longest run of words they share stays plain. */
function compare(mine: string, other: string): [text: string, own: boolean][] {
  const [a, b] = [mine, other].map((t) => t.match(/\s+|[\p{L}\p{N}’'-]+|[^\s\p{L}\p{N}]/gu) ?? []);
  const t = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) t[i][j] = a[i] === b[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
  const out: [string, boolean][] = [];
  const put = (w: string, own: boolean) => {
    const last = out[out.length - 1];
    if (last && last[1] === own) last[0] += w;
    else out.push([w, own]);
  };
  for (let i = 0, j = 0; i < a.length; ) {
    if (j < b.length && a[i] === b[j]) put(a[i++], false), j++;
    else if (j < b.length && t[i][j + 1] >= t[i + 1][j]) j++;
    else put(a[i++], true);
  }
  // a space alone between two marked words is marked with them
  return out.map(([w, own], i) => [w, own || (!w.trim() && !!out[i - 1]?.[1] && !!out[i + 1]?.[1])]);
}

export function SideBySide({ left, right, words = true, noun = ["difference", "differences"], className, ...props }: SideBySideProps) {
  const box = useRef<HTMLDivElement>(null);
  const cols = useRef<(HTMLDivElement | null)[]>([null, null]);
  const joins = useRef<SVGSVGElement>(null);
  const pairs = useMemo(() => pairUp(left.pieces, right.pieces, words), [left.pieces, right.pieces, words]);
  const differ = pairs.filter((p) => p.kind !== "same");
  const [at, setAt] = useState(-1);
  /** On a narrow screen there is room for one side only, and this is it. */
  const [side, setSide] = useState<0 | 1>(1);
  const [narrow, setNarrow] = useState(false);
  /** Which side is being moved. The other one follows. */
  const lead = useRef<0 | 1>(0);
  /** Where each side was put by us. A scroll that ends anywhere else is the reader’s. */
  const put = useRef<[number, number]>([0, 0]);
  /** The top and the bottom of each pair on both sides, in the space of its own column. */
  const spots = useRef<{ top: [number, number]; end: [number, number] }[]>([]);

  const measure = useCallback(() => {
    const [a, b] = cols.current;
    if (!a || !b) return;
    const find = (c: HTMLElement, i: number) => c.querySelector<HTMLElement>(`[data-piece="${i}"]`);
    let last: [number, number] = [0, 0];
    spots.current = pairs.map((p) => {
      const [l, r] = [p.l < 0 ? null : find(a, p.l), p.r < 0 ? null : find(b, p.r)];
      // the side that has none keeps its place: just under what came before
      const top: [number, number] = [l ? l.offsetTop : last[0], r ? r.offsetTop : last[1]];
      const end: [number, number] = [l ? l.offsetTop + l.offsetHeight : top[0], r ? r.offsetTop + r.offsetHeight : top[1]];
      last = end;
      return { top, end };
    });
  }, [pairs]);

  /** The place on the other side that belongs to this place on mine. */
  const across = (y: number, from: 0 | 1): number => {
    const to = (1 - from) as 0 | 1;
    let [y0, z0] = [0, 0];
    for (const s of spots.current) {
      for (const [y1, z1] of [[s.top[from], s.top[to]], [s.end[from], s.end[to]]]) {
        if (y <= y1) return y1 === y0 ? z1 : z0 + ((y - y0) / (y1 - y0)) * (z1 - z0);
        [y0, z0] = [y1, z1];
      }
    }
    return z0 + (y - y0);
  };

  const draw = useCallback(() => {
    const [a, b] = cols.current;
    const svg = joins.current;
    if (!a || !b || !svg) return;
    const w = svg.clientWidth;
    const [up, down] = [-40, a.clientHeight + 40];
    for (const [i, s] of spots.current.entries()) {
      const path = svg.children[i] as SVGPathElement | undefined;
      if (!path) continue;
      const [l0, l1, r0, r1] = [s.top[0] - a.scrollTop, s.end[0] - a.scrollTop, s.top[1] - b.scrollTop, s.end[1] - b.scrollTop];
      if (Math.max(l1, r1) < up || Math.min(l0, r0) > down) path.setAttribute("d", "");
      // a pair that is the same: only its two edges
      else if (pairs[i].kind === "same") path.setAttribute("d", `M0 ${l0.toFixed(1)}C${w / 2} ${l0.toFixed(1)} ${w / 2} ${r0.toFixed(1)} ${w} ${r0.toFixed(1)}M0 ${l1.toFixed(1)}C${w / 2} ${l1.toFixed(1)} ${w / 2} ${r1.toFixed(1)} ${w} ${r1.toFixed(1)}`);
      // a band, whose two ends lie out of sight: when it is outlined there is no line across it
      else path.setAttribute("d", `M-3 ${l0.toFixed(1)}H0C${w / 2} ${l0.toFixed(1)} ${w / 2} ${r0.toFixed(1)} ${w} ${r0.toFixed(1)}H${w + 3}V${r1.toFixed(1)}H${w}C${w / 2} ${r1.toFixed(1)} ${w / 2} ${l1.toFixed(1)} 0 ${l1.toFixed(1)}H-3Z`);
    }
  }, [pairs]);

  /** The other side goes to where this one is. */
  const follow = useCallback(() => {
    const from = lead.current;
    const [mine, other] = [cols.current[from], cols.current[1 - from]];
    if (!mine || !other) return;
    const line = mine.clientHeight * LINE;
    // at the very top and the very bottom both are there, whatever their lengths
    const most = mine.scrollHeight - mine.clientHeight;
    const y = mine.scrollTop <= 0 ? 0 : mine.scrollTop >= most - 1 ? other.scrollHeight : across(mine.scrollTop + line, from) - line;
    other.scrollTop = y;
    put.current[1 - from] = other.scrollTop;
    put.current[from] = mine.scrollTop;
    draw();
  }, [draw]);

  useLayoutEffect(() => {
    const all = () => {
      // as in the stylesheet
      setNarrow((box.current?.clientWidth ?? 999) < 560);
      measure();
      follow();
    };
    all();
    const o = new ResizeObserver(all);
    for (const c of cols.current) if (c) o.observe(c), o.observe(c.firstElementChild!);
    return () => o.disconnect();
  }, [measure, follow, side]);
  useEffect(() => {
    const undo = cols.current.map((c, i) => {
      if (!c) return () => {};
      const scrolled = () => {
        if (Math.abs(c.scrollTop - put.current[i]) < 1.5) return draw();
        lead.current = i as 0 | 1;
        follow();
      };
      c.addEventListener("scroll", scrolled, { passive: true });
      return () => c.removeEventListener("scroll", scrolled);
    });
    return () => undo.forEach((u) => u());
  }, [follow, draw]);

  const go = (by: number) => {
    if (!differ.length) return;
    const next = at < 0 ? (by > 0 ? 0 : differ.length - 1) : (at + by + differ.length) % differ.length;
    setAt(next);
    const s = spots.current[pairs.indexOf(differ[next])];
    // move the side that has it
    const from = (differ[next].r >= 0 ? 1 : 0) as 0 | 1;
    lead.current = from;
    const c = cols.current[from]!;
    c.scrollTo({ top: s.top[from] - c.clientHeight * (LINE - 0.1), behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  const column = (which: 0 | 1) => {
    const of = which ? right : left;
    return (
      <div ref={(el) => void (cols.current[which] = el)} tabIndex={0} role="region" aria-label={of.label} data-shown={side === which ? "" : undefined} className="moon-pair-side">
        <div>
          {of.pieces.map((p, i) => {
            const pair = pairs.find((q) => (which ? q.r : q.l) === i)!;
            const other = which ? left.pieces[pair.l] : right.pieces[pair.r];
            const now = at >= 0 && differ[at] === pair;
            const parts = words && pair.kind === "changed" && p.text !== undefined && other?.text !== undefined ? compare(p.text, other.text) : null;
            const Mark = which ? "ins" : "del";
            return (
              <section key={p.id} data-piece={i} data-kind={pair.kind} data-now={now ? "" : undefined} className="moon-pair-piece">
                {p.heading && <h3>{p.heading}</h3>}
                {p.text !== undefined && <p>{parts ? parts.map(([w, own], j) => (own ? <Mark key={j}>{w}</Mark> : w)) : p.text}</p>}
                {p.children}
                {(pair.kind === "new" || pair.kind === "gone") && <span className="moon-pair-only">{pair.kind === "new" ? `Not in “${left.label}”` : `Not in “${right.label}”`}</span>}
              </section>
            );
          })}
        </div>
      </div>
    );
  };
  /** A name where there is room for both sides, and one of two buttons where there is not. */
  const name = (which: 0 | 1) =>
    narrow ? (
      <button type="button" aria-pressed={side === which} className="moon-pair-name" onClick={() => setSide(which)}>
        {(which ? right : left).label}
      </button>
    ) : (
      <span className="moon-pair-name">{(which ? right : left).label}</span>
    );
  return (
    <div ref={box} data-slot="moon-pair" className={cn("moon-pair", className)} {...props}>
      <div className="moon-pair-head">
        {name(0)}
        <span className="moon-pair-steps" hidden={!words && !differ.length}>
          <button type="button" aria-label="The difference before" disabled={!differ.length} className="moon-target" onClick={() => go(-1)}>
            <ChevronUp aria-hidden />
          </button>
          <span role="status">{differ.length ? (at < 0 ? `${differ.length} ${noun[differ.length === 1 ? 0 : 1]}` : `${at + 1} of ${differ.length}`) : "All the same"}</span>
          <button type="button" aria-label="The next difference" disabled={!differ.length} className="moon-target" onClick={() => go(1)}>
            <ChevronDown aria-hidden />
          </button>
        </span>
        {name(1)}
      </div>
      <div className="moon-pair-body">
        {column(0)}
        <svg ref={joins} aria-hidden className="moon-pair-joins">
          {pairs.map((p) => (
            <path key={`${p.id}${p.kind}`} data-kind={p.kind} data-now={at >= 0 && differ[at] === p ? "" : undefined} />
          ))}
        </svg>
        {column(1)}
      </div>
    </div>
  );
}

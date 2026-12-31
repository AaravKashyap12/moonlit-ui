"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useKeepFocus } from "./keep-focus";
import { Switch } from "./switch";
import "./moonlit.css";
import "./consent.css";

/*
 * Consent: it draws who would hear about your visit.
 *
 * Your visit is the dot. From it a string runs to every company that would be
 * told, by name. Nothing has been sent yet, so the strings are only dotted.
 * Say yes to one kind and its strings fill in; say no and they are cut, and
 * fall. The two answers are the same size, and neither is dressed up.
 */

export type ConsentKind = {
  id: string;
  /** What it is for: “Counting visits”. */
  label: string;
  /** What that means for the reader, in one line. */
  why: string;
  /** Everybody who would be told. */
  hears: string[];
};
export type ConsentChoice = Record<string, boolean>;

export type ConsentProps = Omit<React.ComponentProps<"section">, "title" | "onChange"> & {
  kinds: ConsentKind[];
  /** Called once, with the answer for every kind. */
  onSave: (choice: ConsentChoice) => void;
  title?: string;
  /** Said until there is an answer. */
  says?: React.ReactNode;
  /** The name on the dot. */
  visitLabel?: string;
  /** What was chosen before, if this has been opened again. */
  defaultChoice?: ConsentChoice;
  noLabel?: string;
  yesLabel?: string;
  someLabel?: string;
};

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/** How long the strings are left to fall before the notice goes, in ms. */
const FALL = 900;

export function Consent({
  kinds,
  onSave,
  title = "Who hears about this visit?",
  says = "Nobody yet. Nothing is sent or kept until you choose.",
  visitLabel = "You",
  defaultChoice,
  noLabel = "Tell nobody",
  yesLabel = "Tell them all",
  someLabel = "Only what I chose",
  className,
  ...props
}: ConsentProps) {
  const id = useId();
  const [choice, setChoice] = useState<ConsentChoice>(() => Object.fromEntries(kinds.map((k) => [k.id, defaultChoice?.[k.id] ?? false])));
  /** Until something is touched the strings are neither one thing nor the other. */
  const [touched, setTouched] = useState(!!defaultChoice);
  const [saving, setSaving] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  // once it is answered it goes, and the keyboard goes back to where it was
  const keep = useKeepFocus<HTMLElement>();
  const some = kinds.some((k) => choice[k.id]);
  const ends = useMemo(() => kinds.flatMap((k) => k.hears.map((name) => ({ name, kind: k.id }))), [kinds]);
  const heard = ends.filter((e) => choice[e.kind]).length;

  const save = (next: ConsentChoice) => {
    if (saving) return;
    setTouched(true);
    setChoice(next);
    setSaving(true);
    // long enough to see it done
    timer.current = window.setTimeout(() => onSave(next), calm() ? 0 : FALL);
  };
  const every = (on: boolean) => Object.fromEntries(kinds.map((k) => [k.id, on]));

  return (
    <section ref={keep} role="dialog" aria-labelledby={`${id}t`} aria-describedby={`${id}s`} data-slot="moon-consent" className={cn("moon-consent", className)} {...props}>
      <div className="moon-consent-words">
        <h2 id={`${id}t`}>{title}</h2>
        <p id={`${id}s`} aria-live="polite">
          {!touched ? says : heard === 0 ? "Nobody will be told." : `${heard} of ${ends.length} will be told.`}
        </p>
        <ul className="moon-consent-kinds">
          {kinds.map((k) => (
            <li key={k.id}>
              <label htmlFor={`${id}${k.id}`}>
                <span>
                  {k.label}{" "}
                  <span className="moon-consent-many">
                    {k.hears.length} {k.hears.length === 1 ? "company" : "companies"}
                  </span>
                </span>
                <span id={`${id}${k.id}w`}>{k.why}</span>
              </label>
              <Switch
                id={`${id}${k.id}`}
                aria-describedby={`${id}${k.id}w`}
                checked={choice[k.id]}
                disabled={saving}
                onCheckedChange={(on) => {
                  setTouched(true);
                  setChoice((c) => ({ ...c, [k.id]: on }));
                }}
              />
            </li>
          ))}
        </ul>
        {/* the same size and the same colour, whichever is wanted */}
        <div className="moon-consent-answers">
          <button type="button" onClick={() => save(every(false))}>
            {noLabel}
          </button>
          <button type="button" onClick={() => save(some && heard < ends.length ? choice : every(true))}>
            {some && heard < ends.length ? someLabel : yesLabel}
          </button>
        </div>
      </div>
      <Strings ends={ends} on={(kind) => (touched ? choice[kind] : null)} from={visitLabel} />
    </section>
  );
}

/* ---- the drawing ---- */

type P = { x: number; y: number; ox: number; oy: number };
type Rope = { state: "maybe" | "on" | "cut"; grown: number; parts: P[][]; fade: number };
const LINKS = 14;

/** A string hanging between two points, as a row of points. `upTo` is how much of the way it has got. */
function hang(a: { x: number; y: number }, b: { x: number; y: number }, upTo = 1): P[] {
  const sag = 7 + Math.abs(b.x - a.x) * 0.035;
  return Array.from({ length: LINKS }, (_, i) => {
    const t = (i / (LINKS - 1)) * upTo;
    const x = a.x + (b.x - a.x) * t;
    const y = a.y + (b.y - a.y) * (t * t * (3 - 2 * t)) + sag * 4 * t * (1 - t);
    return { x, y, ox: x, oy: y };
  });
}
const path = (ps: P[]) => ps.map((p, i) => (i === 0 ? `M${p.x.toFixed(1)} ${p.y.toFixed(1)}` : i === ps.length - 1 ? `L${p.x.toFixed(1)} ${p.y.toFixed(1)}` : `Q${p.x.toFixed(1)} ${p.y.toFixed(1)} ${((p.x + ps[i + 1].x) / 2).toFixed(1)} ${((p.y + ps[i + 1].y) / 2).toFixed(1)}`)).join("");

function Strings({ ends, on, from }: { ends: { name: string; kind: string }[]; on: (kind: string) => boolean | null; from: string }) {
  const box = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const ropes = useRef<Rope[]>([]);
  const loop = useRef(0);
  const spots = useRef<{ a: { x: number; y: number }; b: { x: number; y: number }[]; floor: number }>({ a: { x: 0, y: 0 }, b: [], floor: 200 });
  const want = ends.map((e) => on(e.kind));
  const key = want.join();

  const draw = useCallback(() => {
    const lines = svg.current?.querySelectorAll<SVGPathElement>("path");
    ropes.current.forEach((r, i) => {
      const [one, two] = [lines?.[i * 2], lines?.[i * 2 + 1]];
      if (!one || !two) return;
      one.dataset.state = two.dataset.state = r.state;
      one.setAttribute("d", r.parts[0]?.length > 1 ? path(r.parts[0]) : "");
      two.setAttribute("d", r.parts[1]?.length > 1 ? path(r.parts[1]) : "");
      one.style.opacity = two.style.opacity = r.fade < 1 ? String(r.fade) : "";
    });
  }, []);

  const run = useCallback(() => {
    if (loop.current) return;
    let last = performance.now();
    const step = (t: number) => {
      const dt = Math.min(32, t - last);
      last = t;
      const { a, b, floor } = spots.current;
      let busy = false;
      ropes.current.forEach((r, i) => {
        if (r.state === "on" && r.grown < 1) {
          r.grown = Math.min(1, r.grown + dt / 440);
          r.parts = [hang(a, b[i], 1 - (1 - r.grown) ** 3)];
          busy = true;
        } else if (r.state === "cut" && r.fade > 0) {
          busy = true;
          // each half: held at its own end, pulled down, and as long as it was
          for (let n = Math.max(1, Math.round(dt / 8)); n > 0; n--)
            r.parts.forEach((ps, side) => {
              const len = r.grown;
              for (const p of ps) {
                const [vx, vy] = [(p.x - p.ox) * 0.985, (p.y - p.oy) * 0.985];
                [p.ox, p.oy] = [p.x, p.y];
                p.x += vx;
                p.y = Math.min(floor, p.y + vy + 0.085);
              }
              for (let k = 0; k < 5; k++) {
                for (let j = 1; j < ps.length; j++) {
                  const [p, q] = [ps[j - 1], ps[j]];
                  const [dx, dy] = [q.x - p.x, q.y - p.y];
                  const d = Math.hypot(dx, dy) || 1;
                  const off = ((d - len) / d) * 0.5;
                  p.x += dx * off;
                  p.y += dy * off;
                  q.x -= dx * off;
                  q.y -= dy * off;
                }
                // the reader’s half stays tied to them; the other lets go a moment later, and falls
                if (side === 0) [ps[0].x, ps[0].y] = [a.x, a.y];
                else if (r.fade > 0.72) [ps[ps.length - 1].x, ps[ps.length - 1].y] = [b[i].x, b[i].y];
              }
            });
          r.fade = Math.max(0, r.fade - dt / 1250);
        }
      });
      draw();
      loop.current = busy ? requestAnimationFrame(step) : 0;
    };
    loop.current = requestAnimationFrame(step);
  }, [draw]);

  /** Finds the dot and the names, wherever the page has put them. */
  const measure = useCallback(() => {
    const el = box.current;
    if (!el) return;
    const o = el.getBoundingClientRect();
    const rtl = getComputedStyle(el).direction === "rtl";
    const you = el.querySelector(".moon-consent-you")!.getBoundingClientRect();
    const names = [...el.querySelectorAll(".moon-consent-end")].map((n) => n.getBoundingClientRect());
    spots.current = {
      a: { x: (rtl ? you.left : you.right) - o.left, y: you.top + you.height / 2 - o.top },
      b: names.map((n) => ({ x: (rtl ? n.right : n.left) - o.left, y: n.top + n.height / 2 - o.top })),
      floor: o.height - 2,
    };
  }, []);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const settle = () => {
      measure();
      const { a, b } = spots.current;
      ropes.current = want.map((w, i) => {
        const old = ropes.current[i];
        if (old?.state === "cut" && w === false) return old;
        return { state: w === null ? "maybe" : w ? "on" : "cut", grown: 1, parts: w === false ? [] : [hang(a, b[i])], fade: w === false ? 0 : 1 };
      });
      draw();
    };
    settle();
    const o = new ResizeObserver(settle);
    o.observe(el);
    return () => o.disconnect();
    // only the first time, and when the names change: after that the strings are changed below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ends, measure, draw]);

  useEffect(() => {
    const quick = calm();
    const { a, b } = spots.current;
    let changed = false;
    want.forEach((w, i) => {
      const r = ropes.current[i];
      if (!r || !b[i]) return;
      const state = w === null ? "maybe" : w ? "on" : "cut";
      if (r.state === state) return;
      changed = true;
      if (state === "on") {
        // a string that was only dotted fills in; one that was cut is thrown again
        const again = r.state === "cut";
        Object.assign(r, { state, grown: again && !quick ? 0 : 1, fade: 1, parts: [hang(a, b[i], again && !quick ? 0.02 : 1)] });
      } else if (state === "cut") {
        const ps = hang(a, b[i]);
        const at = 5 + ((i * 3) % 4);
        const long = Math.hypot(ps[1].x - ps[0].x, ps[1].y - ps[0].y);
        const [left, right] = [ps.slice(0, at + 1), ps.slice(at).map((p) => ({ ...p }))];
        // the cut ends spring apart
        left[at].ox += 1.6;
        left[at].oy += 0.8;
        right[0].ox -= 1.6;
        Object.assign(r, { state, grown: long, fade: quick ? 0 : 1, parts: quick ? [] : [left, right] });
      } else Object.assign(r, { state, grown: 1, fade: 1, parts: [hang(a, b[i])] });
    });
    if (!changed) return;
    draw();
    if (!quick) run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, run, draw]);
  useEffect(
    () => () => {
      cancelAnimationFrame(loop.current);
      loop.current = 0;
    },
    [],
  );

  return (
    <div ref={box} className="moon-consent-drawing">
      <svg ref={svg} aria-hidden>
        {ends.map((e) => (
          <g key={e.name}>
            <path />
            <path />
          </g>
        ))}
      </svg>
      <span className="moon-consent-you">{from}</span>
      <ul aria-label="Would be told">
        {ends.map((e, i) => (
          <li key={e.name} data-on={want[i] === null ? undefined : want[i] ? "yes" : "no"} className="moon-consent-end">
            {e.name}
          </li>
        ))}
      </ul>
    </div>
  );
}

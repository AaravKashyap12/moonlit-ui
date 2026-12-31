"use client";

import { Check, Play, X } from "lucide-react";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./tour.css";

/*
 * Tour: it shows you the move once, then waits for yours.
 *
 * A blue pointer comes out, goes to the real control and does the thing: it
 * presses, types a few letters or carries something across. Nothing in the
 * page has changed; it was only showing you. Then it steps back, and the tour
 * goes on when you have done it yourself. There is no Next.
 *
 * One window in the shade travels from place to place, and the page inside it
 * is live. The words travel with it.
 */

type Target = string | React.RefObject<HTMLElement | null> | (() => HTMLElement | null);

export type TourStep = {
  /** What to use: a selector, a ref, or a function that finds it. It may not be there yet; the tour waits for it. */
  target: Target;
  title: string;
  text: React.ReactNode;
  /** What the blue pointer does. It presses unless you say otherwise. */
  show?: "press" | { type: string } | { dragTo: Target } | false;
  /** Done when this turns true. Without it, a press or some typing in the target counts. */
  when?: boolean;
};

export type TourProps = {
  steps: TourStep[];
  open?: boolean;
  defaultOpen?: boolean;
  /** The second value is true when every step was done or passed, and false when it was left early. */
  onOpenChange?: (open: boolean, finished: boolean) => void;
  onStepChange?: (step: number) => void;
  /** Said at the end. Without it the tour just goes. */
  end?: { title: string; text?: React.ReactNode };
  /** Keep the tour inside this element, which needs `position: relative`, instead of the whole window. */
  container?: HTMLElement | null;
  className?: string;
};

const GAP = 14;
const AIR = 6;
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v: number, a: number, b: number) => (a > b ? a : Math.min(b, Math.max(a, v)));
type Box = { x: number; y: number; w: number; h: number; r: number };

/** The colour a thing stands on, so that letters can be shown in it without what is written there showing through. */
function ground(el: HTMLElement | null): string {
  for (let e = el; e; e = e.parentElement) {
    const c = getComputedStyle(e).backgroundColor;
    if (c && c !== "transparent" && !/(,|\/)\s*0(\.0+)?\)$/.test(c)) return c;
  }
  return "Canvas";
}

/** Runs until it is done or told to stop. */
function tween(ms: number, signal: AbortSignal, draw: (k: number) => void) {
  return new Promise<void>((done, stop) => {
    const t0 = performance.now();
    let frame = 0;
    signal.addEventListener("abort", () => (cancelAnimationFrame(frame), stop(signal.reason)), { once: true });
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / ms);
      draw(k);
      if (k < 1) frame = requestAnimationFrame(step);
      else done();
    };
    frame = requestAnimationFrame(step);
  });
}
const wait = (ms: number, signal: AbortSignal) => tween(ms, signal, () => {});
/** Sets out gently and arrives gently, as a hand does. */
const hand = (k: number) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);

export function Tour({ steps, open: openProp, defaultOpen = false, onOpenChange, onStepChange, end, container, className }: TourProps) {
  const [own, setOwn] = useState(defaultOpen);
  const open = openProp ?? own;
  const [step, setStep] = useState(0);
  const [here, setHere] = useState(false);
  useEffect(() => setHere(true), []);
  useEffect(() => {
    if (open) setStep(0);
  }, [open]);
  const leave = useCallback(
    (finished: boolean) => {
      setOwn(false);
      onOpenChange?.(false, finished);
    },
    [onOpenChange],
  );
  if (!here || !open || container === null) return null;
  return createPortal(
    <Running steps={steps} step={step} setStep={(n) => (setStep(n), onStepChange?.(n))} leave={leave} end={end} inside={container} className={className} />,
    container ?? document.body,
  );
}

function Running({ steps, step, setStep, leave, end, inside, className }: { steps: TourStep[]; step: number; setStep: (n: number) => void; leave: (finished: boolean) => void; end: TourProps["end"]; inside?: HTMLElement; className?: string }) {
  const now = steps[step] as TourStep | undefined;
  const over = !now;
  const root = useRef<HTMLDivElement>(null);
  const shade = useRef<SVGPathElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const ghost = useRef<HTMLDivElement>(null);
  const hint = useRef<HTMLDivElement>(null);
  const title = useId();
  const [target, setTarget] = useState<HTMLElement | null>(null);
  const [round, setRound] = useState(0);
  /** Pressing outside the window makes it draw breath, to show where to look. */
  const [nudge, setNudge] = useState(0);
  const move = useRef<{ now: Box | null; goal: Box | null; v: number[]; card: { x: number; y: number } | null; cardGoal: { x: number; y: number }; cv: number[]; frame: number; last: number; drop: Box | null }>({ now: null, goal: null, v: [0, 0, 0, 0], card: null, cardGoal: { x: 0, y: 0 }, cv: [0, 0], frame: 0, last: 0, drop: null });

  const find = useCallback(
    (t: Target) => {
      const el = typeof t === "string" ? (inside ?? document).querySelector<HTMLElement>(t) : typeof t === "function" ? t() : t.current;
      return el && el.getClientRects().length ? el : null;
    },
    [inside],
  );

  const draw = useCallback(() => {
    const m = move.current;
    const el = root.current;
    if (!el || !shade.current || !ring.current || !card.current) return;
    const [W, H] = [el.clientWidth, el.clientHeight];
    const b = m.now;
    const f = (n: number) => n.toFixed(2);
    const hole = (b: Box) => {
      const r = Math.min(b.r, b.w / 2, b.h / 2);
      return `M${f(b.x + r)} ${f(b.y)}h${f(b.w - 2 * r)}a${f(r)} ${f(r)} 0 0 1 ${f(r)} ${f(r)}v${f(b.h - 2 * r)}a${f(r)} ${f(r)} 0 0 1 ${f(-r)} ${f(r)}h${f(2 * r - b.w)}a${f(r)} ${f(r)} 0 0 1 ${f(-r)} ${f(-r)}v${f(2 * r - b.h)}a${f(r)} ${f(r)} 0 0 1 ${f(r)} ${f(-r)}Z`;
    };
    // the place a thing goes to is lit as well as the thing
    let d = `M0 0H${W}V${H}H0Z${m.drop ? hole(m.drop) : ""}`;
    if (b) {
      const r = Math.min(b.r, b.w / 2, b.h / 2);
      d += hole(b);
      Object.assign(ring.current.style, { translate: `${f(b.x)}px ${f(b.y)}px`, width: `${f(b.w)}px`, height: `${f(b.h)}px`, borderRadius: `${f(r)}px` });
    }
    shade.current.setAttribute("d", d);
    if (m.card) card.current.style.translate = `${m.card.x.toFixed(2)}px ${m.card.y.toFixed(2)}px`;
  }, []);

  const run = useCallback(() => {
    const m = move.current;
    if (m.frame) return;
    m.last = performance.now();
    const frame = (t: number) => {
      const dt = Math.min(0.032, (t - m.last) / 1000);
      m.last = t;
      let far = 0;
      const spring = (at: number, to: number, v: number[], i: number) => {
        let x = at;
        for (let left = dt; left > 0; left -= 0.004) {
          const h = Math.min(left, 0.004);
          v[i] += (-120 * (x - to) - 22 * v[i]) * h;
          x += v[i] * h;
        }
        far = Math.max(far, Math.abs(x - to), Math.abs(v[i]) / 30);
        return x;
      };
      if (m.now && m.goal) {
        m.now.x = spring(m.now.x, m.goal.x, m.v, 0);
        m.now.y = spring(m.now.y, m.goal.y, m.v, 1);
        m.now.w = Math.max(0, spring(m.now.w, m.goal.w, m.v, 2));
        m.now.h = Math.max(0, spring(m.now.h, m.goal.h, m.v, 3));
        m.now.r += (m.goal.r - m.now.r) * 0.2;
      }
      if (m.card) {
        m.card.x = spring(m.card.x, m.cardGoal.x, m.cv, 0);
        m.card.y = spring(m.card.y, m.cardGoal.y, m.cv, 1);
      }
      if (far < 0.25) {
        if (m.goal) m.now = { ...m.goal };
        if (m.card) m.card = { ...m.cardGoal };
      }
      draw();
      m.frame = far < 0.25 ? 0 : requestAnimationFrame(frame);
    };
    m.frame = requestAnimationFrame(frame);
  }, [draw]);

  /** Where the window and the words should be, for where the target is now. */
  const aim = useCallback(() => {
    const el = root.current;
    const m = move.current;
    if (!el || !card.current) return;
    const o = el.getBoundingClientRect();
    const [W, H, cw, ch] = [el.clientWidth, el.clientHeight, card.current.offsetWidth, card.current.offsetHeight];
    if (target) {
      const r = target.getBoundingClientRect();
      const round = parseFloat(getComputedStyle(target).borderTopLeftRadius) || 0;
      m.goal = { x: r.left - o.left - AIR, y: r.top - o.top - AIR, w: r.width + 2 * AIR, h: r.height + 2 * AIR, r: Math.min(round, r.height / 2) + AIR };
      const g = m.goal;
      const start = clamp(getComputedStyle(el).direction === "rtl" ? g.x + g.w - cw : g.x, 10, W - cw - 10);
      const level = clamp(g.y, 10, H - ch - 10);
      // where a thing is to be carried must stay in sight
      const to = steps[step]?.show;
      const place = to && typeof to === "object" && "dragTo" in to ? find(to.dragTo) : null;
      const drop = place?.getBoundingClientRect();
      m.drop = drop && !place!.contains(target) ? { x: drop.left - o.left, y: drop.top - o.top, w: drop.width, h: drop.height, r: parseFloat(getComputedStyle(place!).borderTopLeftRadius) || 0 } : null;
      const hides = (p: { x: number; y: number }) =>
        drop ? Math.max(0, Math.min(p.x + cw, drop.right - o.left) - Math.max(p.x, drop.left - o.left)) * Math.max(0, Math.min(p.y + ch, drop.bottom - o.top) - Math.max(p.y, drop.top - o.top)) : 0;
      const places = [
        { x: start, y: g.y + g.h + GAP },
        { x: start, y: g.y - GAP - ch },
        { x: g.x + g.w + GAP, y: level },
        { x: g.x - GAP - cw, y: level },
      ].filter((p) => p.x >= 8 && p.y >= 8 && p.x + cw <= W - 8 && p.y + ch <= H - 8);
      m.cardGoal = places.sort((p, q) => hides(p) - hides(q))[0] ?? { x: start, y: H - ch - 10 };
    } else if (over && m.goal) {
      // it is finished: the shade lifts, and the last words stand at the foot, clear of what was made
      const g = m.goal;
      m.goal = { x: g.x + g.w / 2, y: g.y + g.h / 2, w: 0, h: 0, r: 0 };
      m.drop = null;
      m.cardGoal = { x: (W - cw) / 2, y: Math.max(10, H - ch - 22) };
    } else return;
    if (!m.now || !m.card || calm()) {
      m.now = { ...m.goal };
      m.card = { ...m.cardGoal };
      draw();
    } else run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, over, draw, run, find]);

  // find the target, or wait until it is there
  useEffect(() => {
    if (!now) return setTarget(null);
    let seen: MutationObserver | null = null;
    const look = () => {
      const el = find(now.target);
      if (!el) return false;
      const r = el.getBoundingClientRect();
      if (!inside && (r.top < 8 || r.bottom > innerHeight - 8)) el.scrollIntoView({ block: "center", behavior: calm() ? "auto" : "smooth" });
      setTarget(el);
      return true;
    };
    if (!look()) {
      seen = new MutationObserver(() => look() && seen?.disconnect());
      seen.observe(inside ?? document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["hidden", "class", "style"] });
    }
    return () => seen?.disconnect();
    // the step is what matters, not the array it came in
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, find, inside]);
  useLayoutEffect(aim, [aim, step]);
  useEffect(() => {
    const o = new ResizeObserver(aim);
    if (target) o.observe(target);
    if (root.current) o.observe(root.current);
    if (card.current) o.observe(card.current);
    window.addEventListener("scroll", aim, { capture: true, passive: true });
    return () => {
      o.disconnect();
      window.removeEventListener("scroll", aim, { capture: true });
    };
  }, [aim, target]);
  useEffect(() => {
    const m = move.current;
    return () => {
      cancelAnimationFrame(m.frame);
      m.frame = 0;
    };
  }, []);

  /* ---- you do it ---- */
  const keys = useRef(typeof document !== "undefined" && !!document.activeElement?.matches(":focus-visible"));
  const go = useRef(() => {});
  go.current = () => {
    if (step + 1 >= steps.length && !end) leave(true);
    else setStep(step + 1);
  };
  const byWhen = now?.when !== undefined;
  const done = !!now?.when;
  useEffect(() => {
    if (!done || !target) return;
    const t = window.setTimeout(() => go.current(), 260);
    return () => clearTimeout(t);
  }, [done, target]);
  const typed = now?.show && typeof now.show === "object" && "type" in now.show;
  useEffect(() => {
    if (!target || byWhen) return;
    let t = 0;
    const next = (ms: number) => {
      clearTimeout(t);
      t = window.setTimeout(() => go.current(), ms);
    };
    // let the page act on it first
    const press = () => !typed && next(180);
    const type = () => {
      const { value = target.textContent ?? "" } = target as HTMLInputElement;
      if (typed && value.trim().length > 1) next(1100);
      else clearTimeout(t);
    };
    const enter = (e: KeyboardEvent) => typed && e.key === "Enter" && ((target as HTMLInputElement).value ?? "").trim().length > 1 && next(60);
    target.addEventListener("click", press);
    target.addEventListener("input", type);
    target.addEventListener("keydown", enter);
    return () => {
      clearTimeout(t);
      target.removeEventListener("click", press);
      target.removeEventListener("input", type);
      target.removeEventListener("keydown", enter);
    };
  }, [target, byWhen, typed]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      keys.current = true;
      if (e.key === "Escape") leave(false);
    };
    const point = () => (keys.current = false);
    window.addEventListener("keydown", key);
    window.addEventListener("pointerdown", point, true);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("pointerdown", point, true);
    };
  }, [leave]);
  // whoever leaves by keyboard is left at what was being pointed at
  const last = useRef(target);
  last.current = target;
  useEffect(
    () => () => {
      const to = last.current;
      if (keys.current && (document.activeElement === document.body || !document.activeElement)) to?.focus({ preventScroll: true });
    },
    [],
  );
  // on the keyboard, the focus goes where the window goes
  useEffect(() => {
    if (keys.current || (target && step > 0 && typed)) target?.focus({ preventScroll: true });
  }, [target, step, typed]);

  /* ---- it shows you ---- */
  useEffect(() => {
    const pointer = ghost.current;
    const words = hint.current;
    const show = now?.show ?? "press";
    if (!pointer || !words || !target || !show || done || calm()) return;
    const stop = new AbortController();
    const { signal } = stop;
    const at = (el: HTMLElement) => {
      const o = root.current!.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      return { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height };
    };
    let x = 0;
    let y = 0;
    const put = (px: number, py: number) => {
      x = px;
      y = py;
      pointer.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
    };
    /** To a point, a little off the straight line. */
    const reach = (tx: number, ty: number, ms: number, bend = 0.14, along?: () => void) => {
      const [sx, sy] = [x, y];
      const [mx, my] = [(sx + tx) / 2 - (ty - sy) * bend, (sy + ty) / 2 + (tx - sx) * bend];
      return tween(ms, signal, (k) => {
        const e = hand(k);
        put((1 - e) ** 2 * sx + 2 * (1 - e) * e * mx + e * e * tx, (1 - e) ** 2 * sy + 2 * (1 - e) * e * my + e * e * ty);
        along?.();
      });
    };
    const hide = () => {
      delete pointer.dataset.on;
      delete pointer.dataset.down;
      delete words.dataset.on;
    };
    const play = async () => {
      const b = at(target);
      const typing = typeof show === "object" && "type" in show;
      const [tx, ty] = [b.x + (typing ? Math.min(b.w * 0.5, 60) : b.w * 0.62), b.y + b.h * 0.62];
      put(tx + 96, ty + 84);
      pointer.dataset.on = "";
      await reach(tx, ty, 860);
      await wait(120, signal);
      pointer.dataset.down = "";
      if (typing) {
        await wait(150, signal);
        delete pointer.dataset.down;
        const s = getComputedStyle(target);
        Object.assign(words.style, { translate: `${b.x}px ${b.y}px`, width: `${b.w}px`, height: `${b.h}px`, font: s.font, letterSpacing: s.letterSpacing, paddingInlineStart: `${parseFloat(s.paddingInlineStart) + parseFloat(s.borderInlineStartWidth)}px`, borderRadius: s.borderRadius, background: ground(target) });
        words.dataset.kind = "type";
        words.textContent = "";
        words.dataset.on = "";
        void reach(tx + 74, ty + 30, 620).catch(() => {});
        for (const letter of show.type) {
          await wait(62 + (letter === " " ? 50 : 0), signal);
          words.textContent += letter;
        }
        await wait(950, signal);
      } else if (typeof show === "object") {
        const to = find(show.dragTo);
        if (!to) return;
        const t = at(to);
        Object.assign(words.style, { width: `${b.w}px`, height: `${b.h}px`, borderRadius: getComputedStyle(target).borderRadius, padding: "0", background: "", translate: `${b.x}px ${b.y}px` });
        words.textContent = "";
        words.dataset.kind = "drag";
        words.dataset.on = "";
        const [ox, oy] = [x - b.x, y - b.y];
        await wait(200, signal);
        await reach(t.x + t.w / 2 - b.w / 2 + ox, t.y + Math.min(t.h / 2, t.h - b.h / 2) - b.h / 2 + oy, 1150, -0.1, () => (words.style.translate = `${x - ox}px ${y - oy}px`));
        await wait(260, signal);
        delete pointer.dataset.down;
        await wait(420, signal);
      } else {
        await wait(170, signal);
        delete pointer.dataset.down;
        await wait(620, signal);
      }
      hide();
    };
    void (async () => {
      await wait(520, signal);
      await play();
      // and once more, if nothing has happened for a while
      await wait(9000, signal);
      await play();
    })().catch(() => {});
    // the moment you make a start, it is out of the way
    const mine = () => stop.abort();
    target.addEventListener("pointerdown", mine, { once: true });
    target.addEventListener("keydown", mine, { once: true });
    target.addEventListener("input", mine, { once: true });
    signal.addEventListener("abort", hide);
    return () => {
      stop.abort();
      target.removeEventListener("pointerdown", mine);
      target.removeEventListener("keydown", mine);
      target.removeEventListener("input", mine);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, step, round, done, find]);

  const finish = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (over) finish.current?.focus({ preventScroll: true });
  }, [over]);

  return (
    <div ref={root} data-slot="moon-tour" data-inside={inside ? "" : undefined} data-over={over ? "" : undefined} className={cn("moon-tour", className)}>
      <svg aria-hidden className="moon-tour-shade">
        <path ref={shade} fillRule="evenodd" onPointerDown={() => setNudge((n) => n + 1)} />
      </svg>
      <div ref={ring} aria-hidden className="moon-tour-ring">
        {nudge > 0 && <span key={nudge} />}
      </div>
      <div ref={hint} aria-hidden className="moon-tour-hint" />
      <div ref={ghost} aria-hidden className="moon-tour-ghost">
        <span className="moon-tour-tap" />
        <svg viewBox="0 0 24 24" className="moon-tour-pointer">
          <path d="M5.500 3.200 19 11.600l-6.100 1.300-3.100 5.600Z" />
        </svg>
      </div>
      <div ref={card} role="dialog" aria-labelledby={title} className="moon-tour-card">
        <button type="button" aria-label="Leave the tour" className="moon-tour-leave moon-target" onClick={() => leave(over)}>
          <X aria-hidden />
        </button>
        <div key={step} aria-live="polite" className="moon-tour-words">
          <h2 id={title}>{over ? end?.title : now.title}</h2>
          <div>{over ? end?.text : now.text}</div>
        </div>
        <div className="moon-tour-foot">
          <span className="moon-tour-steps">
            <span className="sr-only">{over ? "All done" : `Step ${step + 1} of ${steps.length}`}</span>
            {steps.map((_, i) => (
              <span key={i} aria-hidden data-state={i < step ? "done" : i === step ? "now" : undefined}>
                {i < step && <Check />}
              </span>
            ))}
          </span>
          {over ? (
            <button ref={finish} type="button" className="moon-tour-button" data-main="" onClick={() => leave(true)}>
              Done
            </button>
          ) : (
            <span className="moon-tour-buttons">
              {now.show !== false && (
                <button type="button" className="moon-tour-button moon-tour-again" onClick={() => setRound((r) => r + 1)}>
                  <Play aria-hidden /> Show me
                </button>
              )}
              <button type="button" className="moon-tour-button" onClick={() => go.current()}>
                Skip
              </button>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

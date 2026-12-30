"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Button } from "./button";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./agent-screen.css";

/*
 * Agent screen: watching an agent use a page, and taking over.
 *
 * It never presses without warning. Its pointer goes to the thing, an outline
 * is drawn round it, and only when the outline closes is it pressed. That's the
 * time there is to say no, and the way to say it is to catch its hand: take
 * hold of the pointer, or press anywhere on the page, and it's yours.
 *
 * What can't be taken back it doesn't press at all. The outline stays open, and
 * it asks.
 */

export type ScreenStep = {
  id: string;
  /** What it will press: a selector in the page, or a place in percent for a picture of one. */
  target: string | { x: number; y: number; width: number; height: number };
  /** "Press 14:00", as it'll be said. */
  say: string;
  /** It can't be taken back, so it waits for a yes. */
  ask?: boolean;
};
type Words = { about: string; asks: string; let: string; take: string; yours: string; give: string; done: string };
const WORDS: Words = {
  about: "Next",
  asks: "It won’t do this without you",
  let: "Let it",
  take: "Take over",
  yours: "You have it. It’s waiting",
  give: "Give it back",
  done: "Finished",
};

export type AgentScreenProps = Omit<React.ComponentProps<"section">, "title"> & {
  /** What the page is: "Quiet Rooms, booking". */
  title: string;
  address?: string;
  /** The page itself, or a picture of it. */
  children: React.ReactNode;
  /** What it means to do next. Null when there's nothing left. */
  step: ScreenStep | null;
  /** The outline has closed, or the person said yes: do it, and give the next step. */
  onAct: (step: ScreenStep) => void;
  yours?: boolean;
  defaultYours?: boolean;
  onYoursChange?: (yours: boolean) => void;
  /** How long the outline takes to close, in ms. Default 1600. */
  warning?: number;
  words?: Partial<Words>;
};

const GO = 720;
type Box = { x: number; y: number; width: number; height: number };

/** A page an agent is using. It shows each press before it's made, and can be taken by the hand. */
export function AgentScreen({ title, address, children, step, onAct, yours: yoursProp, defaultYours = false, onYoursChange, warning = 1600, words: wordsProp, className, ...props }: AgentScreenProps) {
  const uid = useId();
  const words = { ...WORDS, ...wordsProp };
  const page = useRef<HTMLDivElement>(null);
  const [own, setOwn] = useState(defaultYours);
  const yours = yoursProp ?? own;
  const [box, setBox] = useState<Box | null>(null);
  const [phase, setPhase] = useState<"going" | "about" | "pressing">("going");
  // where its hand is, when it's in someone else's
  const [caught, setCaught] = useState<{ x: number; y: number } | null>(null);
  const act = useRef(onAct);
  act.current = onAct;

  const setYours = (next: boolean) => {
    setOwn(next);
    onYoursChange?.(next);
  };
  const target = step?.target;
  const find = useCallback(() => {
    const el = page.current;
    if (!el || !target) return setBox(null);
    const all = el.getBoundingClientRect();
    if (typeof target !== "string") return setBox({ x: (target.x / 100) * all.width, y: (target.y / 100) * all.height, width: (target.width / 100) * all.width, height: (target.height / 100) * all.height });
    const it = el.querySelector(target)?.getBoundingClientRect();
    setBox(it ? { x: it.left - all.left, y: it.top - all.top, width: it.width, height: it.height } : null);
  }, [target]);
  useLayoutEffect(find, [find, step?.id]);
  useEffect(() => {
    const ro = new ResizeObserver(find);
    if (page.current) ro.observe(page.current);
    return () => ro.disconnect();
  }, [find]);

  /* ---- go there, warn, press */

  const press = useCallback((s: ScreenStep) => {
    setPhase("pressing");
    return window.setTimeout(() => act.current(s), 200);
  }, []);
  const id = step?.id;
  useEffect(() => {
    if (yours || !step) return;
    setPhase("going");
    let t = window.setTimeout(() => {
      setPhase("about");
      if (!step.ask) t = window.setTimeout(() => (t = press(step)), warning);
    }, GO);
    return () => clearTimeout(t);
    // a step is the same step however often it's described again
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, yours, warning, press]);

  const at = caught ?? (yours || !box ? null : { x: box.x + Math.max(box.width * 0.74, box.width - 26), y: box.y + box.height * 0.7 });
  const pad = 5;
  const status = yours ? words.yours : !step ? words.done : step.ask ? words.asks : `${words.about}: ${step.say}`;

  return (
    <section aria-labelledby={`${uid}-title`} data-slot="moon-screen" data-yours={yours || undefined} data-phase={step ? phase : "done"} className={cn("moon-screen", className)} {...props}>
      <header className="moon-screen-head">
        <h3 id={`${uid}-title`}>{title}</h3>
        {address && <span>{address}</span>}
      </header>
      <div className="moon-screen-glass">
        <div ref={page} className="moon-screen-page" inert={!yours && !!step}>
          {children}
        </div>
        {/* while it's at work, a press anywhere is a hand on its arm */}
        {!yours && step && <div className="moon-screen-over" onPointerDown={(e) => !e.button && (e.preventDefault(), setYours(true))} />}
        {!yours && step && box && (
          <svg key={step.id} aria-hidden className="moon-screen-ring" data-ask={step.ask || undefined} style={{ left: box.x - pad, top: box.y - pad, width: box.width + pad * 2, height: box.height + pad * 2, "--screen-warning": `${warning}ms` } as React.CSSProperties}>
            <rect x="1" y="1" width={Math.max(0, box.width + pad * 2 - 2)} height={Math.max(0, box.height + pad * 2 - 2)} rx="11" pathLength="100" />
          </svg>
        )}
        {(step || yours) && (
          <span
            aria-hidden
            className="moon-screen-hand"
            data-parked={(yours && !caught) || undefined}
            data-caught={caught ? "" : undefined}
            style={at ? { left: at.x, top: at.y } : undefined}
            onPointerDown={(e) => {
              if (e.button || yours) return;
              e.preventDefault();
              e.stopPropagation();
              e.currentTarget.setPointerCapture(e.pointerId);
              const all = page.current!.getBoundingClientRect();
              setCaught({ x: e.clientX - all.left, y: e.clientY - all.top });
              setYours(true);
            }}
            onPointerMove={(e) => {
              if (!caught) return;
              const all = page.current!.getBoundingClientRect();
              setCaught({ x: Math.min(all.width - 6, Math.max(0, e.clientX - all.left)), y: Math.min(all.height - 6, Math.max(0, e.clientY - all.top)) });
            }}
            onPointerUp={() => setCaught(null)}
            onPointerCancel={() => setCaught(null)}
          >
            <svg viewBox="0 0 22 24">
              <path d="M3 2.2v16.3c0 .8.95 1.2 1.5.63l3.72-3.86 2.9 6.42c.2.44.7.63 1.14.44l2.36-1.06c.43-.2.63-.7.43-1.14l-2.86-6.3h5.3c.8 0 1.17-.97.6-1.52L4.5 1.55C3.95 1 3 1.4 3 2.2Z" />
            </svg>
          </span>
        )}
      </div>
      <footer className="moon-screen-foot">
        <p role="status" data-ask={(!yours && step?.ask) || undefined}>
          <i aria-hidden />
          <span key={status}>
            {status}
            {!yours && step?.ask && <small>{step.say}</small>}
          </span>
        </p>
        <span>
          {step && !yours && step.ask && (
            <Button size="sm" variant="brand" register={false} disabled={phase === "pressing"} onClick={() => press(step)}>
              {words.let}
            </Button>
          )}
          {(step || yours) && (
            <Button size="sm" variant="secondary" register={false} onClick={() => setYours(!yours)}>
              {yours ? words.give : words.take}
            </Button>
          )}
        </span>
      </footer>
    </section>
  );
}

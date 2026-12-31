"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { CopyButton, Turn } from "@/registry/moonlit/copy-button";
import { lightById as partById } from "@/site/light";
import { installCommand } from "@/site/prompt";
import { Hand, Stopped } from "./hand";
import styles from "./table.module.css";

/** What a hand does in a cell, once through. It is run again after a rest. */
export type Act = (hand: Hand) => Promise<void>;

/*
 * Only a few hands are at work at any moment, and they take turns: a page where
 * everything moves is a page where nothing can be looked at.
 */
const AT_ONCE = 4;
let working = 0;
const waiting: (() => void)[] = [];
const take = () => new Promise<void>((ok) => (working < AT_ONCE ? (working++, ok()) : waiting.push(ok)));
const give = () => {
  const next = waiting.splice(Math.floor(Math.random() * waiting.length), 1)[0];
  if (next) next();
  else working--;
};

export const Quiet = createContext(false);


/** One thing on the table: the part itself, a hand that uses it, and its name and command for whoever reaches in. */
export function Cell({ id, act, rest = 2600, name, className, children }: {
  id: string;
  act?: Act;
  rest?: number;
  name?: string;
  className?: string;
  children: React.ReactNode;
}) {
  const cell = useRef<HTMLDivElement>(null);
  const inside = useRef<HTMLDivElement>(null);
  const pointer = useRef<SVGSVGElement>(null);
  const [theirs, setTheirs] = useState(false);
  const quiet = useContext(Quiet);
  const run = useRef(act);
  useEffect(() => void (run.current = act));

  useEffect(() => {
    const el = cell.current;
    if (!el || !run.current || theirs || quiet || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let hand: Hand | null = null;
    let over = false;
    let near = false;
    let wake: (() => void) | null = null;
    const io = new IntersectionObserver(([e]) => {
      near = e.intersectionRatio > 0.45;
      if (near) wake?.();
      else hand?.stop();
    }, { threshold: [0, 0.45, 1] });
    io.observe(el);
    const seen = () => new Promise<void>((ok) => (near && !document.hidden ? ok() : (wake = ok)));
    const shown = () => near && !document.hidden && wake?.();
    document.addEventListener("visibilitychange", shown);
    (async () => {
      await new Promise((ok) => setTimeout(ok, 500 + Math.random() * 2600));
      while (!over) {
        await seen();
        await take();
        if (!over && near) {
          el.dataset.byHand = "";
          hand = new Hand(el, inside.current!, pointer.current);
          try {
            await run.current!(hand);
            // a part may still be about to ask for the keyboard, a frame or two after it was pressed
            await hand.wait(300);
            hand.stop();
          } catch (e) {
            if (!(e instanceof Stopped)) throw e;
          } finally {
            hand?.stop();
            delete el.dataset.byHand;
            hand = null;
          }
        }
        give();
        if (!over) await new Promise((ok) => setTimeout(ok, rest + Math.random() * 2400));
      }
    })();
    return () => {
      over = true;
      wake?.();
      hand?.stop();
      io.disconnect();
      document.removeEventListener("visibilitychange", shown);
    };
  }, [theirs, quiet, rest]);

  // someone has reached in: it is theirs, until a moment after they have gone
  const back = useRef(0);
  const reach = (e: { nativeEvent: Event }) => {
    if (!e.nativeEvent.isTrusted) return;
    clearTimeout(back.current);
    setTheirs(true);
  };
  const leave = (e: { nativeEvent: Event }) => {
    if (!e.nativeEvent.isTrusted) return;
    clearTimeout(back.current);
    back.current = window.setTimeout(() => !cell.current?.contains(document.activeElement) && setTheirs(false), 1800);
  };
  useEffect(() => () => clearTimeout(back.current), []);
  const label = name ?? partById[id].name;
  // the name itself says that its command was copied, for as long as the mark beside it does
  const [copied, setCopied] = useState(false);
  const dry = useRef(0);
  useEffect(() => () => clearTimeout(dry.current), []);

  return (
    <div
      ref={cell}
      data-cell={id}
      data-theirs={theirs || undefined}
      className={cn(styles.cell, className)}
      onPointerEnter={reach}
      onPointerDownCapture={reach}
      onPointerLeave={leave}
      onFocus={(e) => !cell.current?.hasAttribute("data-by-hand") && e.target.matches(":focus-visible") && reach(e)}
      onBlur={leave}
    >
      <div ref={inside} className={styles.inside}>{children}</div>
      <div className={styles.name}>
        <a href={`/components/${id}`}>
          <Turn to="Copied" turned={copied}>{label}</Turn>
        </a>
        <CopyButton
          value={installCommand(id)}
          label={`Copy the command that adds ${label}`}
          onCopied={() => {
            clearTimeout(dry.current);
            setCopied(true);
            dry.current = window.setTimeout(() => setCopied(false), 2200);
          }}
        />
      </div>
      {act && (
        <svg ref={pointer} aria-hidden viewBox="0 0 20 20" className={styles.hand}>
          <path d="M2.2 1.6l14 6.5-5.9 1.8-2.6 5.6z" fill="#0c0d10" stroke="#fff" strokeWidth="1.4" strokeLinejoin="round" />
        </svg>
      )}
    </div>
  );
}

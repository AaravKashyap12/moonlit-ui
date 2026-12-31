"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./segmented-control.css";

/*
 * Segmented control you can look through before you choose.
 *
 * Every one of these asks you to choose before you have seen. Here, resting the mouse on a segment or holding a
 * finger on it shows you that view, and nothing has been chosen yet: a pale block marks what you are looking at,
 * and the white one stays on what you have. Let go and it is yours. Slide off, and all is as it was.
 *
 * A plain press is still a plain press.
 */

export type Segment = string | { value: string; label: string; icon?: React.ReactNode; /** Shows the icon by itself. The label is read out. */ iconOnly?: boolean; disabled?: boolean };
export type SegmentedControlProps = {
  options: Segment[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** What to show now: the one being looked at, or the one chosen. Draw your view from this and they can look before they choose. */
  onLook?: (value: string) => void;
  /** Looks at one for them, to show how it is done. Null, and it goes back. */
  look?: string | null;
  /** Whether resting a mouse on a segment is looking at it. If not, holding it down is. */
  hover?: boolean;
  /** Read out: "View". */
  label: string;
  /** As wide as its place, in equal parts. */
  full?: boolean;
  /** For a form. */
  name?: string;
  disabled?: boolean;
  className?: string;
};

const REST = 110;
type Box = { l: number; r: number };

export function SegmentedControl({ options, value: valueProp, defaultValue, onValueChange, onLook, look: lookProp = null, hover = true, label, full, name, disabled, className }: SegmentedControlProps) {
  const list = useMemo(() => options.map((o) => (typeof o === "string" ? { value: o, label: o } : o)) as Exclude<Segment, string>[], [options]);
  const [own, setOwn] = useState(defaultValue ?? list.find((o) => !o.disabled)?.value ?? "");
  const value = valueProp ?? own;
  const chosen = Math.max(0, list.findIndex((o) => o.value === value));
  const [look, setLook] = useState<number | null>(null);
  const id = useId();
  const row = useRef<HTMLDivElement>(null);
  const thumb = useRef<HTMLSpanElement>(null);
  const pale = useRef<HTMLSpanElement>(null);
  const lit = useRef<HTMLDivElement>(null);
  const held = useRef<number | null>(null);
  const rest = useRef(0);
  /** What it was when the keyboard came to it: Escape goes back there. */
  const home = useRef(value);

  // shown from outside; a hand that has come in the meantime keeps what it is looking at
  const lent = useRef<number | null>(null);
  useEffect(() => {
    const i = lookProp === null ? -1 : list.findIndex((o) => o.value === lookProp);
    const mine = lent.current;
    lent.current = i < 0 ? null : i;
    if (held.current === null) setLook((was) => (i >= 0 ? i : was === mine ? null : was));
  }, [lookProp, list]);
  const told = useRef(value);
  const shown = look === null ? value : list[look].value;
  useEffect(() => {
    if (told.current === shown) return;
    told.current = shown;
    onLook?.(shown);
  }, [shown, onLook]);

  const choose = (i: number) => {
    const next = list[i].value;
    if (valueProp === undefined) setOwn(next);
    if (next !== value) onValueChange?.(next);
  };

  /* The block. Its leading edge goes first and the other follows, so it stretches the way it is going. */
  const at = useRef<{ block: Box; frame: number; last: number } | null>(null);
  const boxOf = (i: number): Box => {
    const el = row.current!.children[i] as HTMLElement;
    return { l: el.offsetLeft, r: el.offsetLeft + el.offsetWidth };
  };
  const place = (b: Box) => {
    const w = row.current?.offsetWidth ?? 0;
    if (thumb.current) Object.assign(thumb.current.style, { left: `${b.l}px`, width: `${b.r - b.l}px` });
    if (lit.current) lit.current.style.clipPath = `inset(2px ${w - b.r}px 2px ${b.l}px round 7px)`;
  };
  useLayoutEffect(() => {
    const to = boxOf(chosen);
    const s = (at.current ??= { block: to, frame: 0, last: 0 });
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) s.block = to;
    place(s.block);
    cancelAnimationFrame(s.frame);
    s.last = 0;
    const step = (now: number) => {
      const dt = Math.min(120, now - (s.last || now - 16));
      s.last = now;
      const right = to.l + to.r > s.block.l + s.block.r;
      const go = (from: number, end: number, tau: number) => (Math.abs(end - from) < 0.2 ? end : from + (end - from) * (1 - Math.exp(-dt / tau)));
      s.block = { l: go(s.block.l, to.l, right ? 92 : 52), r: go(s.block.r, to.r, right ? 52 : 92) };
      place(s.block);
      if (s.block.l !== to.l || s.block.r !== to.r) s.frame = requestAnimationFrame(step);
    };
    s.frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(s.frame);
  }, [chosen, list]);
  useEffect(() => {
    const again = () => {
      // it may be told of a size just after it has gone
      if (!at.current || !row.current) return;
      cancelAnimationFrame(at.current.frame);
      at.current.block = boxOf(chosen);
      place(at.current.block);
    };
    const seen = new ResizeObserver(again);
    if (row.current) seen.observe(row.current);
    // a page that turns right to left keeps its widths, and nothing else says so
    const turned = new MutationObserver(again);
    turned.observe(document.documentElement, { attributeFilter: ["dir"] });
    return () => (seen.disconnect(), turned.disconnect());
  }, [chosen]);
  // the pale one has no journey to make when it first appears; after that it slides
  const wasLooking = useRef(false);
  useLayoutEffect(() => {
    const el = pale.current;
    if (!el) return;
    if (look !== null) {
      const b = boxOf(look);
      el.style.transitionDuration = wasLooking.current ? "" : "0ms, 120ms";
      Object.assign(el.style, { transform: `translateX(${b.l}px)`, width: `${b.r - b.l}px` });
    }
    el.style.opacity = look === null || look === chosen ? "0" : "1";
    wasLooking.current = look !== null && look !== chosen;
  }, [look, chosen]);
  useEffect(() => () => clearTimeout(rest.current), []);

  const under = (x: number, y: number) => {
    const r = row.current!.getBoundingClientRect();
    // a hand that has slid well away has changed its mind
    if (y < r.top - 34 || y > r.bottom + 34 || x < r.left - 24 || x > r.right + 24) return null;
    const kids = [...row.current!.children];
    let i = kids.findIndex((k) => x < k.getBoundingClientRect().right);
    if (getComputedStyle(row.current!).direction === "rtl") i = kids.findIndex((k) => x > k.getBoundingClientRect().left);
    if (i < 0) i = kids.length - 1;
    return list[i].disabled ? null : i;
  };

  const face = (o: Exclude<Segment, string>) => (
    <>
      {o.icon}
      <span className={o.iconOnly ? "sr-only" : undefined}>{o.label}</span>
    </>
  );

  return (
    <div
      role="radiogroup"
      aria-label={label}
      aria-disabled={disabled || undefined}
      data-slot="moon-segmented"
      data-full={full ? "" : undefined}
      data-looking={look !== null && look !== chosen ? "" : undefined}
      className={cn("moon-segmented", className)}
      onPointerDown={(e) => {
        if (disabled || e.button !== 0) return;
        const i = under(e.clientX, e.clientY);
        if (i === null) return;
        clearTimeout(rest.current);
        held.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        setLook(i);
      }}
      onPointerMove={(e) => {
        if (disabled) return;
        const i = under(e.clientX, e.clientY);
        if (held.current === e.pointerId) return setLook(i);
        if (e.pointerType !== "mouse" || !hover || !onLook || e.buttons) return;
        clearTimeout(rest.current);
        // the first look waits for the mouse to rest; once looking, the rest come at once
        if (look !== null || i === chosen) return setLook(i);
        rest.current = window.setTimeout(() => setLook(i), REST);
      }}
      onPointerUp={(e) => {
        if (held.current !== e.pointerId) return;
        held.current = null;
        const i = under(e.clientX, e.clientY);
        if (i !== null) choose(i);
        setLook(null);
      }}
      onPointerCancel={() => {
        held.current = null;
        setLook(null);
      }}
      onPointerLeave={() => {
        clearTimeout(rest.current);
        if (held.current === null) setLook(null);
      }}
      onKeyDown={(e) => {
        if (e.key !== "Escape" || home.current === value) return;
        const i = list.findIndex((o) => o.value === home.current);
        if (i < 0) return;
        e.stopPropagation();
        choose(i);
        row.current?.querySelectorAll("input")[i]?.focus();
      }}
      onFocus={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) home.current = value;
      }}
    >
      <span ref={pale} className="moon-segmented-pale" aria-hidden />
      <span ref={thumb} className="moon-segmented-thumb" aria-hidden />
      <div ref={row} className="moon-segmented-row">
        {list.map((o, i) => (
          <label key={o.value} className="moon-target" title={o.iconOnly ? o.label : undefined} data-look={look === i ? "" : undefined} data-off={o.disabled ? "" : undefined}>
            <input type="radio" name={name ?? id} value={o.value} checked={i === chosen} disabled={disabled || o.disabled} onChange={() => choose(i)} />
            {face(o)}
          </label>
        ))}
      </div>
      {/* the same words in full ink, seen only through the block: a letter it half covers is half lit */}
      <div ref={lit} className="moon-segmented-row moon-segmented-lit" aria-hidden inert>
        {list.map((o) => (
          <span key={o.value}>{face(o)}</span>
        ))}
      </div>
    </div>
  );
}

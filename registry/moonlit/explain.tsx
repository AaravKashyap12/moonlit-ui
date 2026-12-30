"use client";

import { Popover } from "@base-ui/react/popover";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./explain.css";

/*
 * Explain: a figure that shows its sum.
 *
 * “You owe 197.00.” Why? The numbers it is made of are usually on the same
 * page, and nothing says which. Press the figure and each of them comes down
 * from the place where it stands and takes its line in the sum. Point at a
 * line and its place is marked. What the parts do not account for is said too.
 */

export type ExplainPart = {
  label: string;
  value: number;
  /** The id of the element on the page that shows this number. */
  from?: string;
  /** A few words on why it counts: “three nights at 84.00”. */
  why?: string;
};
export type ExplainProps = Omit<React.ComponentProps<"button">, "value" | "children"> & {
  value: number;
  /** What it is, for the heading and for a screen reader: “What you owe”. */
  label: string;
  /** What is added up. Something taken off is below nought. */
  parts: ExplainPart[];
  /** How numbers are written. */
  format?: (n: number) => string;
  /** One line under the sum. */
  note?: React.ReactNode;
  /** What to call what the parts leave over, if they do not come to the value. */
  rest?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  container?: HTMLElement | null;
};

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const two = new Intl.NumberFormat("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function Explain({ value, label, parts, format = (n) => two.format(n), note, rest = "Rounding", open: openProp, defaultOpen = false, onOpenChange, container, className, ...props }: ExplainProps) {
  const [own, setOwn] = useState(defaultOpen);
  const open = openProp ?? own;
  const [at, setAt] = useState<number | null>(null);
  const [popup, setPopup] = useState<HTMLDivElement | null>(null);
  const live = useRef({ parts, open });
  live.current = { parts, open };
  const change = (next: boolean) => {
    setOwn(next);
    onOpenChange?.(next);
  };

  const over = Math.round((value - parts.reduce((n, p) => n + p.value, 0)) * 100) / 100;
  const lines: ExplainPart[] = Math.abs(over) >= 0.005 ? [...parts, { label: rest, value: over }] : parts;
  // signs are drawn apart, so that the figures stand in one column
  const sign = (n: number, i: number) => (n < 0 ? "\u2212" : i ? "+" : "\u00a0");

  // the places on the page are marked for as long as it is open
  const ids = parts.map((p) => p.from ?? "").join("\n");
  useEffect(() => {
    if (!open) return;
    const all = ids.split("\n").map((id) => (id ? document.getElementById(id) : null));
    for (const el of all) el?.setAttribute("data-explained", "");
    return () => {
      for (const el of all) el?.removeAttribute("data-explained");
    };
  }, [open, ids]);
  const mark = useCallback((i: number | null) => {
    setAt(i);
    // the pointer also leaves when the sum goes away from under it
    if (!live.current.open) return;
    for (const [j, p] of live.current.parts.entries()) {
      const el = p.from ? document.getElementById(p.from) : null;
      if (el) el.dataset.explained = i === null ? "" : i === j ? "this" : "other";
    }
  }, []);

  // each figure comes from its own place to its line
  useLayoutEffect(() => {
    if (!open || !popup || calm()) return;
    const made: HTMLElement[] = [];
    // the popup is still growing into place; it is measured where it will be
    const frame = requestAnimationFrame(() => {
      popup.getAnimations().forEach((a) => a.finish());
      for (const [i, p] of live.current.parts.entries()) {
        const from = p.from ? document.getElementById(p.from) : null;
        const to = popup.querySelector<HTMLElement>(`[data-line="${i}"] .moon-explain-figure`);
        if (!from || !to) continue;
        const [a, b] = [from.getBoundingClientRect(), to.getBoundingClientRect()];
        if (a.bottom < 0 || a.top > innerHeight) continue;
        const css = getComputedStyle(from);
        const ghost = document.createElement("span");
        ghost.className = "moon-explain-ghost";
        ghost.setAttribute("aria-hidden", "true");
        ghost.textContent = to.textContent;
        ghost.style.cssText = `left:${b.right + 6}px;top:${b.top}px;height:${b.height}px;font:${getComputedStyle(to).font};color:${getComputedStyle(to).color}`;
        document.body.append(ghost);
        made.push(ghost);
        const big = parseFloat(css.fontSize) / parseFloat(getComputedStyle(to).fontSize);
        // out from where it stands, over, and down into the column
        const dx = a.right - parseFloat(css.paddingRight) - b.right, dy = a.top + a.height / 2 - (b.top + b.height / 2);
        const time = { duration: 520 + Math.min(260, Math.hypot(dx, dy) * 0.5), delay: i * 75, fill: "both" as const };
        to.style.opacity = "0";
        ghost.animate([{ transform: `translate(-100%, 0) translate(${dx}px, ${dy}px) scale(${big})` }, { transform: "translate(-100%, 0)" }], { ...time, easing: "cubic-bezier(.45,0,.12,1)" }).onfinish = () => {
          to.style.opacity = "";
          ghost.remove();
        };
      }
    });
    return () => {
      cancelAnimationFrame(frame);
      made.forEach((g) => g.remove());
      popup.querySelectorAll<HTMLElement>(".moon-explain-figure").forEach((f) => (f.style.opacity = ""));
    };
  }, [open, popup]);

  return (
    <Popover.Root open={open} onOpenChange={change}>
      <Popover.Trigger data-slot="moon-explain" className={cn("moon-explain", className)} {...props}>
        {format(value)}
        <span className="sr-only">, {label}. How is it worked out?</span>
      </Popover.Trigger>
      <Popover.Portal container={container ?? undefined}>
        <Popover.Positioner side="bottom" align="start" sideOffset={9} collisionPadding={10} className="moon-explain-place">
          {/* not on the first line, which would mark its place before anybody asked */}
          <Popover.Popup ref={setPopup} initialFocus={() => popup} className="moon-explain-pop" onPointerLeave={() => mark(null)}>
            <Popover.Title className="moon-explain-title">{label}</Popover.Title>
            <dl className="moon-explain-sum">
              {lines.map((p, i) => {
                const away = i < parts.length && p.from;
                return (
                  <div key={i} data-line={i} data-at={at === i ? "" : undefined} data-rest={i >= parts.length ? "" : undefined} className="moon-explain-line" onPointerEnter={() => mark(away ? i : null)}>
                    <dt>
                      {away ? (
                        <button
                          type="button"
                          onFocus={() => mark(i)}
                          onBlur={() => mark(null)}
                          onClick={() => document.getElementById(p.from!)?.scrollIntoView({ block: "center", behavior: calm() ? "auto" : "smooth" })}
                        >
                          {p.label}
                        </button>
                      ) : (
                        p.label
                      )}
                      {p.why && <span>{p.why}</span>}
                    </dt>
                    <dd>
                      <span className="moon-explain-sign">{sign(p.value, i)}</span>
                      <span className="moon-explain-figure">{format(Math.abs(p.value))}</span>
                    </dd>
                  </div>
                );
              })}
              <div className="moon-explain-line" data-total="">
                <dt className="sr-only">Together</dt>
                <dd>
                  <span className="moon-explain-sign">=</span>
                  <span className="moon-explain-figure">{format(value)}</span>
                </dd>
              </div>
            </dl>
            {note && <p className="moon-explain-note">{note}</p>}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

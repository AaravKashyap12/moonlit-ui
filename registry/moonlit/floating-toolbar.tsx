"use client";

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./floating-toolbar.css";

/*
 * Floating toolbar: under each button is a little line of the selection.
 *
 * Select a sentence with one bold word in it. Is it bold? Every toolbar says
 * yes or no, and both are wrong. Here the line under the button stands for
 * what you have selected, from its first letter to its last, and it is inked
 * where the words already have it. Press, and the ink runs to both ends.
 *
 * It stands over the first line of the selection, never on the words, and
 * keeps still while you use it.
 */

/** One piece of the selection: the element it is in, and where it is, from 0 to 1. */
type Piece = { el: HTMLElement; from: number; to: number };
type Bar = { pieces: Piece[]; restore: () => void; look: () => void };
const BarContext = createContext<Bar | null>(null);

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v: number, a: number, b: number) => (a > b ? a : Math.min(b, Math.max(a, v)));

/** The letters in a range, piece by piece. */
function piecesOf(range: Range, root: HTMLElement): Piece[] {
  const found: { el: HTMLElement; n: number }[] = [];
  const walk = document.createTreeWalker(range.commonAncestorContainer.nodeType === 3 ? range.commonAncestorContainer.parentNode! : range.commonAncestorContainer, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const node = walk.currentNode as Text;
    if (!root.contains(node) || !range.intersectsNode(node)) continue;
    const from = node === range.startContainer ? range.startOffset : 0;
    const to = node === range.endContainer ? range.endOffset : node.length;
    if (to > from && node.parentElement) found.push({ el: node.parentElement, n: to - from });
  }
  const all = found.reduce((s, f) => s + f.n, 0);
  let at = 0;
  return found.map((f) => ({ el: f.el, from: at / all, to: (at += f.n) / all }));
}

export type FloatingToolbarProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** What can be selected in. */
  editor: React.RefObject<HTMLElement | null>;
  /** Names it for a screen reader, such as “Format”. */
  label: string;
  /** FloatingToolbarButton, FloatingToolbarGap, or anything of yours. */
  children: React.ReactNode;
};

/** Comes when something is selected. Put it beside the editor, inside an element with `position: relative`. */
export function FloatingToolbar({ editor, label, className, children, ...props }: FloatingToolbarProps) {
  const bar = useRef<HTMLDivElement>(null);
  const range = useRef<Range | null>(null);
  const [pieces, setPieces] = useState<Piece[]>([]);
  const [open, setOpen] = useState(false);
  const place = useRef({ x: 0, y: 0, gx: 0, gy: 0, frame: 0, last: 0, shown: false, below: false });
  const pressing = useRef(false);

  const draw = useCallback(() => {
    const p = place.current;
    if (bar.current) bar.current.style.translate = `${p.x.toFixed(1)}px ${p.y.toFixed(1)}px`;
  }, []);
  const stand = useCallback(() => {
    const el = bar.current;
    const r = range.current;
    const home = el?.offsetParent;
    if (!el || !r || !home) return;
    const lines = [...r.getClientRects()].filter((b) => b.width > 1);
    if (!lines.length) return;
    const o = home.getBoundingClientRect();
    const first = lines[0];
    const last = lines[lines.length - 1];
    const line = lines.filter((b) => Math.abs(b.top - first.top) < 4);
    const mid = (Math.min(...line.map((b) => b.left)) + Math.max(...line.map((b) => b.right))) / 2;
    const p = place.current;
    // over the first line, or under the last where there is no room above. Once chosen it doesn’t change sides
    if (!p.shown) p.below = first.top - Math.max(o.top, 0) < el.offsetHeight + 12;
    p.gx = clamp(mid - o.left - el.offsetWidth / 2, 6, home.clientWidth - el.offsetWidth - 6);
    p.gy = p.below ? last.bottom - o.top + 9 : first.top - o.top - el.offsetHeight - 9;
    el.style.setProperty("--moon-float-mid", `${clamp(mid - o.left - p.gx, 16, el.offsetWidth - 16)}px`);
    el.dataset.side = p.below ? "below" : "above";
    if (!p.shown || calm()) {
      [p.x, p.y, p.shown] = [p.gx, p.gy, true];
      return draw();
    }
    if (p.frame) return;
    p.last = performance.now();
    const step = (t: number) => {
      const near = 1 - Math.exp(-Math.min(40, t - p.last) / 70);
      p.last = t;
      p.x += (p.gx - p.x) * near;
      p.y += (p.gy - p.y) * near;
      const there = Math.abs(p.gx - p.x) + Math.abs(p.gy - p.y) < 0.4;
      if (there) [p.x, p.y] = [p.gx, p.gy];
      draw();
      p.frame = there ? 0 : requestAnimationFrame(step);
    };
    p.frame = requestAnimationFrame(step);
  }, [draw]);

  const look = useCallback(() => {
    const root = editor.current;
    const sel = document.getSelection();
    if (!root || !sel || sel.rangeCount === 0 || sel.isCollapsed || !root.contains(sel.anchorNode) || !root.contains(sel.focusNode)) {
      // the focus may have gone to the bar itself
      if (bar.current?.contains(document.activeElement)) return;
      place.current.shown = false;
      range.current = null;
      return setOpen(false);
    }
    range.current = sel.getRangeAt(0).cloneRange();
    const next = piecesOf(range.current, root);
    setPieces(next);
    setOpen(!!next.length);
  }, [editor]);

  useEffect(() => {
    const root = editor.current;
    let timer = 0;
    const later = () => {
      clearTimeout(timer);
      // not while the hand is still choosing
      timer = window.setTimeout(() => !pressing.current && look(), pressing.current ? 0 : 60);
    };
    const down = (e: PointerEvent) => {
      if (bar.current?.contains(e.target as Node)) return;
      pressing.current = !!root?.contains(e.target as Node);
    };
    const up = () => {
      if (!pressing.current) return;
      pressing.current = false;
      later();
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "F10" && e.altKey && bar.current && range.current) {
        e.preventDefault();
        bar.current.querySelector<HTMLElement>("button")?.focus();
      } else if (e.key === "Escape" && range.current && !bar.current?.contains(document.activeElement)) {
        document.getSelection()?.collapseToEnd();
      }
    };
    document.addEventListener("selectionchange", later);
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    root?.addEventListener("keydown", key);
    later();
    return () => {
      clearTimeout(timer);
      document.removeEventListener("selectionchange", later);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      root?.removeEventListener("keydown", key);
    };
  }, [editor, look]);
  useLayoutEffect(() => {
    if (open) stand();
  }, [open, pieces, stand]);
  useEffect(() => {
    if (!open) return;
    const again = () => stand();
    window.addEventListener("resize", again);
    window.addEventListener("scroll", again, { capture: true, passive: true });
    return () => {
      window.removeEventListener("resize", again);
      window.removeEventListener("scroll", again, { capture: true });
    };
  }, [open, stand]);
  useEffect(() => {
    const p = place.current;
    return () => {
      cancelAnimationFrame(p.frame);
      p.frame = 0;
    };
  }, []);

  const value = useMemo<Bar>(
    () => ({
      pieces,
      look,
      restore: () => {
        const sel = document.getSelection();
        if (!range.current || !sel) return;
        editor.current?.focus({ preventScroll: true });
        sel.removeAllRanges();
        sel.addRange(range.current);
      },
    }),
    [pieces, look, editor],
  );
  return (
    <BarContext value={value}>
      <div
        ref={bar}
        role="toolbar"
        aria-label={label}
        inert={!open}
        data-slot="moon-float"
        data-open={open ? "" : undefined}
        className={cn("moon-float", className)}
        // pressing a button must not let go of the words
        onPointerDown={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if (e.key === "Escape") return value.restore();
          const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
          if (!by) return;
          e.preventDefault();
          const all = [...e.currentTarget.querySelectorAll<HTMLElement>("button:not([disabled])")];
          const way = getComputedStyle(e.currentTarget).direction === "rtl" ? -1 : 1;
          all[(all.indexOf(document.activeElement as HTMLElement) + by * way + all.length) % all.length]?.focus();
        }}
        {...props}
      >
        {children}
      </div>
    </BarContext>
  );
}

export type FloatingToolbarButtonProps = Omit<React.ComponentProps<"button">, "onClick"> & {
  label: string;
  /** The icon. */
  children: React.ReactNode;
  /** Whether the words in this element already have it, such as `(el) => !!el.closest("strong")`. Without it there is no line. */
  has?: (el: HTMLElement) => boolean;
  /** Does it to the selection, which is put back first. `on` is true when all of it already has it. */
  onPress: (on: boolean) => void;
  /** Shown in the tooltip and told to a screen reader: “⌘B”. */
  keys?: string;
};

export function FloatingToolbarButton({ label, children, has, onPress, keys, className, ...props }: FloatingToolbarButtonProps) {
  const bar = useContext(BarContext);
  if (!bar) throw new Error("Put FloatingToolbarButton inside FloatingToolbar.");
  /** Where it applies, with neighbours joined. */
  const ink: [number, number][] = [];
  if (has)
    for (const p of bar.pieces) {
      if (!has(p.el)) continue;
      const last = ink[ink.length - 1];
      if (last && p.from - last[1] < 0.001) last[1] = p.to;
      else ink.push([p.from, p.to]);
    }
  const share = ink.reduce((s, [a, b]) => s + b - a, 0);
  const all = share > 0.999;
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-label={label}
      aria-pressed={has ? (all ? true : share > 0 ? "mixed" : false) : undefined}
      title={keys ? `${label} (${keys})` : label}
      className={cn("moon-float-button moon-target", className)}
      onClick={() => {
        bar.restore();
        onPress(all);
        bar.look();
      }}
      {...props}
    >
      {children}
      {has && (
        <span aria-hidden className="moon-float-line">
          {ink.map(([a, b], i) => (
            <span key={i} style={{ insetInlineStart: `${a * 100}%`, width: `max(2px, ${(b - a) * 100}%)` }} />
          ))}
        </span>
      )}
    </button>
  );
}

/** A thin line between two groups of buttons. */
export function FloatingToolbarGap() {
  return <span aria-hidden className="moon-float-gap" />;
}

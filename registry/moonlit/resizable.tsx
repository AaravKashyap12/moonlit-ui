"use client";

import { Children, createContext, isValidElement, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from "react";
import type { ComponentProps, KeyboardEvent, PointerEvent } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./resizable.css";

/*
 * Resizable panels, divided by a ruled seam.
 *
 * Panels sit side by side (or stacked) and share the group's length in
 * percent. Between two panels is a seam: a hairline rule with a 13 px
 * invisible hit area around it (23 px on touch). Dragging moves only the two
 * panels either side, 1:1 with the pointer, and stops at their minimum and
 * maximum sizes. The rule thickens a hair on hover or while dragging; nothing
 * else moves.
 *
 * The seam is a focusable `role="separator"`: its value is the size of the
 * panel before it. Arrow keys step 5 % (Shift for 1 %), Home and End go to
 * the limits, and Enter or a double-click puts every panel back to its
 * default size.
 */

type Direction = "horizontal" | "vertical";

type PanelSpec = { id: string; defaultSize?: number; minSize: number; maxSize: number };

type GroupCtx = {
  direction: Direction;
  sizes: number[];
  specs: PanelSpec[];
  panelId: (index: number) => string;
  startDrag: (handle: number, e: PointerEvent<HTMLElement>) => void;
  resize: (handle: number, size: number) => void;
  reset: () => void;
};

const GroupContext = createContext<GroupCtx | null>(null);
/** Each direct child learns its place: the nth panel, or the nth seam. */
const PlaceContext = createContext<{ panel?: number; handle?: number }>({});

const round = (n: number) => Math.round(n * 100) / 100;

/** Fills in missing default sizes and scales the set to 100 %. */
function defaults(specs: PanelSpec[]) {
  const given = specs.reduce((a, s) => a + (s.defaultSize ?? 0), 0);
  const missing = specs.filter((s) => s.defaultSize === undefined).length;
  const share = missing ? Math.max(0, 100 - given) / missing : 0;
  const raw = specs.map((s) => s.defaultSize ?? share);
  const total = raw.reduce((a, b) => a + b, 0) || 1;
  return raw.map((v) => (v / total) * 100);
}

export type ResizablePanelGroupProps = Omit<ComponentProps<"div">, "dir"> & {
  /** Side by side, or stacked. */
  direction?: Direction;
  /** Called with every panel's size in percent after a drag or a key press. */
  onLayout?: (sizes: number[]) => void;
};

/**
 * Lays out ResizablePanel and ResizableHandle children (direct children, in
 * order: panel, seam, panel…) and owns their sizes.
 */
export function ResizablePanelGroup({ direction = "horizontal", onLayout, className, children, ...props }: ResizablePanelGroupProps) {
  const base = useId();
  const root = useRef<HTMLDivElement>(null);

  // read each panel's limits from its props, so they can change without remounting
  const specs: PanelSpec[] = [];
  Children.forEach(children, (child) => {
    if (isValidElement<ResizablePanelProps>(child) && child.type === ResizablePanel) {
      const p = child.props;
      specs.push({ id: p.id ?? "", defaultSize: p.defaultSize, minSize: p.minSize ?? 10, maxSize: p.maxSize ?? 100 });
    }
  });
  const specKey = specs.map((s) => `${s.defaultSize ?? "-"}`).join("|");
  const limitKey = specs.map((s) => `${s.id}:${s.minSize}:${s.maxSize}`).join("|");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const initial = useMemo(() => defaults(specs), [specKey]);
  const [sizes, setSizes] = useState(initial);
  const [lastKey, setLastKey] = useState(specKey);
  if (lastKey !== specKey) {
    setLastKey(specKey);
    setSizes(initial);
  }

  const sizesRef = useRef(sizes);
  sizesRef.current = sizes;
  const specsRef = useRef(specs);
  specsRef.current = specs;
  const layoutRef = useRef(onLayout);
  layoutRef.current = onLayout;

  /** Moves the seam after panel `h` so that panel h becomes `size`, within both neighbours' limits. */
  const place = useCallback((h: number, size: number, from: number[]) => {
    const s = specsRef.current;
    const a = s[h];
    const b = s[h + 1];
    if (!a || !b) return from;
    const pair = from[h]! + from[h + 1]!;
    const lo = Math.max(a.minSize, pair - b.maxSize);
    const hi = Math.min(a.maxSize, pair - b.minSize);
    const next = Math.min(Math.max(size, lo), Math.max(lo, hi));
    const out = from.slice();
    out[h] = next;
    out[h + 1] = pair - next;
    return out;
  }, []);

  const commit = useCallback((next: number[]) => {
    sizesRef.current = next;
    setSizes(next);
  }, []);

  const resize = useCallback(
    (h: number, size: number) => {
      const next = place(h, size, sizesRef.current);
      commit(next);
      layoutRef.current?.(next.map(round));
    },
    [place, commit],
  );

  const reset = useCallback(() => {
    commit(initial);
    layoutRef.current?.(initial.map(round));
  }, [initial, commit]);

  const drag = useRef<{ h: number; start: number; from: number[]; length: number; el: HTMLElement; id: number } | null>(null);
  const startDrag = useCallback(
    (h: number, e: PointerEvent<HTMLElement>) => {
      if (e.button !== 0 || !root.current) return;
      e.preventDefault();
      const el = e.currentTarget;
      el.setPointerCapture(e.pointerId);
      el.focus({ preventScroll: true });
      const box = root.current.getBoundingClientRect();
      // the panels' own length: the group less its seams
      let seams = 0;
      root.current.querySelectorAll<HTMLElement>(":scope > [data-slot=moon-resizable-handle]").forEach((n) => {
        seams += direction === "horizontal" ? n.offsetWidth : n.offsetHeight;
      });
      const length = (direction === "horizontal" ? box.width : box.height) - seams;
      drag.current = { h, start: direction === "horizontal" ? e.clientX : e.clientY, from: sizesRef.current, length, el, id: e.pointerId };
      el.setAttribute("data-dragging", "");
      document.documentElement.setAttribute("data-resizing", direction);
    },
    [direction],
  );

  useEffect(() => {
    const move = (e: globalThis.PointerEvent) => {
      const d = drag.current;
      if (!d || e.pointerId !== d.id) return;
      const delta = ((direction === "horizontal" ? e.clientX : e.clientY) - d.start) / d.length;
      commit(place(d.h, d.from[d.h]! + delta * 100, d.from));
    };
    const end = (e: globalThis.PointerEvent) => {
      const d = drag.current;
      if (!d || e.pointerId !== d.id) return;
      drag.current = null;
      d.el.removeAttribute("data-dragging");
      document.documentElement.removeAttribute("data-resizing");
      layoutRef.current?.(sizesRef.current.map(round));
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      document.documentElement.removeAttribute("data-resizing");
    };
  }, [direction, place, commit]);

  const panelId = useCallback((i: number) => specsRef.current[i]?.id || `${base}-panel-${i}`, [base]);
  const ctx = useMemo<GroupCtx>(
    () => ({ direction, sizes, specs: specsRef.current, panelId, startDrag, resize, reset }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [direction, sizes, limitKey, panelId, startDrag, resize, reset],
  );

  let panel = 0;
  let handle = 0;
  return (
    <GroupContext.Provider value={ctx}>
      <div
        ref={root}
        data-slot="moon-resizable-group"
        data-direction={direction}
        className={cn("flex min-h-0 min-w-0", direction === "vertical" ? "flex-col" : "flex-row", className)}
        {...props}
      >
        {Children.map(children, (child) => {
          if (!isValidElement(child)) return child;
          if (child.type === ResizablePanel) return <PlaceContext.Provider value={{ panel: panel++ }}>{child}</PlaceContext.Provider>;
          if (child.type === ResizableHandle) return <PlaceContext.Provider value={{ handle: handle++ }}>{child}</PlaceContext.Provider>;
          return child;
        })}
      </div>
    </GroupContext.Provider>
  );
}

export type ResizablePanelProps = ComponentProps<"div"> & {
  /** Starting size, percent of the group. Panels without one share what is left. */
  defaultSize?: number;
  /** Smallest size, percent. Defaults to 10. */
  minSize?: number;
  /** Largest size, percent. Defaults to 100. */
  maxSize?: number;
};

/** One panel. Its size is a share of the group; content that does not fit is clipped, so give it its own scroll if needed. */
export function ResizablePanel({ defaultSize: _d, minSize: _min, maxSize: _max, className, style, id, children, ...props }: ResizablePanelProps) {
  const group = useContext(GroupContext);
  const { panel = 0 } = useContext(PlaceContext);
  if (!group) throw new Error("<ResizablePanel> must be inside <ResizablePanelGroup>.");
  const size = group.sizes[panel] ?? 0;
  return (
    <div
      id={id ?? group.panelId(panel)}
      data-slot="moon-resizable-panel"
      className={cn("relative min-h-0 min-w-0 overflow-hidden", className)}
      style={{ flex: `${size} 1 0px`, ...style }}
      {...props}
    >
      {children}
    </div>
  );
}

export type ResizableHandleProps = Omit<ComponentProps<"div">, "children"> & {
  /** Accessible name. Defaults to "Resize" plus the panel's id. Name it after the panel before it, e.g. "Resize sidebar". */
  "aria-label"?: string;
};

/** The seam between two panels: a ruled line, a wide invisible grip, and a separator for keyboard and assistive tech. */
export function ResizableHandle({ className, onKeyDown, onDoubleClick, onPointerDown, ...props }: ResizableHandleProps) {
  const group = useContext(GroupContext);
  const { handle = 0 } = useContext(PlaceContext);
  if (!group) throw new Error("<ResizableHandle> must be inside <ResizablePanelGroup>.");
  const { direction, sizes, specs } = group;
  const a = specs[handle];
  const b = specs[handle + 1];
  const pair = (sizes[handle] ?? 0) + (sizes[handle + 1] ?? 0);
  const lo = a && b ? Math.max(a.minSize, pair - b.maxSize) : 0;
  const hi = a && b ? Math.min(a.maxSize, pair - b.minSize) : 100;
  const now = sizes[handle] ?? 0;
  const back = direction === "horizontal" ? "ArrowLeft" : "ArrowUp";
  const forward = direction === "horizontal" ? "ArrowRight" : "ArrowDown";

  function keyDown(e: KeyboardEvent<HTMLDivElement>) {
    onKeyDown?.(e);
    if (e.defaultPrevented) return;
    const step = e.shiftKey ? 1 : 5;
    let next: number | null = null;
    if (e.key === back) next = now - step;
    else if (e.key === forward) next = now + step;
    else if (e.key === "Home") next = lo;
    else if (e.key === "End") next = hi;
    else if (e.key === "Enter") {
      e.preventDefault();
      group!.reset();
      return;
    }
    if (next === null) return;
    e.preventDefault();
    // whole steps: 5 % from 32 % lands on 35 %, not 37 %
    if (e.key === back || e.key === forward) next = e.key === back ? Math.ceil(now / step - 1e-6) * step - step : Math.floor(now / step + 1e-6) * step + step;
    group!.resize(handle, next);
  }

  return (
    <div
      role="separator"
      tabIndex={0}
      aria-orientation={direction === "horizontal" ? "vertical" : "horizontal"}
      aria-controls={group.panelId(handle)}
      aria-valuenow={Math.round(now)}
      aria-valuemin={Math.round(lo)}
      aria-valuemax={Math.round(hi)}
      aria-label={props["aria-label"] ?? "Resize"}
      data-slot="moon-resizable-handle"
      data-direction={direction}
      className={cn("moon-resizable-handle", className)}
      onPointerDown={(e) => {
        onPointerDown?.(e);
        if (!e.defaultPrevented) group.startDrag(handle, e);
      }}
      onDoubleClick={(e) => {
        onDoubleClick?.(e);
        if (!e.defaultPrevented) group.reset();
      }}
      onKeyDown={keyDown}
      {...props}
    >
      <span aria-hidden data-slot="moon-resizable-rule" className="moon-resizable-rule" />
    </div>
  );
}

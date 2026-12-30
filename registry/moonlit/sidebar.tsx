"use client";

import { Dialog } from "@base-ui/react/dialog";
import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { ChevronRight, PanelLeft } from "lucide-react";
import { Children, createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./sidebar.css";

/*
 * Sidebar: one object at every width.
 *
 * There is no open drawing and shut drawing. There is a width, and everything
 * is worked out from it: the words fade where the edge meets them, a count
 * shrinks to a dot on its icon, a group's title turns into a line, nested rows
 * close up. The icons stay in one column. So it can be dragged slowly from
 * wide to icons and back, and it is right at every place on the way.
 *
 * Shut to icons, one flag slides along beside them with each name, and with
 * whatever is nested inside. In a narrow window it comes in over the page.
 */

const RAIL = 56;
/** From here up the words are all there; below it they are folding. */
const FULL = 200;
/** Let go narrower than this and it shuts to icons. */
const SHUT = 128;
const NARROW = 640;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

type Flag = { row: HTMLElement; label: string; count?: number; items?: React.ReactNode; held?: boolean };
type Layout = {
  narrow: boolean;
  open: boolean;
  setOpen: (open: boolean) => void;
  sheet: boolean;
  setSheet: (open: boolean) => void;
  frame: HTMLDivElement | null;
  /** The width when open. */
  wide: React.RefObject<number>;
  id: string;
};
type Rail = { rail: boolean; inFlag: boolean; flag: Flag | null; show: (flag: Flag | null, soon?: boolean) => void };

const LayoutContext = createContext<Layout | null>(null);
const RailContext = createContext<Rail>({ rail: false, inFlag: false, flag: null, show: () => {} });
const useSide = () => {
  const c = useContext(LayoutContext);
  if (!c) throw new Error("Put Sidebar, SidebarPage and SidebarToggle inside SidebarLayout.");
  return c;
};

/* ---- the layout ---- */

export type SidebarLayoutProps = React.ComponentProps<"div"> & {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The key that opens and shuts it with ⌘ or Ctrl. Null for none. */
  shortcut?: string | null;
};

/** Holds the sidebar and the page beside it. Give it the height it should fill. */
export function SidebarLayout({ open: openProp, defaultOpen = true, onOpenChange, shortcut = "b", className, children, ...props }: SidebarLayoutProps) {
  const [own, setOwn] = useState(defaultOpen);
  const open = openProp ?? own;
  const [sheet, setSheet] = useState(false);
  const [frame, setFrame] = useState<HTMLDivElement | null>(null);
  const [narrow, setNarrow] = useState(false);
  const wide = useRef(244);
  const id = useId();
  const setOpen = useCallback(
    (next: boolean) => {
      setOwn(next);
      onOpenChange?.(next);
    },
    [onOpenChange],
  );
  useLayoutEffect(() => {
    if (!frame) return;
    const look = () => setNarrow(frame.clientWidth < NARROW);
    look();
    const o = new ResizeObserver(look);
    o.observe(frame);
    return () => o.disconnect();
  }, [frame]);
  useEffect(() => {
    if (!shortcut) return;
    const key = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== shortcut || !(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey) return;
      e.preventDefault();
      if (narrow) setSheet((s) => !s);
      else setOpen(!open);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [shortcut, narrow, open, setOpen]);
  const value = useMemo(() => ({ narrow, open, setOpen, sheet, setSheet, frame, wide, id }), [narrow, open, setOpen, sheet, frame, id]);
  return (
    <LayoutContext value={value}>
      <div ref={setFrame} data-slot="moon-sidebar-layout" className={cn("moon-sidebar-layout", className)} {...props}>
        {children}
      </div>
    </LayoutContext>
  );
}

/** The page beside the sidebar: a `<main>`, or with `render={<div />}` something else, for an app shown inside another page. */
export function SidebarPage({ render, className, ...props }: useRender.ComponentProps<"main">) {
  return useRender({
    defaultTagName: "main",
    render,
    props: mergeProps<"main">({ className: cn("moon-sidebar-page", className) }, props),
    state: { slot: "moon-sidebar-page" },
  });
}

/** Opens and shuts it. Put it in the page’s own header. */
export function SidebarToggle({ className, onClick, children, ...props }: React.ComponentProps<"button">) {
  const { narrow, open, setOpen, sheet, setSheet, id } = useSide();
  const on = narrow ? sheet : open;
  return (
    <button
      type="button"
      data-slot="moon-sidebar-toggle"
      aria-label={on ? "Shut the sidebar" : "Open the sidebar"}
      aria-expanded={on}
      aria-controls={id}
      className={cn("moon-sidebar-toggle moon-target", className)}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented) return;
        if (narrow) setSheet(!sheet);
        else setOpen(!open);
      }}
      {...props}
    >
      {children ?? <PanelLeft aria-hidden />}
    </button>
  );
}

/* ---- the sidebar ---- */

export type SidebarProps = Omit<React.ComponentProps<"nav">, "aria-label"> & {
  /** Names it for a screen reader, such as “Main”. */
  label: string;
  /** Its width when open, in px. People can change it by dragging the edge. */
  defaultWidth?: number;
  maxWidth?: number;
  /** After the edge has been dragged, or moved with the arrow keys. */
  onWidthChange?: (width: number) => void;
};

/** The sidebar. Put SidebarHeader, SidebarBody and SidebarFooter inside. */
export function Sidebar({ label, defaultWidth = 244, maxWidth = 340, onWidthChange, className, children, ...props }: SidebarProps) {
  const { narrow, open, setOpen, sheet, setSheet, frame, wide, id } = useSide();
  const root = useRef<HTMLElement>(null);
  const edge = useRef<HTMLDivElement>(null);
  const w = useRef(open ? defaultWidth : RAIL);
  const goal = useRef(w.current);
  const loop = useRef(0);
  const [rail, setRail] = useState(!open);
  const [flag, setFlag] = useState<Flag | null>(null);
  const later = useRef(0);

  const put = useCallback((width: number) => {
    w.current = width;
    const el = root.current;
    if (!el) return;
    el.style.setProperty("--moon-sidebar-width", `${width.toFixed(2)}px`);
    el.style.setProperty("--moon-sidebar-fold", clamp((width - RAIL) / (FULL - RAIL), 0, 1).toFixed(4));
    setRail(width < RAIL + 28);
  }, []);

  /** Moves to a width from wherever it is, at whatever speed it already has. */
  const glide = useCallback(
    (to: number, speed = 0) => {
      goal.current = to;
      cancelAnimationFrame(loop.current);
      if (calm()) return put(to);
      let v = speed;
      let last = performance.now();
      const step = (t: number) => {
        let dt = Math.min(0.032, (t - last) / 1000);
        last = t;
        // a spring that never overshoots: about 420 ms to come to rest
        for (; dt > 0; dt -= 0.004) {
          const h = Math.min(dt, 0.004);
          v += (-190 * (w.current - to) - 27.6 * v) * h;
          w.current += v * h;
        }
        if (Math.abs(w.current - to) < 0.3 && Math.abs(v) < 8) return put(to);
        put(w.current);
        loop.current = requestAnimationFrame(step);
      };
      loop.current = requestAnimationFrame(step);
    },
    [put],
  );

  useLayoutEffect(() => {
    wide.current = defaultWidth;
    put(open ? defaultWidth : RAIL);
    // only the first time: afterwards the width is the reader’s
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [narrow]);
  useEffect(() => {
    const to = open ? wide.current : RAIL;
    if (goal.current !== to) glide(to);
    if (open) setFlag(null);
  }, [open, glide, wide]);
  useEffect(() => () => (cancelAnimationFrame(loop.current), clearTimeout(later.current)), []);

  const show = useCallback((next: Flag | null, soon?: boolean) => {
    clearTimeout(later.current);
    if (next || soon) setFlag(next);
    // time to cross from the icon to the flag
    else later.current = window.setTimeout(() => setFlag((f) => (f?.held ? f : null)), 140);
  }, []);
  const value = useMemo(() => ({ rail, inFlag: false, flag, show }), [rail, flag, show]);

  const settle = (width: number, speed = 0) => {
    const aim = width + speed * 0.1;
    if (aim < SHUT) {
      glide(RAIL, speed);
      if (open) setOpen(false);
      return;
    }
    const to = clamp(aim, FULL, maxWidth);
    wide.current = to;
    glide(to, speed);
    if (!open) setOpen(true);
    onWidthChange?.(Math.round(to));
  };

  if (narrow)
    return (
      <Dialog.Root open={sheet} onOpenChange={setSheet}>
        <Dialog.Portal container={frame}>
          <Dialog.Backdrop className="moon-sidebar-scrim" />
          <Dialog.Popup id={id} data-slot="moon-sidebar" aria-label={label} className={cn("moon-sidebar moon-sidebar-sheet", className)} style={{ "--moon-sidebar-width": "min(292px, calc(100% - 48px))", "--moon-sidebar-fold": 1 } as React.CSSProperties}>
            <RailContext value={{ rail: false, inFlag: false, flag: null, show }}>
              <nav aria-label={label} className="moon-sidebar-inner" onClick={(e) => (e.target as HTMLElement).closest("a, [data-goes]") && setSheet(false)}>
                {children}
              </nav>
            </RailContext>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    );

  return (
    <RailContext value={value}>
      <nav
        ref={root}
        id={id}
        aria-label={label}
        data-slot="moon-sidebar"
        data-rail={rail ? "" : undefined}
        className={cn("moon-sidebar", className)}
        style={{ "--moon-sidebar-width": `${open ? defaultWidth : RAIL}px`, "--moon-sidebar-fold": open ? 1 : 0 } as React.CSSProperties}
        onPointerLeave={() => show(null)}
        onKeyDown={(e) => {
          if (e.key !== "Escape" || !flag) return;
          e.stopPropagation();
          flag.row.focus();
          show(null, true);
        }}
        onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && show(null, true)}
        {...props}
      >
        <div className="moon-sidebar-inner">{children}</div>
        <FlagPanel flag={rail ? flag : null} show={show} root={root} />
        <div
          ref={edge}
          role="separator"
          aria-orientation="vertical"
          aria-label="Sidebar width"
          aria-valuemin={RAIL}
          aria-valuemax={maxWidth}
          aria-valuenow={rail ? RAIL : Math.round(wide.current)}
          aria-valuetext={rail ? "Icons only" : undefined}
          tabIndex={0}
          data-slot="moon-sidebar-edge"
          className="moon-sidebar-edge"
          onDoubleClick={() => setOpen(!open)}
          onKeyDown={(e) => {
            const back = getComputedStyle(e.currentTarget).direction === "rtl" ? "ArrowRight" : "ArrowLeft";
            if (e.key === "Enter" || e.key === " ") setOpen(!open);
            else if (e.key === "Home") settle(RAIL);
            else if (e.key === "End") settle(maxWidth);
            else if (e.key === back) settle(goal.current <= FULL ? RAIL : Math.max(FULL, goal.current - 16));
            else if (e.key === "ArrowLeft" || e.key === "ArrowRight") settle(goal.current < FULL ? FULL : goal.current + 16);
            else return;
            e.preventDefault();
          }}
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            e.preventDefault();
            const el = e.currentTarget;
            el.setPointerCapture(e.pointerId);
            cancelAnimationFrame(loop.current);
            const way = getComputedStyle(el).direction === "rtl" ? -1 : 1;
            const from = w.current - e.clientX * way;
            let trail = [{ t: e.timeStamp, x: w.current }];
            let moved = false;
            show(null, true);
            el.toggleAttribute("data-held", true);
            const move = (m: PointerEvent) => {
              const x = from + m.clientX * way;
              if (Math.abs(x - trail[0].x) > 2) moved = true;
              if (!moved) return;
              // past either end it gives a little, then holds
              put(x > maxWidth ? maxWidth + (x - maxWidth) * 0.12 : x < RAIL ? RAIL + (x - RAIL) * 0.1 : x);
              trail = [...trail, { t: m.timeStamp, x: w.current }].filter((p) => m.timeStamp - p.t < 90);
            };
            const end = (m: PointerEvent) => {
              el.removeEventListener("pointermove", move);
              el.removeEventListener("pointerup", end);
              el.removeEventListener("pointercancel", end);
              el.toggleAttribute("data-held", false);
              if (!moved) return glide(goal.current);
              const a = trail[0];
              const z = trail[trail.length - 1];
              const speed = a && z && z.t > a.t && m.timeStamp - z.t < 60 ? ((z.x - a.x) / (z.t - a.t)) * 1000 : 0;
              settle(w.current, clamp(speed, -1600, 1600));
            };
            el.addEventListener("pointermove", move);
            el.addEventListener("pointerup", end);
            el.addEventListener("pointercancel", end);
          }}
        />
      </nav>
    </RailContext>
  );
}

/** The one flag beside the icons: it slides from row to row and changes its words. */
function FlagPanel({ flag, show, root }: { flag: Flag | null; show: Rail["show"]; root: React.RefObject<HTMLElement | null> }) {
  const last = useRef<Flag | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  if (flag) last.current = flag;
  const f = flag ?? last.current;
  useLayoutEffect(() => {
    const el = panel.current;
    if (!el || !flag || !root.current) return;
    const box = root.current.getBoundingClientRect();
    const r = flag.row.getBoundingClientRect();
    const y = clamp(r.top - box.top + (flag.items ? -4 : r.height / 2 - 15), 6, Math.max(6, box.height - el.offsetHeight - 6));
    if (!el.dataset.open) el.style.transitionProperty = "opacity, visibility";
    el.style.translate = `0 ${y}px`;
    void el.offsetTop;
    el.style.transitionProperty = "";
    el.dataset.open = "true";
    if (flag.held) el.querySelector<HTMLElement>("a, button")?.focus();
  }, [flag, root]);
  useEffect(() => {
    if (!flag && panel.current) delete panel.current.dataset.open;
  }, [flag]);
  const value = useMemo(() => ({ rail: false, inFlag: true, flag: null, show: () => {} }), []);
  return (
    <div
      ref={panel}
      data-slot="moon-sidebar-flag"
      data-items={f?.items ? "" : undefined}
      className="moon-sidebar-flag"
      onPointerEnter={() => flag && show(flag)}
      onClick={(e) => (e.target as HTMLElement).closest("a, button") && show(null, true)}
    >
      {f && (
        <>
          <span aria-hidden={!f.items || undefined} className="moon-sidebar-flag-name">
            {f.label}
            {!!f.count && <span className="moon-sidebar-flag-count">{f.count}</span>}
          </span>
          {f.items && (
            <RailContext value={value}>
              <ul className="moon-sidebar-list">{f.items}</ul>
            </RailContext>
          )}
        </>
      )}
    </div>
  );
}

/** Stays at the top. */
export function SidebarHeader({ className, ...props }: React.ComponentProps<"ul">) {
  return <ul data-slot="moon-sidebar-header" className={cn("moon-sidebar-list moon-sidebar-header", className)} {...props} />;
}
/** Everything between the header and the footer. It scrolls. */
export function SidebarBody({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="moon-sidebar-body" className={cn("moon-sidebar-body", className)} {...props} />;
}
/** Stays at the bottom. */
export function SidebarFooter({ className, ...props }: React.ComponentProps<"ul">) {
  return <ul data-slot="moon-sidebar-footer" className={cn("moon-sidebar-list moon-sidebar-footer", className)} {...props} />;
}

export type SidebarGroupProps = React.ComponentProps<"div"> & { label?: string };

/** Rows that belong together, with an optional title. Shut, the title is a line. */
export function SidebarGroup({ label, className, children, ...props }: SidebarGroupProps) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={label ? id : undefined} data-slot="moon-sidebar-group" className={cn("moon-sidebar-group", className)} {...props}>
      {label && (
        <div className="moon-sidebar-title">
          <span id={id}>{label}</span>
        </div>
      )}
      <ul className="moon-sidebar-list">{children}</ul>
    </div>
  );
}

export type SidebarItemProps = Omit<React.ComponentProps<"button">, "children" | "onClick"> & {
  label: string;
  /** An icon, a coloured dot or a small picture. It stays put at every width. */
  icon?: React.ReactNode;
  href?: string;
  onClick?: (event: React.MouseEvent<HTMLElement>) => void;
  /** The page you are on. */
  active?: boolean;
  count?: number;
  /** A quieter second line, as for an account. */
  note?: string;
  /** Something small at the end: a key, a chevron. It folds away with the words. */
  end?: React.ReactNode;
  /** Looks like a search field. */
  field?: boolean;
  /** Rows inside this one. */
  children?: React.ReactNode;
  defaultExpanded?: boolean;
};

/** One row: a link if it has an `href`, else a button. With rows inside, it opens and shuts them. */
export function SidebarItem({ label, icon, href, onClick, active, count, note, end, field, children, defaultExpanded = false, className, ref: _, ...props }: SidebarItemProps) {
  const { rail, inFlag, flag, show } = useContext(RailContext);
  const [expanded, setExpanded] = useState(defaultExpanded);
  const inside = Children.count(children);
  const mine = useRef<HTMLElement | null>(null);
  const list = useId();
  const flagged = !!flag && flag.row === mine.current;
  const raise = (held?: boolean) => rail && !inFlag && mine.current && show({ row: mine.current, label, count, items: inside ? children : undefined, held });
  const shared = {
    "data-slot": "moon-sidebar-item",
    "data-field": field ? "" : undefined,
    "data-tall": note ? "" : undefined,
    "data-flagged": flagged ? "" : undefined,
    "aria-current": active ? ("page" as const) : undefined,
    className: cn("moon-sidebar-item", className),
    onPointerEnter: (e: React.PointerEvent) => {
      if (e.pointerType !== "touch") raise();
    },
    onFocus: (e: React.FocusEvent<HTMLElement>) => {
      if (e.currentTarget.matches(":focus-visible")) raise();
    },
    onClick: (e: React.MouseEvent<HTMLElement>) => {
      onClick?.(e);
      if (!inside) return;
      if (rail) raise(true);
      else setExpanded((x) => !x);
    },
    children: (
      <>
        {icon !== undefined && <span className="moon-sidebar-icon">{icon}</span>}
        <span className="moon-sidebar-words" data-bare={icon === undefined ? "" : undefined}>
          <span>
            {label}
            {!!count && <span className="sr-only">, {count} new</span>}
          </span>
          {note && <span className="moon-sidebar-note">{note}</span>}
        </span>
        {!!count && (
          <span aria-hidden className="moon-sidebar-count">
            <span>{count > 99 ? "99+" : count}</span>
          </span>
        )}
        {end && <span className="moon-sidebar-end">{end}</span>}
        {!!inside && <ChevronRight aria-hidden className="moon-sidebar-chevron" />}
      </>
    ),
  };
  const hold = (el: HTMLElement | null) => {
    mine.current = el;
  };
  return (
    <li data-expanded={expanded ? "" : undefined} className="moon-sidebar-row">
      {href !== undefined ? (
        <a ref={hold} href={href} {...(props as unknown as React.ComponentProps<"a">)} {...shared} />
      ) : (
        <button ref={hold} type="button" data-goes={inside ? undefined : ""} aria-expanded={inside ? (rail ? flagged : expanded) : undefined} aria-controls={inside && !rail ? list : undefined} {...props} {...shared} />
      )}
      {!!inside && (
        <div id={list} inert={rail || !expanded} className="moon-sidebar-inside" style={{ "--moon-sidebar-rows": inside } as React.CSSProperties}>
          <ul className="moon-sidebar-list">{children}</ul>
        </div>
      )}
    </li>
  );
}

"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./bottom-bar.css";

/*
 * Bottom bar: each tab says how far in you are.
 *
 * Every tab of an app keeps its own place, three pages in or none, and no bar
 * says so until you press it and land somewhere you had forgotten. Here a tab
 * has a dot for every page past its first. Hold it and the way back is there,
 * the page you are on nearest the thumb: slide up to one and let go.
 */

export type BottomBarItem = {
  id: string;
  label: string;
  icon: React.ReactNode;
  /** How many are waiting. */
  count?: number;
  /** The names of the pages from the first to the one you are on: `["Walks", "Coast path", "Day two"]`. */
  trail?: string[];
};
export type BottomBarProps = Omit<React.ComponentProps<"nav">, "children" | "defaultValue"> & {
  /** Names it for a screen reader. */
  label?: string;
  items: BottomBarItem[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** Go back, in this tab, to this page of its trail. Pressing the tab you are on asks for the first, 0. */
  onReturn?: (id: string, index: number) => void;
  /** The page being pointed at in the trail, or null, so that it can be shown before the finger lifts. */
  onPeek?: (at: { id: string; index: number } | null) => void;
};

const HOLD = 300;
const DOTS = 4;

export function BottomBar({ label = "Main", items, value: valueProp, defaultValue, onValueChange, onReturn, onPeek, className, ...props }: BottomBarProps) {
  const [own, setOwn] = useState(defaultValue ?? items[0]?.id);
  const value = valueProp ?? own;
  const nav = useRef<HTMLElement>(null);
  const stack = useRef<HTMLDivElement>(null);
  /** The tab whose trail is there. It stays drawn for a moment after it is shut. */
  const [open, setOpen] = useState<{ id: string; shut?: boolean } | null>(null);
  const [at, setAt] = useState<number | null>(null);
  const [place, setPlace] = useState({ left: 0, from: 0 });
  const keys = useRef(false);
  /** The tab whose dots rise, once, the first time it is two pages deep: there is something here to take hold of. */
  const [hint, setHint] = useState<string | null>(null);
  const hinted = useRef(false);
  const farIn = items.find((i) => i.id === value && (i.trail?.length ?? 1) > 2)?.id;
  useEffect(() => {
    if (!farIn || hinted.current) return;
    // once the new page has come to rest, so that it is seen
    const t = window.setTimeout(() => {
      if (hinted.current) return;
      hinted.current = true;
      setHint(farIn);
    }, 700);
    return () => clearTimeout(t);
  }, [farIn]);
  const shown = open && !open.shut ? items.find((i) => i.id === open.id) : undefined;
  const drawn = open ? items.find((i) => i.id === open.id) : undefined;

  const point = useCallback(
    (id: string, index: number | null) => {
      setAt(index);
      onPeek?.(index === null ? null : { id, index });
    },
    [onPeek],
  );
  const show = (id: string, byKeys = false) => {
    const item = items.find((i) => i.id === id);
    if (!item?.trail || item.trail.length < 2) return false;
    keys.current = byKeys;
    // whoever has held one knows
    hinted.current = true;
    setHint(null);
    setOpen({ id });
    setAt(byKeys ? item.trail.length - 2 : null);
    if (byKeys) onPeek?.({ id, index: item.trail.length - 2 });
    return true;
  };
  const shut = useCallback(
    (back = false) => {
      setOpen((o) => {
        if (o && back) nav.current?.querySelector<HTMLElement>(`[data-tab="${CSS.escape(o.id)}"]`)?.focus();
        return o && { ...o, shut: true };
      });
      setAt(null);
      onPeek?.(null);
    },
    [onPeek],
  );
  const go = (id: string) => {
    if (id === value) return;
    setOwn(id);
    onValueChange?.(id);
  };
  const choose = (item: BottomBarItem, index: number) => {
    if (index < item.trail!.length - 1) onReturn?.(item.id, index);
    go(item.id);
    shut(keys.current);
  };

  // over its own tab, and never past the ends of the bar
  useLayoutEffect(() => {
    const bar = nav.current, el = stack.current;
    if (!bar || !el || !open || open.shut) return;
    const tab = bar.querySelector<HTMLElement>(`[data-tab="${CSS.escape(open.id)}"]`)!;
    const middle = tab.offsetLeft + tab.offsetWidth / 2;
    const left = Math.min(bar.clientWidth - el.offsetWidth - 8, Math.max(8, middle - el.offsetWidth / 2));
    setPlace({ left, from: middle - left });
  }, [open]);
  useEffect(() => {
    if (!open?.shut) return;
    const t = window.setTimeout(() => setOpen(null), 240);
    return () => clearTimeout(t);
  }, [open]);
  useEffect(() => {
    if (at !== null && keys.current) stack.current?.querySelectorAll<HTMLElement>("[role=menuitem]")[at]?.focus();
  }, [at]);
  useEffect(() => {
    if (!shown) return;
    const away = (e: PointerEvent) => !nav.current?.contains(e.target as Node) && shut();
    const leave = (e: KeyboardEvent) => e.key === "Escape" && (e.preventDefault(), shut(true));
    window.addEventListener("pointerdown", away);
    window.addEventListener("keydown", leave);
    return () => (window.removeEventListener("pointerdown", away), window.removeEventListener("keydown", leave));
  }, [shown, shut]);

  /** The page of the trail under this point. A finger may stray to either side of it. */
  const under = (x: number, y: number) => {
    const rows = [...(stack.current?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? [])];
    const i = rows.findIndex((r) => {
      const b = r.getBoundingClientRect();
      return y >= b.top && y < b.bottom && x > b.left - 60 && x < b.right + 60;
    });
    return i < 0 ? null : i;
  };
  const skip = useRef(false);
  const stop = useRef<() => void>(undefined);
  useEffect(() => () => stop.current?.(), []);
  const press = (e: React.PointerEvent, item: BottomBarItem) => {
    if (e.button !== 0) return;
    skip.current = false;
    stop.current?.();
    const [x, y, id] = [e.clientX, e.clientY, e.pointerId];
    let held = false;
    let over: number | null = null;
    const timer = window.setTimeout(() => {
      held = show(item.id);
      // what follows is a choice, not a press
      skip.current = held;
    }, HOLD);
    const move = (m: PointerEvent) => {
      if (m.pointerId !== id) return;
      if (!held) return void (Math.hypot(m.clientX - x, m.clientY - y) > 12 && clearTimeout(timer));
      const next = under(m.clientX, m.clientY);
      if (next !== over) point(item.id, (over = next));
    };
    const up = (m: PointerEvent) => {
      if (m.pointerId !== id) return;
      stop.current?.();
      if (!held) return;
      if (over !== null && m.type === "pointerup") choose(item, over);
      // lifted where it came down: the trail stays, to be read and pressed
      else if (m.type !== "pointerup" || Math.hypot(m.clientX - x, m.clientY - y) > 24) shut();
    };
    stop.current = () => {
      clearTimeout(timer);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      stop.current = undefined;
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  return (
    <nav ref={nav} aria-label={label} data-slot="moon-bar" className={cn("moon-bar", className)} {...props}>
      {drawn && (
        <div
          ref={stack}
          role="menu"
          aria-label={`The way back in ${drawn.label}`}
          data-shut={open?.shut ? "" : undefined}
          className="moon-bar-trail"
          style={{ left: place.left, transformOrigin: `${place.from}px calc(100% + 20px)` }}
          onPointerLeave={(e) => e.pointerType === "mouse" && e.buttons === 0 && shown && point(drawn.id, null)}
          onKeyDown={(e) => {
            const last = drawn.trail!.length - 1;
            const now = at ?? last;
            const next = { ArrowUp: Math.max(0, now - 1), ArrowDown: Math.min(last, now + 1), Home: 0, End: last }[e.key];
            if (e.key === "Tab") return shut(true);
            if (next === undefined) return;
            e.preventDefault();
            keys.current = true;
            point(drawn.id, next);
          }}
        >
          {drawn.trail!.map((name, i, all) => (
            <button
              key={i}
              type="button"
              role="menuitem"
              tabIndex={-1}
              data-at={at === i ? "" : undefined}
              data-past={at !== null && i > at ? "" : undefined}
              data-here={i === all.length - 1 ? "" : undefined}
              className="moon-bar-page"
              onPointerMove={(e) => e.pointerType === "mouse" && e.buttons === 0 && shown && at !== i && ((keys.current = false), point(drawn.id, i))}
              onClick={() => shown && choose(drawn, i)}
            >
              <span aria-hidden className="moon-bar-step" />
              <span className="moon-bar-name">{name}</span>
              {i === all.length - 1 && <span className="moon-bar-here">{drawn.id === value ? "You are here" : "You left it here"}</span>}
            </button>
          ))}
        </div>
      )}
      <ul className="moon-bar-tabs">
        {items.map((item) => {
          const deep = Math.max(0, (item.trail?.length ?? 1) - 1);
          return (
            <li key={item.id}>
              <button
                type="button"
                data-tab={item.id}
                aria-current={item.id === value ? "page" : undefined}
                aria-label={[item.label, item.count && `${item.count} new`, deep && `${deep} ${deep > 1 ? "pages" : "page"} in, at ${item.trail![deep]}`].filter(Boolean).join(", ")}
                aria-description={deep ? "Up arrow for the way back" : undefined}
                data-held={shown?.id === item.id ? "" : undefined}
                className="moon-bar-tab"
                onPointerDown={(e) => press(e, item)}
                onContextMenu={(e) => {
                  if (!deep) return;
                  e.preventDefault();
                  if (shown?.id !== item.id) show(item.id);
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowUp" && show(item.id, true)) e.preventDefault();
                }}
                onClick={() => {
                  if (skip.current) return void (skip.current = false);
                  if (shown) shut();
                  if (item.id !== value) go(item.id);
                  else if (deep) onReturn?.(item.id, 0);
                }}
              >
                <span aria-hidden className="moon-bar-icon">
                  {item.icon}
                </span>
                <span className="moon-bar-label">{item.label}</span>{" "}
                {!!item.count && (
                  <span aria-hidden className="moon-bar-count">
                    {item.count > 99 ? "99+" : item.count}
                  </span>
                )}
                <span aria-hidden data-hint={hint === item.id ? "" : undefined} className="moon-bar-dots" onAnimationEnd={(e) => e.target === e.currentTarget.children[DOTS - 1] && setHint(null)}>
                  {Array.from({ length: DOTS }, (_, i) => (
                    <i key={i} style={{ "--moon-bar-n": i } as React.CSSProperties} data-on={i < deep ? "" : undefined} data-more={i === DOTS - 1 && deep > DOTS ? "" : undefined} />
                  ))}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

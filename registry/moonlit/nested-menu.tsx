"use client";

import { Popover } from "@base-ui/react/popover";
import { Check, ChevronRight } from "lucide-react";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./nested-menu.css";

/*
 * Nested menu: it goes in, and never out to the side.
 *
 * A menu that flies out has to be chased across, and on a phone there is no
 * side to fly to. Here you go in where you are: the level you came from closes
 * to a spine, like a book put back on the shelf, with its name up the back.
 * Every level you came through is in sight, and a press on its spine is the way
 * back. And a branch says what is chosen inside it before you open it.
 */

export type NestedItem = {
  id: string;
  label: string;
  icon?: React.ReactNode;
  /** What is chosen inside, or a shortcut: “A5”. A branch with something ticked in it says so by itself. */
  aside?: React.ReactNode;
  /** One of several. Choosing it leaves the menu open. */
  checked?: boolean;
  disabled?: boolean;
  tone?: "danger";
  /** What is behind this one. */
  items?: NestedItem[];
  onSelect?: () => void;
};
export type NestedMenuProps = {
  /** Names the menu, and stands on its first spine. */
  label: string;
  items: NestedItem[];
  /** The ids on the way to the one that was chosen: `["paper", "size", "a5"]`. */
  onSelect?: (path: string[]) => void;
  /** The button that opens it. */
  trigger: React.ReactElement;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Where it opens to begin with: the ids of the branches. */
  defaultPath?: string[];
  align?: "start" | "center" | "end";
  container?: HTMLElement | null;
  className?: string;
};

const SPINE = 34;
/** What is ticked anywhere inside a branch, first one first. */
const chosen = (item: NestedItem): string | undefined => {
  for (const i of item.items ?? []) {
    const c = i.items ? chosen(i) : i.checked ? i.label : undefined;
    if (c) return c;
  }
  return undefined;
};

export function NestedMenu({ label, items, onSelect, trigger, open: openProp, defaultOpen = false, onOpenChange, defaultPath, align = "start", container, className }: NestedMenuProps) {
  const [own, setOwn] = useState(defaultOpen);
  const open = openProp ?? own;
  const change = (next: boolean) => {
    setOwn(next);
    onOpenChange?.(next);
  };
  const popup = useRef<HTMLDivElement>(null);
  return (
    <Popover.Root open={open} onOpenChange={change}>
      <Popover.Trigger render={trigger} aria-haspopup="menu" />
      <Popover.Portal container={container ?? undefined}>
        <Popover.Positioner align={align} sideOffset={6} collisionPadding={8} className="moon-nest-place">
          {/* the rows take the focus themselves */}
          <Popover.Popup ref={popup} initialFocus={false} data-slot="moon-nest" aria-label={label} className={cn("moon-nest", className)}>
            <Levels label={label} items={items} defaultPath={defaultPath ?? []} choose={(path, item) => {
              item.onSelect?.();
              onSelect?.(path);
              if (item.checked === undefined) change(false);
            }} shut={() => change(false)} />
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

type LevelsProps = { label: string; items: NestedItem[]; defaultPath: string[]; choose: (path: string[], item: NestedItem) => void; shut: () => void };

function Levels({ label, items, defaultPath, choose, shut }: LevelsProps) {
  const [path, setPath] = useState(defaultPath);
  /** Which row of each level the keys are on. Coming back, it is the branch you went into. */
  const [at, setAt] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const [tall, setTall] = useState<number>();
  const typed = useRef({ text: "", t: 0 });
  const id = useId();

  const levels: { id: string; label: string; items: NestedItem[] }[] = [{ id: "", label, items }];
  for (const p of path) {
    const next = levels[levels.length - 1].items.find((i) => i.id === p);
    if (!next?.items) break;
    levels.push({ id: p, label: next.label, items: next.items });
  }
  const deep = levels.length - 1;
  const now = levels[deep];
  const usable = now.items.filter((i) => !i.disabled);

  // as tall as the level you are on, and the keys on one of its rows
  useLayoutEffect(() => {
    const list = box.current?.querySelector<HTMLElement>("[data-now] > [role=menu]");
    if (!list) return;
    const look = () => setTall(list.offsetHeight);
    look();
    const o = new ResizeObserver(look);
    o.observe(list);
    return () => o.disconnect();
  }, [deep, now.id]);
  useLayoutEffect(() => {
    const el = box.current?.querySelector<HTMLElement>(`[data-now] [data-row="${CSS.escape(at ?? "")}"]`) ?? box.current?.querySelector<HTMLElement>("[data-now] [data-row]:not([disabled])");
    el?.focus({ preventScroll: true });
    // when the level changes, not at every step
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deep, now.id]);

  const go = (item: NestedItem) => {
    if (item.disabled) return;
    const next = [...path.slice(0, deep), item.id];
    if (!item.items) return choose(next, item);
    setAt(item.items.find((i) => i.checked || chosen(i))?.id ?? null);
    setPath(next);
  };
  const back = (to: number) => {
    if (to >= deep) return;
    setAt(path[to]);
    setPath(path.slice(0, to));
  };
  const step = (row: string | undefined) => box.current?.querySelector<HTMLElement>(`[data-now] [data-row="${CSS.escape(row ?? "")}"]`)?.focus();

  return (
    <div
      ref={box}
      className="moon-nest-levels"
      // room for the names on the spines, however short the level is
      style={{ height: tall && Math.max(tall, deep ? 126 : 0) }}
      onKeyDown={(e) => {
        const row = (document.activeElement as HTMLElement | null)?.dataset.row;
        const i = usable.findIndex((u) => u.id === row);
        const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
        if (e.key === "ArrowDown") step(usable[(i + 1) % usable.length]?.id);
        else if (e.key === "ArrowUp") step(usable[(i - 1 + usable.length) % usable.length]?.id);
        else if (e.key === "Home") step(usable[0]?.id);
        else if (e.key === "End") step(usable[usable.length - 1]?.id);
        else if (e.key === (rtl ? "ArrowLeft" : "ArrowRight")) {
          if (usable[i]?.items) go(usable[i]);
        } else if (e.key === (rtl ? "ArrowRight" : "ArrowLeft") || e.key === "Backspace") back(deep - 1);
        else if (e.key === "Tab") return shut();
        else if (e.key.length === 1 && e.key !== " " && !e.metaKey && !e.ctrlKey && !e.altKey) {
          const t = typed.current;
          t.text = e.timeStamp - t.t > 700 ? e.key : t.text + e.key;
          t.t = e.timeStamp;
          const from = t.text.length > 1 ? i : i + 1;
          step([...usable.slice(Math.max(0, from)), ...usable.slice(0, Math.max(0, from))].find((u) => u.label.toLowerCase().startsWith(t.text.toLowerCase()))?.id);
        } else return;
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      {levels.map((level, n) => {
        const past = n < deep;
        return (
          <div key={`${n}-${level.id}`} data-now={past ? undefined : ""} data-past={past ? "" : undefined} className="moon-nest-level" style={{ width: past ? SPINE : `calc(100% - ${deep * SPINE}px)` }}>
            {/* the spine: under the rows until the level is closed */}
            <button type="button" tabIndex={-1} aria-hidden={!past || undefined} disabled={!past} aria-label={`Back to ${level.label}`} className="moon-nest-spine" onClick={() => back(n)}>
              <ChevronRight aria-hidden />
              <span aria-hidden>{level.label}</span>
            </button>
            <div role="menu" id={`${id}${n}`} aria-label={level.label} inert={past} className="moon-nest-rows">
              {level.items.map((item) => {
                const inside = item.items && chosen(item);
                return (
                  <button
                    key={item.id}
                    type="button"
                    role={item.checked === undefined ? "menuitem" : "menuitemradio"}
                    aria-checked={item.checked}
                    aria-haspopup={item.items ? "menu" : undefined}
                    data-row={item.id}
                    data-tone={item.tone}
                    disabled={item.disabled}
                    tabIndex={-1}
                    className="moon-nest-row"
                    onPointerMove={(e) => e.pointerType === "mouse" && e.currentTarget !== document.activeElement && e.currentTarget.focus({ preventScroll: true })}
                    onClick={() => go(item)}
                  >
                    {item.icon}
                    <span className="moon-nest-name">{item.label}</span>
                    {(item.aside ?? inside) !== undefined && <span className="moon-nest-aside">{item.aside ?? inside}</span>}
                    {item.items && <ChevronRight aria-hidden className="moon-nest-in" />}
                    {item.checked && <Check aria-hidden className="moon-nest-tick" />}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
      <span role="status" className="sr-only">
        {deep ? `${now.label}, ${deep} in` : ""}
      </span>
    </div>
  );
}

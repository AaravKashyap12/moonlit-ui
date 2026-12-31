"use client";

import { Dialog } from "@base-ui/react/dialog";
import { ArrowRight, Search } from "lucide-react";
import { useCallback, useEffect, useId, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Kbd } from "./kbd";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./command-menu.css";

/*
 * Command menu.
 *
 * The search line keeps focus the whole time; the arrow keys move a fixed
 * 2 px marker beside the active row (it snaps for keys and glides for the
 * pointer). Only the active row carries an arrow. Groups sit under small
 * labels, best matches first. The result count is printed and announced
 * politely, and an empty search says so plainly. In a panel narrower than
 * 560 px each name gets a whole line, never truncated; the active row adds its
 * hint as a second line inside the same 48 px, and the count moves up into
 * the first group's label. Invoking a row presses the Enter keycap in the footer by 1 px and
 * runs the action at once.
 *
 * The dialog has no entrance or exit: it is opened and closed many times a
 * day, so like Raycast it simply appears, and closes the moment a row runs.
 *
 * Built on Base UI Dialog, with combobox and listbox semantics and
 * aria-activedescendant. No cmdk.
 */

export type CommandItem = {
  /** Unique within the menu. */
  id: string;
  label: string;
  /** Rows with the same group sit under one ruled label, in first-seen order. */
  group?: string;
  /** Muted text at the end of the row, such as a plate number. */
  hint?: React.ReactNode;
  /** Extra words the search matches but never shows, the closest first. */
  keywords?: string;
  /** Leading icon. Defaults to an arrow. */
  icon?: React.ReactNode;
  /** Keys printed as keycaps at the end of the row, e.g. ["⌘", "D"]. */
  shortcut?: string[];
  disabled?: boolean;
  /** Runs at once when the row is invoked. */
  onSelect: () => void;
};

export type CommandPanelHandle = {
  /** Highlight a row by its index among the shown rows, as the pointer or the keys would. */
  highlight: (index: number, via?: "pointer" | "keys") => void;
  /** Invoke the highlighted row. */
  invoke: () => void;
};

export type CommandPanelProps = {
  items: CommandItem[];
  /** Accessible name of the search box. */
  label?: string;
  placeholder?: string;
  /** Replaces the plain empty state. */
  empty?: (query: string) => React.ReactNode;
  /** Extra hint at the right of the footer, such as "⌘K anywhere". */
  footer?: React.ReactNode;
  /** Word next to the Enter keycap. */
  enterLabel?: string;
  /** Custom match. The default matches label, group and keywords, case-insensitive. */
  filter?: (item: CommandItem, query: string) => boolean;
  /** Called right after a row was invoked. CommandMenu closes on it. */
  onInvoked?: (item: CommandItem) => void;
  /** `compact` is for small previews. */
  density?: "comfortable" | "compact";
  autoFocus?: boolean;
  className?: string;
  ref?: React.Ref<CommandPanelHandle>;
  inputRef?: React.Ref<HTMLInputElement>;
};

/** How long the Enter keycap stays down after a row runs. */
const PRESS_MS = 140;

/** Every word of the question, anywhere and in any order: "invoice new" finds New invoice. */
const defaultFilter = (item: CommandItem, q: string) => {
  const text = `${item.label} ${item.group ?? ""} ${item.keywords ?? ""}`.toLowerCase();
  return q.split(/\s+/).every((word) => text.includes(word));
};


/**
 * The search line, results and footer, without the dialog. Use it inline or
 * through CommandMenu.
 */
export function CommandPanel({
  items,
  label = "Search commands",
  placeholder = "Search…",
  empty,
  footer,
  enterLabel = "open",
  filter = defaultFilter,
  onInvoked,
  density = "comfortable",
  autoFocus,
  className,
  ref,
  inputRef: inputRefProp,
}: CommandPanelProps) {
  const base = useId();
  const listId = `${base}-list`;
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [pressed, setPressed] = useState(false);
  const via = useRef<"pointer" | "keys">("keys");
  const listRef = useRef<HTMLDivElement>(null);
  const markerRef = useRef<HTMLSpanElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  useImperativeHandle(inputRefProp, () => inputRef.current as HTMLInputElement);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    const matches = items.filter((i) => filter(i, q));
    // Best matches first: a label that starts with the query, then one with a
    // word that does, then any label match. Keywords come after labels, the
    // first one first, then the group.
    // Groups follow, in the order of their best row.
    const rank = (i: CommandItem) => {
      const l = i.label.toLowerCase();
      if (l.includes(q)) return l.startsWith(q) ? 0 : l.includes(` ${q}`) ? 1 : 2;
      const k = ` ${i.keywords?.toLowerCase() ?? ""}`;
      return k.startsWith(` ${q}`) ? 3 : k.includes(` ${q}`) ? 4 : 5;
    };
    const sorted = matches
      .map((item, at) => ({ item, at, r: rank(item) }))
      .sort((a, b) => a.r - b.r || a.at - b.at)
      .map((m) => m.item);
    // keep each group's rows together, so the arrow keys follow what is on screen
    const byGroup = new Map<string, CommandItem[]>();
    for (const item of sorted) {
      const key = item.group ?? "";
      byGroup.set(key, [...(byGroup.get(key) ?? []), item]);
    }
    return [...byGroup.values()].flat();
  }, [items, query, filter]);

  const enabled = useMemo(() => shown.map((item, i) => (item.disabled ? -1 : i)).filter((i) => i >= 0), [shown]);
  const firstEnabled = enabled[0] ?? -1;
  const current = shown[active] && !shown[active].disabled ? active : firstEnabled;
  const activeItem = current >= 0 ? shown[current] : undefined;

  const groups = useMemo(() => {
    const map = new Map<string, { item: CommandItem; index: number }[]>();
    shown.forEach((item, index) => {
      const key = item.group ?? "";
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push({ item, index });
    });
    return [...map.entries()];
  }, [shown]);

  const optionId = (index: number) => `${base}-option-${index}`;

  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const invoke = useCallback(
    (item: CommandItem | undefined) => {
      if (!item || item.disabled) return;
      item.onSelect();
      setPressed(true);
      timers.current.forEach(clearTimeout);
      timers.current = [window.setTimeout(() => setPressed(false), PRESS_MS)];
      // no hold: a dialog closes at once
      onInvoked?.(item);
    },
    [onInvoked],
  );

  useImperativeHandle(
    ref,
    () => ({
      highlight: (index, how = "keys") => {
        via.current = how;
        setActive(index);
      },
      invoke: () => invoke(activeItem),
    }),
    [invoke, activeItem],
  );

  // the marker: snapped for keys, glides for the pointer
  useLayoutEffect(() => {
    const marker = markerRef.current;
    const list = listRef.current;
    if (!marker || !list) return;
    const row = activeItem ? list.querySelector<HTMLElement>(`[id="${optionId(current)}"]`) : null;
    if (!row) {
      marker.style.opacity = "0";
      return;
    }
    const snap = via.current === "keys" || marker.style.opacity !== "1";
    if (snap) marker.style.transition = "none";
    marker.style.translate = `0 ${row.offsetTop + 8}px`;
    marker.style.height = `${row.offsetHeight - 16}px`;
    marker.style.opacity = "1";
    if (snap) {
      void marker.offsetHeight;
      marker.style.transition = "";
    }
    // keep the row in view, scrolling only the list (never the page)
    if (via.current === "keys") {
      const top = row.offsetTop;
      const bottom = top + row.offsetHeight;
      if (top < list.scrollTop) list.scrollTop = top - 8;
      else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight + 8;
    }
  }, [current, shown]);

  const move = (delta: number) => {
    if (!enabled.length) return;
    const pos = enabled.indexOf(current);
    const next = enabled[Math.min(Math.max(pos + delta, 0), enabled.length - 1)];
    via.current = "keys";
    setActive(next);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      move(1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      move(-1);
    } else if (e.key === "PageDown") {
      e.preventDefault();
      move(5);
    } else if (e.key === "PageUp") {
      e.preventDefault();
      move(-5);
    } else if (e.key === "Enter") {
      e.preventDefault();
      invoke(activeItem);
    }
  };

  const count = shown.length;
  const compact = density === "compact";

  return (
    <div data-slot="moon-command-panel" data-density={density} className={cn("@container flex min-h-0 flex-col", className)}>
      <div className={cn("flex shrink-0 items-center gap-3 border-b", compact ? "h-9 px-3" : "h-14 px-4")}>
        <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        <input
          ref={inputRef}
          autoFocus={autoFocus}
          value={query}
          onChange={(e) => {
            via.current = "keys";
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          aria-label={label}
          role="combobox"
          aria-expanded
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={activeItem ? optionId(current) : undefined}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          data-slot="moon-command-input"
          className={cn(
            "min-w-0 flex-1 bg-transparent text-foreground outline-none placeholder:text-(--moon-subtle-foreground)",
            compact ? "text-sm" : "text-base",
          )}
        />
        <span aria-live="polite" aria-atomic data-slot="moon-command-count" className={cn("moon-label shrink-0 text-muted-foreground tabular-nums", !compact && "@max-[559px]:sr-only")}>
          {count === 1 ? "1 result" : `${count} results`}
        </span>
      </div>

      <div
        ref={listRef}
        id={listId}
        role="listbox"
        aria-label={label}
        data-slot="moon-command-list"
        hidden={shown.length === 0}
        className={cn("relative min-h-0 flex-1 overflow-y-auto overscroll-contain", compact ? "py-0.5 pr-1.5 pl-2" : "py-2 pr-2 pl-3")}
      >
        <span ref={markerRef} aria-hidden data-slot="moon-command-marker" className="moon-command-marker" />
        {groups.map(([group, rows], g) => (
          <div key={group || "_"} role="group" aria-labelledby={group ? `${base}-group-${g}` : undefined} className={compact ? "pb-0.5" : "pb-1"}>
            {group && (
              <div data-slot="moon-command-group-label" className={cn("moon-label flex items-baseline justify-between gap-3 px-2 text-muted-foreground", compact ? "pt-1 pb-0.5" : "pt-2.5 pb-1.5")}>
                <span id={`${base}-group-${g}`}>{group}</span>
                {/* narrow panels: the count sits here instead of beside the field (the live one stays there, unseen) */}
                {g === 0 && !compact && (
                  <span aria-hidden className="tabular-nums hidden @max-[559px]:inline">
                    {count === 1 ? "1 result" : `${count} results`}
                  </span>
                )}
              </div>
            )}
            {rows.map(({ item, index }) => {
              const on = index === current;
              return (
                <div
                  key={item.id}
                  id={optionId(index)}
                  role="option"
                  aria-selected={on}
                  aria-disabled={item.disabled || undefined}
                  data-slot="moon-command-item"
                  data-active={on ? "" : undefined}
                  data-disabled={item.disabled ? "" : undefined}
                  onPointerMove={() => {
                    if (item.disabled || on) return;
                    via.current = "pointer";
                    setActive(index);
                  }}
                  onMouseDown={(e) => e.preventDefault()}
                  onPointerDown={(e) => {
                    // the Enter keycap answers the press, not the release
                    if (e.button !== 0 || item.disabled) return;
                    setPressed(true);
                    const release = () => {
                      window.removeEventListener("pointerup", release, true);
                      window.removeEventListener("pointercancel", release, true);
                      timers.current.push(window.setTimeout(() => setPressed(false), PRESS_MS));
                    };
                    window.addEventListener("pointerup", release, true);
                    window.addEventListener("pointercancel", release, true);
                  }}
                  onClick={() => invoke(item)}
                  className={cn(
                    "flex cursor-default items-center gap-3 rounded-md px-2 text-sm text-foreground select-none",
                    "data-active:bg-foreground/[0.045]",
                    "data-disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground",
                    compact ? "h-7" : "h-10 @max-[559px]:h-auto @max-[559px]:min-h-12 @max-[559px]:py-1.5",
                  )}
                >
                  {/* one arrow, on the active row; the others keep its space blank */}
                  {item.icon ?? (on ? <ArrowRight aria-hidden /> : <span aria-hidden className="size-4 shrink-0" />)}
                  <span className={cn("flex min-w-0 flex-1 items-center gap-3", !compact && "@max-[559px]:flex-col @max-[559px]:items-start @max-[559px]:gap-0")}>
                    {/* the name is what you read: it keeps its width and the hint gives way */}
                    <span className={cn("max-w-[65%] min-w-0 shrink-0 truncate", !compact && "@max-[559px]:max-w-full @max-[559px]:text-[15px] @max-[559px]:leading-5 @max-[559px]:whitespace-normal")}>
                      {item.label}
                    </span>
                    {item.hint != null ? (
                      <span
                        className={cn(
                          "ml-auto min-w-0 shrink-[4] truncate pl-2 text-[12.5px] text-muted-foreground tabular-nums",
                          !compact && "@max-[559px]:ml-0 @max-[559px]:max-w-full @max-[559px]:pl-0 @max-[559px]:leading-4",
                          !compact && !on && "@max-[559px]:hidden",
                        )}
                      >
                        {item.hint}
                      </span>
                    ) : (
                      <span className="ml-auto" />
                    )}
                  </span>
                  {item.shortcut && (
                    <span className="flex shrink-0 gap-1 pointer-coarse:hidden">
                      {item.shortcut.map((k, i) => (
                        <Kbd key={i} size="sm">{k}</Kbd>
                      ))}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {shown.length === 0 && (
        <div data-slot="moon-command-empty" className={cn("flex flex-1 flex-col items-center justify-center gap-1 px-6 text-center", compact ? "py-5" : "py-10")}>
          {empty ? (
            empty(query)
          ) : (
            <>
              <p className="text-sm text-foreground">No results for “{query.trim()}”.</p>
              <p className="text-[13px] text-muted-foreground">Check the spelling, or try one shorter word.</p>
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  inputRef.current?.focus();
                }}
                className="moon-target mt-3 rounded-md px-2 py-1 text-[13px] text-foreground underline decoration-(--moon-border-strong) underline-offset-4 outline-none hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-ring"
              >
                Clear search
              </button>
            </>
          )}
        </div>
      )}

      <div
        data-slot="moon-command-footer"
        // keycaps mean nothing to a thumb: a narrow panel under a touch screen drops them
        className={cn("flex shrink-0 items-center gap-4 border-t text-xs text-muted-foreground", compact ? "px-3 py-1" : "px-4 py-2.5 @max-[559px]:pointer-coarse:hidden")}
      >
        <span className="flex items-center gap-1.5">
          <Kbd size="sm">↑</Kbd>
          <Kbd size="sm">↓</Kbd> move
        </span>
        <span className="flex items-center gap-1.5">
          <Kbd size="sm" pressed={pressed}>↵</Kbd> {enterLabel}
        </span>
        {!compact && (
          <span className="flex items-center gap-1.5">
            <Kbd size="sm">Esc</Kbd> close
          </span>
        )}
        {footer && <span className="ml-auto flex items-center gap-1.5">{footer}</span>}
      </div>
    </div>
  );
}

export type CommandMenuProps = Omit<CommandPanelProps, "onInvoked" | "autoFocus" | "density" | "ref" | "inputRef"> & {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Dialog title, read by assistive tech. */
  title?: string;
  /** Close after a row is invoked. Default true. */
  closeOnSelect?: boolean;
};

/**
 * A ⌘K command menu in a modal dialog, with no entrance or exit. The search
 * is focused on open, the marker snaps for keys and glides for the pointer,
 * and a row closes the dialog the moment it runs. Bind your own shortcut and
 * pass `open`.
 */
export function CommandMenu({ open, onOpenChange, title = "Command menu", closeOnSelect = true, className, ...panel }: CommandMenuProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!open) return;
    // belt and braces for browsers that skip initialFocus inside a portal
    const raf = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(raf);
  }, [open]);

  return (
    <Dialog.Root open={open} onOpenChange={(next) => onOpenChange(next)}>
      <Dialog.Portal>
        <Dialog.Backdrop data-slot="moon-command-backdrop" className="fixed inset-0 z-[70] bg-(--moon-scrim)" />
        <Dialog.Popup
          data-slot="moon-command-menu"
          initialFocus={inputRef}
          className={cn(
            "fixed inset-x-0 top-[14vh] z-[71] mx-auto flex max-h-[min(560px,76dvh)] w-[min(600px,calc(100vw-2rem))] flex-col overflow-hidden rounded-xl bg-popover text-popover-foreground shadow-(--moon-elevation-overlay) outline-none",
            className,
          )}
        >
          <Dialog.Title className="sr-only">{title}</Dialog.Title>
          <CommandPanel {...panel} inputRef={inputRef} onInvoked={() => closeOnSelect && onOpenChange(false)} className="min-h-0 flex-1" />
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

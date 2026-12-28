"use client";

import { Input as BaseInput } from "@base-ui/react/input";
import NumberFlow from "@number-flow/react";
import { ChevronDown, Search, X } from "lucide-react";
import { AnimatePresence, motion, useIsPresent, useReducedMotion, type Transition } from "motion/react";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Button } from "./button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./dropdown-menu";
import { InputAddon, InputGroup } from "./input";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./filter-bar.css";

/*
 * Filter bar: search and filter chips on one line; under them the active
 * filters as removable tokens, with the result count and Clear at the end.
 *
 * Each chip opens a small menu of options (our dropdown, so the family
 * matches). Chosen options become tokens; a token comes in at scale .96 with
 * a fade (360 ms) and leaves sooner (220 ms) while its neighbours
 * close the gap on a spring. When a token is removed, focus moves to the token
 * that took its place, or to the search field when it was the last; Clear
 * also returns focus to the search field. The count rolls to its new figure,
 * and is announced politely once the filters settle. The token row keeps its
 * height when empty, so the results below never jump.
 */

export type FilterOption = { value: string; label: string; /** Shown beside the option in its menu. */ count?: number };
export type FilterGroup = { id: string; label: string; options: FilterOption[] };
export type FilterValue = Record<string, string[]>;

export type FilterBarProps = {
  filters: FilterGroup[];
  value?: FilterValue;
  defaultValue?: FilterValue;
  onValueChange?: (value: FilterValue) => void;
  query?: string;
  defaultQuery?: string;
  onQueryChange?: (query: string) => void;
  /** Results that match now. */
  count: number;
  /** All results, printed as "12 of 48". */
  total?: number;
  /** What a result is: [one, many]. Default ["result", "results"]. */
  noun?: [string, string];
  /** Names the search field. Default "Search". */
  searchLabel?: string;
  placeholder?: string;
  /** Names the whole bar (a search landmark). Default "Filters". */
  "aria-label"?: string;
  className?: string;
};

const easeQuiet = [0.2, 0.8, 0.12, 1] as const; // --moon-ease-quiet
const close: Transition = { type: "spring", bounce: 0, visualDuration: 0.42 };
const ROLL = { duration: 520, easing: "cubic-bezier(0.2, 0.8, 0.12, 1)" };
/** Wait this long after the last change before announcing the count. */
const ANNOUNCE_MS = 700;

type Token = { key: string; group: string; groupLabel: string; value: string; label: string };

function useControllable<T>(value: T | undefined, initial: T, onChange?: (v: T) => void) {
  const [own, setOwn] = useState(initial);
  const current = value !== undefined ? value : own;
  const set = (next: T) => {
    if (value === undefined) setOwn(next);
    onChange?.(next);
  };
  return [current, set] as const;
}

/** One removable filter. Out of the tab order and inert while it leaves. */
function FilterToken({ token, reduced, onRemove }: { token: Token; reduced: boolean; onRemove: (t: Token) => void }) {
  const present = useIsPresent();
  return (
    <motion.li
      layout={reduced ? false : "position"}
      initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1, transition: reduced ? { duration: 0.12 } : { duration: 0.36, ease: easeQuiet } }}
      exit={{
        opacity: 0,
        scale: reduced ? 1 : 0.96,
        transition: reduced ? { duration: 0.1 } : { duration: 0.22, ease: easeQuiet },
      }}
      transition={{ layout: close }}
      inert={!present}
      className="flex"
    >
      <button
        type="button"
        data-slot="moon-filter-token"
        data-token-key={token.key}
        aria-label={`Remove filter ${token.groupLabel}: ${token.label}`}
        onClick={() => onRemove(token)}
        onKeyDown={(e) => {
          if (e.key === "Backspace" || e.key === "Delete") {
            e.preventDefault();
            onRemove(token);
          }
        }}
        className="moon-filter-token"
      >
        <span className="text-muted-foreground">{token.groupLabel}</span>
        <span className="text-foreground">{token.label}</span>
        <X aria-hidden className="moon-filter-token-x" strokeWidth={2} />
      </button>
    </motion.li>
  );
}

/**
 * Search and filter chips, with the active filters below as removable tokens
 * beside a rolling result count and Clear. Controlled or uncontrolled for both
 * the filters (`value`) and the search text (`query`). It only reports state:
 * filter your rows with it and pass the matching `count` back in.
 */
export function FilterBar({
  filters,
  value,
  defaultValue,
  onValueChange,
  query,
  defaultQuery,
  onQueryChange,
  count,
  total,
  noun = ["result", "results"],
  searchLabel = "Search",
  placeholder = "Search",
  "aria-label": ariaLabel = "Filters",
  className,
}: FilterBarProps) {
  const reduced = useReducedMotion() ?? false;
  const id = useId();
  const [selected, setSelected] = useControllable<FilterValue>(value, defaultValue ?? {}, onValueChange);
  const [text, setText] = useControllable<string>(query, defaultQuery ?? "", onQueryChange);
  const search = useRef<HTMLInputElement>(null);
  const tokensRef = useRef<HTMLUListElement>(null);
  const pendingFocus = useRef<string | null>(null);

  const tokens: Token[] = filters.flatMap((g) =>
    g.options
      .filter((o) => selected[g.id]?.includes(o.value))
      .map((o) => ({ key: `${g.id}:${o.value}`, group: g.id, groupLabel: g.label, value: o.value, label: o.label })),
  );
  const active = tokens.length > 0 || text.length > 0;

  const setGroup = (group: string, values: string[]) => {
    const next = { ...selected };
    if (values.length) next[group] = values;
    else delete next[group];
    setSelected(next);
  };
  const toggle = (group: FilterGroup, v: string, on: boolean) => {
    const now = new Set(selected[group.id] ?? []);
    if (on) now.add(v);
    else now.delete(v);
    // keep the options' own order, so tokens never reshuffle
    setGroup(
      group.id,
      group.options.map((o) => o.value).filter((x) => now.has(x)),
    );
  };

  const remove = (t: Token) => {
    const i = tokens.findIndex((x) => x.key === t.key);
    pendingFocus.current = tokens[i + 1]?.key ?? "search";
    setGroup(
      t.group,
      (selected[t.group] ?? []).filter((x) => x !== t.value),
    );
  };

  const clearAll = () => {
    setSelected({});
    setText("");
    pendingFocus.current = "search";
  };

  // move focus once the removal has rendered: to the token that took the removed one's place, or to search
  const tokenKeys = tokens.map((t) => t.key).join("|");
  useLayoutEffect(() => {
    const target = pendingFocus.current;
    if (!target) return;
    pendingFocus.current = null;
    if (target === "search") search.current?.focus();
    else tokensRef.current?.querySelector<HTMLElement>(`[data-token-key="${CSS.escape(target)}"]`)?.focus();
  }, [tokenKeys, text]);

  // announce the count once the filters settle, never on first render
  const [said, setSaid] = useState("");
  const first = useRef(true);
  const word = count === 1 ? noun[0] : noun[1];
  const summary = total != null ? `${count} of ${total} ${noun[1]}` : `${count} ${word}`;
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const t = window.setTimeout(() => setSaid(`${summary} shown`), ANNOUNCE_MS);
    return () => window.clearTimeout(t);
  }, [summary, tokenKeys, text]);

  return (
    <div role="search" aria-label={ariaLabel} data-slot="moon-filter-bar" className={cn("grid min-w-0 gap-2", className)}>
      <div data-slot="moon-filter-rail" className="flex flex-wrap items-center gap-x-3 gap-y-2.5 pb-1">
        <InputGroup className="w-full sm:w-56">
          <InputAddon>
            <Search aria-hidden />
          </InputAddon>
          {/* Base UI's input directly: our Input's proof-mark mirror isn't needed for search, and a
              plain control stays cleanly controlled */}
          <BaseInput
            ref={search}
            type="search"
            value={text}
            onValueChange={(v) => setText(v)}
            onKeyDown={(e) => {
              if (e.key === "Escape" && text) {
                e.preventDefault();
                setText("");
              }
            }}
            aria-label={searchLabel}
            placeholder={placeholder}
            autoComplete="off"
            spellCheck={false}
            data-slot="moon-filter-search"
            className="moon-filter-search h-full w-full min-w-0 flex-1 bg-transparent pr-2.5 pl-0 text-inherit outline-none"
          />
        </InputGroup>

        <div role="group" aria-label="Filter by" className="flex flex-wrap items-center gap-1.5">
          {filters.map((g) => {
            const chosen = selected[g.id] ?? [];
            return (
              <DropdownMenu key={g.id}>
                <DropdownMenuTrigger
                  data-slot="moon-filter-chip"
                  data-active={chosen.length ? "" : undefined}
                  aria-label={chosen.length ? `${g.label}, ${chosen.length} chosen` : g.label}
                  className="moon-filter-chip"
                >
                  <span>{g.label}</span>
                  <span aria-hidden data-slot="moon-filter-chip-count" className="moon-filter-chip-count">
                    {chosen.length || ""}
                  </span>
                  <ChevronDown aria-hidden className="moon-filter-chip-caret" strokeWidth={1.75} />
                </DropdownMenuTrigger>
                <DropdownMenuContent className="min-w-52">
                  <DropdownMenuGroup aria-label={g.label}>
                    {g.options.map((o) => (
                      <DropdownMenuCheckboxItem key={o.value} checked={chosen.includes(o.value)} onCheckedChange={(on) => toggle(g, o.value, on)}>
                        <span className="min-w-0 flex-1 truncate">{o.label}</span>
                        {o.count != null && <span className="text-[13px]/[18px] text-muted-foreground tabular-nums">{o.count}</span>}
                      </DropdownMenuCheckboxItem>
                    ))}
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem disabled={!chosen.length} onClick={() => setGroup(g.id, [])}>
                    Clear {g.label.toLowerCase()}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            );
          })}
        </div>
      </div>

      {/* what is applied, and what it leaves: one line, so another filter never pushes the results down */}
      <div data-slot="moon-filter-foot" className="flex flex-wrap items-start gap-x-4 gap-y-2 sm:flex-nowrap">
        <div data-slot="moon-filter-tokens" className="relative flex min-h-7 min-w-0 flex-1 items-center max-sm:basis-full">
          <span
            aria-hidden
            data-hidden={tokens.length ? "" : undefined}
            className="moon-filter-tokens-empty pointer-events-none absolute left-0 text-[13px]/[18px] text-(--moon-subtle-foreground)"
          >
            No filters applied
          </span>
          <ul ref={tokensRef} id={`${id}-tokens`} aria-label="Active filters" className="flex flex-wrap gap-1.5">
            <AnimatePresence initial={false} mode="popLayout">
              {tokens.map((t) => (
                <FilterToken key={t.key} token={t} reduced={reduced} onRemove={remove} />
              ))}
            </AnimatePresence>
          </ul>
        </div>

        <div className="flex h-7 items-center gap-2 max-sm:w-full max-sm:justify-between">
          <span data-slot="moon-filter-count" aria-hidden className="flex items-baseline gap-1 text-[13px]/[18px] whitespace-nowrap text-muted-foreground tabular-nums">
            <NumberFlow value={count} animated={!reduced} transformTiming={ROLL} spinTiming={ROLL} className="font-medium text-foreground" />
            <span>{total != null ? `of ${total} ${noun[1]}` : word}</span>
          </span>
          <span className="sr-only">{summary}</span>
          <Button variant="ghost" size="sm" register={false} onClick={clearAll} disabled={!active} focusableWhenDisabled className="-mr-3">
            Clear
          </Button>
        </div>
      </div>

      <span aria-live="polite" className="sr-only">
        {said}
      </span>
    </div>
  );
}

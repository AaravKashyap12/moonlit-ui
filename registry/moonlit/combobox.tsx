"use client";

import { Combobox as BaseCombobox } from "@base-ui/react/combobox";
import { ChevronsUpDown, X } from "lucide-react";
import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Kbd } from "./kbd";
import { Pencil } from "./pencil";
import "./moonlit.css";
import "./combobox.css";

/*
 * Combobox, set as a form line with an anchored index card.
 *
 * Adapted from Arc UI Combobox (MIT, uiarc.dev; licence at the foot of this file): the filter-as-you-type
 * field, a clear button and a labelled empty state. Rebuilt on Base UI's
 * Combobox for roles, IME, type-ahead and keyboard, and restyled to Proof.
 *
 * It finishes your word. The rest of the best match is pencilled in ahead of
 * the caret; Enter chooses it and the pencil is gone over in ink. The right
 * arrow takes the words without choosing. If nothing matches, onCreate offers
 * to add what was typed.
 *
 * The field is the same paper line as Input. The list opens as a card
 * anchored under it. One hairline rule stands in the card's margin beside
 * the active match: it glides (360 ms) when the pointer moves between rows
 * and moves at once for the arrow keys and while typing, because those
 * happen far too often to animate. The part of each label that matches
 * what you typed is printed in full ink; the rest stays muted. The card
 * grows from the field over --moon-tempo-open and leaves over --moon-tempo-close.
 */

type Ctx = {
  /** What was typed since the list opened, trimmed. */
  text: string;
  /** The line being finished: what is typed, and the rest of the word in pencil. `inked` once it is chosen. */
  line: { typed: string; rest: string; inked: boolean } | null;
  /** Adds what was typed, when nothing in the list is it. */
  create?: () => void;
};
const ComboboxContext = createContext<Ctx>({ text: "", line: null });

/** Letters only: no capitals, no accents, so “cafe” finds “Café”. */
const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase();
/** How well a label answers what was typed: it begins with it, a word in it does, or it is in there somewhere. */
function rank(label: string, query: string) {
  const at = plain(label).indexOf(query);
  if (at <= 0) return at === 0 ? 0 : -1;
  return new RegExp(`[\\s&(/-]${query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`).test(plain(label)) ? 1 : 2;
}

export type ComboboxProps<Value> = React.ComponentProps<typeof BaseCombobox.Root<Value>> & {
  /**
   * Lets a reader add what they typed when nothing matches: Enter, or a press on the row that offers it.
   * Add it to your items and return it, and it is chosen.
   */
  onCreate?: (text: string) => Value | void;
};

/**
 * A text field that filters a list as you type. Pass `items` (strings, or
 * `{ value, label }` objects) and render each with ComboboxItem inside
 * ComboboxContent. Labels that begin with what was typed come first.
 */
export function Combobox<Value>({ onInputValueChange, onOpenChange, onValueChange, onItemHighlighted, onCreate, autoHighlight = true, items, filter, filteredItems, open: openProp, defaultOpen, value: valueProp, defaultValue, children, ...props }: ComboboxProps<Value>) {
  // What was typed since the list opened; the selected label alone shows the whole list, so nothing is marked.
  const [typed, setTyped] = useState(() => String(props.defaultInputValue ?? ""));
  // null: the reader has stepped off the list with the arrow keys, so Enter would choose nothing
  const [next, setNext] = useState<Value | undefined | null>();
  const [inked, setInked] = useState<{ typed: string; rest: string } | null>(null);
  const [ownOpen, setOwnOpen] = useState(defaultOpen ?? false);
  const [ownValue, setOwnValue] = useState<Value | null>(defaultValue ?? null);
  const open = openProp ?? ownOpen;
  const value = valueProp !== undefined ? valueProp : ownValue;
  const dry = useRef(0);
  useEffect(() => () => clearTimeout(dry.current), []);

  const text = typed.trim();
  const query = plain(text);
  const labelOf = (v: Value | undefined | null) => (v === undefined || v === null ? "" : (props.itemToStringLabel?.(v) ?? (typeof v === "string" ? v : String((v as { label?: unknown }).label ?? ""))));

  // a plain list is put in order: what begins with the letters typed, then words that do, then the rest
  const flat = Array.isArray(items) && !(items[0] && typeof items[0] === "object" && "items" in items[0]) && filter === undefined && !filteredItems;
  const found = useMemo(() => {
    if (!flat) return filteredItems;
    if (!query) return items as Value[];
    return (items as Value[])
      .map((v) => ({ v, r: rank(labelOf(v), query) }))
      .filter((x) => x.r >= 0)
      .sort((x, y) => x.r - y.r)
      .map((x) => x.v);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flat, items, filteredItems, query]);

  const ahead = next === undefined && autoHighlight && query && Array.isArray(found) ? (found as Value[])[0] : next;
  const label = labelOf(ahead);
  const rest = open && typed && label.length > typed.length && plain(label.slice(0, typed.length)) === plain(typed) ? label.slice(typed.length) : "";
  const line = inked ? { ...inked, inked: true } : rest ? { typed, rest, inked: false } : null;

  /** The pencilled letters are gone over in ink. */
  const ink = (whole: string, from: number) => {
    if (from <= 0 || from >= whole.length || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    clearTimeout(dry.current);
    setInked({ typed: whole.slice(0, from), rest: whole.slice(from) });
    dry.current = window.setTimeout(() => setInked(null), 560);
  };
  const settle = (v: Value | null) => {
    if (valueProp === undefined) setOwnValue(v);
  };
  const create =
    onCreate && open && text && Array.isArray(found) && !found.length
      ? () => {
          const made = onCreate(text);
          setTyped("");
          setOwnOpen(false);
          if (made !== undefined) settle(made as Value);
          ink(text, 1);
        }
      : undefined;

  return (
    <ComboboxContext.Provider value={{ text, line, create }}>
      <BaseCombobox.Root<Value>
        autoHighlight={autoHighlight}
        {...props}
        items={items}
        filter={filter}
        filteredItems={found}
        open={open}
        value={value}
        onItemHighlighted={(v, details) => {
          setNext(v ?? (details.reason === "keyboard" ? null : undefined));
          onItemHighlighted?.(v, details);
        }}
        onValueChange={(v, details) => {
          if (rest && labelOf(v) === label) ink(label, typed.length);
          settle(v);
          onValueChange?.(v, details);
        }}
        onInputValueChange={(v, details) => {
          if (details.reason === "input-change") {
            clearTimeout(dry.current);
            setInked(null);
          }
          setTyped(details.reason === "input-change" ? v : "");
          onInputValueChange?.(v, details);
        }}
        onOpenChange={(o, details) => {
          if (!o) setTyped("");
          onOpenChange?.(o, details);
          if (!details.isCanceled) setOwnOpen(o);
        }}
      >
        {children}
      </BaseCombobox.Root>
    </ComboboxContext.Provider>
  );
}

export type ComboboxInputProps = Omit<React.ComponentProps<typeof BaseCombobox.Input>, "className"> & {
  /** Classes for the visible line (width, height). */
  className?: string;
  /** Classes for the inner `<input>`. */
  inputClassName?: string;
  /** Show the clear button while there is text or a value. Default true. */
  clearable?: boolean;
  /** Accessible name for the clear button. */
  clearLabel?: string;
};

/** The field: a paper line with a clear button and a chevron that opens the full list. */
export function ComboboxInput({ className, inputClassName, clearable = true, clearLabel = "Clear", disabled, onKeyDown, ...props }: ComboboxInputProps) {
  const { line, create } = useContext(ComboboxContext);
  return (
    <BaseCombobox.InputGroup data-slot="moon-combobox-field" className={cn("moon-combo-field h-9 w-full pointer-coarse:h-11", className)}>
      <span className="relative flex h-full min-w-0 flex-1">
        <BaseCombobox.Input
          data-slot="moon-combobox-input"
          disabled={disabled}
          data-inking={line?.inked || undefined}
          className={cn("h-full w-full min-w-0 bg-transparent pr-1 pl-3 text-inherit outline-none disabled:cursor-not-allowed", inputClassName)}
          onKeyDown={(e) => {
            const input = e.currentTarget as HTMLInputElement;
            if (e.key === "Enter" && create) {
              e.preventDefault();
              create();
            } else if ((e.key === "ArrowRight" || e.key === "End") && line && !line.inked && input.selectionStart === input.value.length) {
              e.preventDefault();
              Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, line.typed + line.rest);
              input.dispatchEvent(new Event("input", { bubbles: true }));
            }
            onKeyDown?.(e);
          }}
          {...props}
        />
        {line && (
          <span aria-hidden data-slot="moon-combobox-line" className="moon-combo-line pr-1 pl-3">
            <span className={cn(!line.inked && "invisible")}>{line.typed}</span>
            <Pencil on={!line.inked}>{line.rest}</Pencil>
          </span>
        )}
      </span>
      {clearable && (
        <BaseCombobox.Clear data-slot="moon-combobox-clear" aria-label={clearLabel} className="moon-combo-icon-button moon-target">
          <X className="size-3.5" strokeWidth={2} />
        </BaseCombobox.Clear>
      )}
      <BaseCombobox.Trigger data-slot="moon-combobox-trigger" aria-label="Show all options" className="moon-combo-icon-button moon-target mr-1">
        <ChevronsUpDown className="size-3.5" />
      </BaseCombobox.Trigger>
      <span aria-hidden data-slot="moon-combobox-rule" />
    </BaseCombobox.InputGroup>
  );
}

/**
 * The one marker for the whole card. It follows `data-highlighted`, glides
 * for the pointer, moves at once for keys and typing, and is placed without
 * travel when it first appears.
 */
function useMarker(root: HTMLDivElement | null, marker: React.RefObject<HTMLSpanElement | null>) {
  useLayoutEffect(() => {
    const mark = marker.current;
    if (!root || !mark) return;
    let mode: "pointer" | "key" = "key";
    let shown = false;
    let hide = 0;
    const place = () => {
      const row = root.querySelector<HTMLElement>("[data-slot=moon-combobox-item][data-highlighted]");
      if (!row) {
        // moving between rows clears one highlight before setting the next: only hide if it stays clear
        cancelAnimationFrame(hide);
        hide = requestAnimationFrame(() => {
          if (root.querySelector("[data-slot=moon-combobox-item][data-highlighted]")) return;
          shown = false;
          mark.removeAttribute("data-shown");
        });
        return;
      }
      cancelAnimationFrame(hide);
      // a marker still fading from the last row glides on from there
      const inked = shown || Number(getComputedStyle(mark).opacity) > 0.02;
      if (!inked || mode === "key") mark.removeAttribute("data-glide");
      else mark.setAttribute("data-glide", "");
      // the rule is inset 9 px top and bottom, so neighbouring rows' rules never touch
      const inset = Math.min(9, Math.max(0, (row.offsetHeight - 12) / 2));
      mark.style.transform = `translateY(${row.offsetTop + inset}px) scaleY(${row.offsetHeight - inset * 2})`;
      if (!shown) {
        void mark.offsetWidth; // commit the position before it fades in
        shown = true;
      }
      mark.setAttribute("data-shown", "");
    };
    const onKey = () => (mode = "key");
    const onPointer = () => (mode = "pointer");
    // highlight changes, and rows coming and going as the list filters
    const mo = new MutationObserver(place);
    mo.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-highlighted"] });
    const doc = root.ownerDocument;
    doc.addEventListener("keydown", onKey, true);
    root.addEventListener("pointermove", onPointer);
    place();
    return () => {
      cancelAnimationFrame(hide);
      mo.disconnect();
      doc.removeEventListener("keydown", onKey, true);
      root.removeEventListener("pointermove", onPointer);
    };
  }, [root, marker]);
}

export type ComboboxContentProps = Omit<React.ComponentProps<typeof BaseCombobox.Popup>, "className" | "children"> & {
  className?: string;
  /** The rows, or a function `(item) => <ComboboxItem …/>` when the root has `items`. */
  children: React.ComponentProps<typeof BaseCombobox.List>["children"];
  /** Shown when nothing matches. A function receives what was typed. */
  empty?: React.ReactNode | ((query: string) => React.ReactNode);
  sideOffset?: number;
  /** Where the card is put, if not at the end of the page. */
  container?: React.ComponentProps<typeof BaseCombobox.Portal>["container"];
};

/** The anchored card: the list, its one marker, and the empty state. */
export function ComboboxContent({ className, children, empty = (q) => (q ? `Nothing matches “${q}”.` : "No options."), sideOffset = 6, container, ...props }: ComboboxContentProps) {
  const { create } = useContext(ComboboxContext);
  // the card mounts only while open, so the marker attaches when the sheet does
  const [sheet, setSheet] = useState<HTMLDivElement | null>(null);
  const marker = useRef<HTMLSpanElement>(null);
  const query = useContext(ComboboxContext).text;
  useMarker(sheet, marker);
  return (
    <BaseCombobox.Portal container={container}>
      <BaseCombobox.Positioner sideOffset={sideOffset} className="z-50 outline-none">
        <BaseCombobox.Popup data-slot="moon-combobox-content" className={cn("moon-combo-card", className)} {...props}>
          <div ref={setSheet} data-slot="moon-combobox-sheet" className="moon-combo-sheet">
            <span ref={marker} aria-hidden data-slot="moon-combobox-marker" className="moon-combo-marker" />
            <BaseCombobox.Empty data-slot="moon-combobox-empty" className="moon-combo-empty">
              {create ? <span data-said className="sr-only">{`Nothing matches “${query}”. Press Enter to add it.`}</span> : typeof empty === "function" ? empty(query) : empty}
            </BaseCombobox.Empty>
            {create && (
              // the keyboard has Enter; this is the same thing for a hand
              <button type="button" tabIndex={-1} data-slot="moon-combobox-create" className="moon-combo-create" onPointerDown={(e) => e.preventDefault()} onClick={create}>
                <span className="min-w-0 truncate">
                  Add <Pencil on>{query}</Pencil>
                </span>
                <Kbd size="sm" aria-hidden>
                  ↵
                </Kbd>
              </button>
            )}
            <BaseCombobox.List data-slot="moon-combobox-list" className="moon-combo-list">
              {children}
            </BaseCombobox.List>
          </div>
        </BaseCombobox.Popup>
      </BaseCombobox.Positioner>
    </BaseCombobox.Portal>
  );
}

/** The chosen row's ledger tick, the same pen tick as Select. */
const TICK = "M3.50 9.90 L7.35 14.07 L15.18 4.15 A0.38 0.38 0 0 0 14.62 3.65 L7.25 10.93 L4.70 8.70 A0.85 0.85 0 0 0 3.50 9.90Z";

/** Prints the part of `label` that matches `query` in full ink. Colour only, so nothing reflows as you type. */
function Marked({ label, query }: { label: string; query: string }) {
  const at = query ? label.toLocaleLowerCase().indexOf(query.toLocaleLowerCase()) : -1;
  if (at < 0) return <>{label}</>;
  return (
    <>
      <span className="text-muted-foreground">{label.slice(0, at)}</span>
      <span data-slot="moon-combobox-match" className="text-foreground">
        {label.slice(at, at + query.length)}
      </span>
      <span className="text-muted-foreground">{label.slice(at + query.length)}</span>
    </>
  );
}

export type ComboboxItemProps = Omit<React.ComponentProps<typeof BaseCombobox.Item>, "className"> & {
  className?: string;
  /** A quieter second line. */
  description?: string;
};

/** One row. String children have their match printed in full ink. */
export function ComboboxItem({ className, children, description, ...props }: ComboboxItemProps) {
  const query = useContext(ComboboxContext).text;
  return (
    <BaseCombobox.Item data-slot="moon-combobox-item" className={cn("moon-combo-row", className)} {...props}>
      <BaseCombobox.ItemIndicator data-slot="moon-combobox-tick" className="moon-combo-tick">
        <svg viewBox="0 0 18 18" aria-hidden className="size-[13px] fill-current">
          <path d={TICK} />
        </svg>
      </BaseCombobox.ItemIndicator>
      <span className="col-start-2 flex min-w-0 flex-col py-2">
        <span className="truncate">{typeof children === "string" ? <Marked label={children} query={query} /> : children}</span>
        {description && <span className="truncate text-xs text-muted-foreground">{description}</span>}
      </span>
    </BaseCombobox.Item>
  );
}

/*
 * Parts of this file are adapted from Arc UI (https://uiarc.dev), under this licence:
 *
 * MIT License
 *
 * Copyright (c) 2026 Elia Kuratli
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */

"use client";

import { Select as BaseSelect } from "@base-ui/react/select";
import { ChevronDown, ChevronUp, ChevronsUpDown } from "lucide-react";
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./select.css";

/*
 * Select as an index card.
 *
 * The list opens as a ruled card: hairlines between rows and
 * a pen tick in the margin beside the chosen row. Where there is
 * room (pointer input), the chosen row sits exactly over the trigger. On
 * choosing with the pointer, the row's text is filed into the trigger: it is
 * carried from the row to the trigger in 400 ms while the card lets go in 220.
 * Chosen from the keyboard, it is simply there. The value itself commits at
 * once. The card grows from the trigger over --moon-tempo-open; one highlight
 * glides between rows for the pointer (360 ms) and moves at once for the keys.
 *
 * Pencil while you decide: onPreview is told which option is being looked at,
 * so the page can show what it would mean before it is chosen. Put what it
 * changes in <Pencil on={…}>, and it is inked when the choice is made.
 */

type Flight = { key: number; text: string; font: string; from: DOMRect; source: Element };

/** The value being carried to the trigger, for WAAPI: --moon-tempo-swap on --moon-ease-quiet, so it is clear of the fields it
 *  crosses before the card has faded, and spends the rest landing. */
const FILE = { duration: 400, easing: "cubic-bezier(0.2, 0.8, 0.12, 1)" };

type Ctx = {
  popup: React.RefObject<HTMLDivElement | null>;
  value: React.RefObject<HTMLSpanElement | null>;
  filing: boolean;
  /** A row is being looked at, or no longer is. */
  look: (value: unknown) => void;
  leave: (value: unknown) => void;
};

const SelectContext = createContext<Ctx | null>(null);

/** The chosen row's ledger tick: a pen tick with a tapering long stroke. */
const TICK = "M3.50 9.90 L7.35 14.07 L15.18 4.15 A0.38 0.38 0 0 0 14.62 3.65 L7.25 10.93 L4.70 8.70 A0.85 0.85 0 0 0 3.50 9.90Z";

/** The row text in flight, drawn above everything and hidden from assistive tech. */
function FiledText({ flight, target, onDone }: { flight: Flight; target: React.RefObject<HTMLSpanElement | null>; onDone: () => void }) {
  const ghost = useRef<HTMLSpanElement>(null);
  const [to, setTo] = useState<{ left: number; top: number; room: number } | null>(null);

  useLayoutEffect(() => {
    const el = target.current;
    const rect = el?.getBoundingClientRect();
    if (!el || !rect) return onDone();
    // the room the value has in the trigger: up to the icon, or the trigger's own padding
    const trigger = el.parentElement?.getBoundingClientRect();
    const icon = el.nextElementSibling?.getBoundingClientRect();
    const end = icon ? icon.left - 8 : (trigger?.right ?? rect.right) - 10;
    setTo({ left: rect.left, top: rect.top, room: Math.max(rect.width, end - rect.left) });
  }, [target, onDone]);

  useLayoutEffect(() => {
    const el = ghost.current;
    if (!el || !to) return;
    const dx = flight.from.left - to.left;
    const dy = flight.from.top - to.top;
    flight.source.setAttribute("data-filing", "");
    const a = el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "translate(0, 0)" }], FILE);
    a.onfinish = onDone;
    a.oncancel = onDone;
    return () => {
      a.cancel();
      flight.source.removeAttribute("data-filing");
    };
  }, [to, flight, onDone]);

  if (!to) return null;
  return createPortal(
    <span
      ref={ghost}
      aria-hidden
      data-slot="moon-select-filed-text"
      className="pointer-events-none fixed z-[70] overflow-hidden text-sm text-ellipsis whitespace-pre text-foreground"
      style={{ left: to.left, top: to.top, maxWidth: Math.ceil(to.room), font: flight.font }}
    >
      {flight.text}
    </span>,
    document.body,
  );
}

export type SelectProps = React.ComponentProps<typeof BaseSelect.Root> & {
  /** Told the option being looked at while the list is open, and undefined when that is over or it is the one already chosen. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onPreview?: (value: any) => void;
};

/**
 * Picks one option from a list. Pass `items` (value → label) so the trigger
 * shows the label, not the raw value.
 */
export function Select({ onValueChange, onOpenChange, onPreview, children, ...props }: SelectProps) {
  const popup = useRef<HTMLDivElement>(null);
  const value = useRef<HTMLSpanElement>(null);
  const [flight, setFlight] = useState<Flight | null>(null);
  const done = useRef(() => setFlight(null)).current;
  // Enter and Space reach Base UI as a click, so the last input decides: a keyboard choice skips the flight.
  const keyed = useRef(false);
  useEffect(() => {
    const onKey = () => {
      keyed.current = true;
      // the chosen row is marked a frame before it has the keyboard; a key that comes in between would start from the top
      const list = popup.current, on = document.activeElement;
      if (!list?.hasAttribute("data-open") || !on || (on !== list && on !== value.current?.parentElement)) return;
      list.querySelector<HTMLElement>("[data-slot=moon-select-item][data-highlighted]")?.focus({ preventScroll: true });
    };
    const onPointer = () => (keyed.current = false);
    document.addEventListener("keydown", onKey, true);
    document.addEventListener("pointerdown", onPointer, true);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      document.removeEventListener("pointerdown", onPointer, true);
    };
  }, []);

  const chosen = useRef<unknown>(props.defaultValue);
  useLayoutEffect(() => {
    if (props.value !== undefined) chosen.current = props.value;
  });
  const told = useRef<unknown>(undefined);
  const tell = useRef(onPreview);
  useLayoutEffect(() => {
    tell.current = onPreview;
  });
  const leaving = useRef(0);
  /** The row that spoke last. */
  const over = useRef<unknown>(undefined);
  const look = useRef((v: unknown) => {
    cancelAnimationFrame(leaving.current);
    over.current = v;
    const next = Object.is(v, chosen.current) ? undefined : v;
    if (Object.is(next, told.current)) return;
    told.current = next;
    tell.current?.(next);
  }).current;
  // the next row may speak up just before this one leaves, or just after: it is only over if none has
  const leave = useRef((v: unknown) => {
    if (Object.is(over.current, v)) leaving.current = requestAnimationFrame(() => look(undefined));
  }).current;

  return (
    <SelectContext.Provider value={{ popup, value, filing: flight !== null, look, leave }}>
      <BaseSelect.Root
        {...props}
        onValueChange={(next, details) => {
          // find the row being chosen before the card closes
          const target = details.event?.target;
          const row =
            (target instanceof Element ? target.closest("[data-slot=moon-select-item]") : null) ??
            popup.current?.querySelector("[data-slot=moon-select-item][data-highlighted]");
          const text = row?.querySelector("[data-slot=moon-select-item-text]");
          const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          if (text && popup.current?.contains(text) && !reduced && !keyed.current) {
            setFlight({ key: Date.now(), text: text.textContent ?? "", font: getComputedStyle(text).font, from: text.getBoundingClientRect(), source: text });
          }
          chosen.current = next;
          look(undefined);
          onValueChange?.(next, details);
        }}
        onOpenChange={(open, details) => {
          if (!open) look(undefined);
          onOpenChange?.(open, details);
        }}
      >
        {children}
      </BaseSelect.Root>
      {flight && <FiledText key={flight.key} flight={flight} target={value} onDone={done} />}
    </SelectContext.Provider>
  );
}

export const SelectGroup = BaseSelect.Group;

/** The trigger: a line on a form, like Input. Shows the chosen label, or `placeholder`. */
export function SelectTrigger({
  className,
  placeholder,
  ...props
}: Omit<React.ComponentProps<typeof BaseSelect.Trigger>, "className"> & { className?: string; placeholder?: string }) {
  const ctx = useContext(SelectContext);
  return (
    <BaseSelect.Trigger data-slot="moon-select-trigger" className={cn("moon-index-trigger moon-target h-9 w-full min-w-40 pointer-coarse:h-11", className)} {...props}>
      <BaseSelect.Value
        ref={ctx?.value}
        placeholder={placeholder}
        data-slot="moon-select-value"
        className={cn("min-w-0 truncate text-left", ctx?.filing && "opacity-0")}
      />
      <BaseSelect.Icon className="flex shrink-0 text-muted-foreground">
        <ChevronsUpDown className="size-3.5" />
      </BaseSelect.Icon>
      <span aria-hidden data-slot="moon-select-rule" />
    </BaseSelect.Trigger>
  );
}

/**
 * One highlight for the whole card. It follows `data-highlighted`: it glides
 * briefly on the pointer, moves at once for the arrow keys, and is placed
 * without travel when it first appears.
 */
function useMarker(list: React.RefObject<HTMLDivElement | null>, marker: React.RefObject<HTMLSpanElement | null>) {
  useLayoutEffect(() => {
    const root = list.current;
    const mark = marker.current;
    if (!root || !mark) return;
    let mode: "pointer" | "key" = "pointer";
    let shown = false;
    let hide = 0;
    const place = () => {
      const row = root.querySelector<HTMLElement>("[data-slot=moon-select-item][data-highlighted]");
      if (!row) {
        // moving between rows clears one highlight before setting the next: only hide if it stays clear
        cancelAnimationFrame(hide);
        hide = requestAnimationFrame(() => {
          if (root.querySelector("[data-slot=moon-select-item][data-highlighted]")) return;
          shown = false;
          mark.removeAttribute("data-shown");
        });
        return;
      }
      cancelAnimationFrame(hide);
      // a highlight still fading from the last row glides on from there
      const inked = shown || Number(getComputedStyle(mark).opacity) > 0.02;
      if (!inked || mode === "key") mark.removeAttribute("data-glide");
      else mark.setAttribute("data-glide", mode);
      mark.style.transform = `translateY(${row.offsetTop}px) scaleY(${row.offsetHeight})`;
      if (!shown) {
        void mark.offsetWidth; // commit the position before it fades in
        shown = true;
      }
      mark.setAttribute("data-shown", "");
    };
    const onKey = () => (mode = "key");
    const onPointer = () => (mode = "pointer");
    const mo = new MutationObserver(place);
    mo.observe(root, { subtree: true, attributes: true, attributeFilter: ["data-highlighted"] });
    root.addEventListener("keydown", onKey, true);
    root.ownerDocument.addEventListener("keydown", onKey, true);
    root.addEventListener("pointermove", onPointer);
    // a typeface that arrives late, or a line that wraps, changes the rows' heights
    const ro = new ResizeObserver(() => shown && place());
    ro.observe(root);
    place();
    return () => {
      cancelAnimationFrame(hide);
      mo.disconnect();
      ro.disconnect();
      root.removeEventListener("keydown", onKey, true);
      root.ownerDocument.removeEventListener("keydown", onKey, true);
      root.removeEventListener("pointermove", onPointer);
    };
  }, [list, marker]);
}

/** The card's scrolling list, with its one gliding highlight. */
function SelectList({ children }: { children: React.ReactNode }) {
  const list = useRef<HTMLDivElement>(null);
  const marker = useRef<HTMLSpanElement>(null);
  useMarker(list, marker);
  return (
    <BaseSelect.List ref={list} className="moon-index-list">
      <span ref={marker} aria-hidden data-slot="moon-select-marker" className="moon-index-marker" />
      {children}
    </BaseSelect.List>
  );
}

/** The ruled card. Lines the chosen row up over the trigger where there is room. */
export function SelectContent({
  className,
  container,
  children,
  ...props
}: Omit<React.ComponentProps<typeof BaseSelect.Popup>, "className"> & {
  className?: string;
  /** Where the card is put, if not at the end of the page. */
  container?: React.ComponentProps<typeof BaseSelect.Portal>["container"];
}) {
  const ctx = useContext(SelectContext);
  return (
    <BaseSelect.Portal container={container}>
      <BaseSelect.Positioner sideOffset={6} className="z-50 outline-none select-none">
        <BaseSelect.Popup ref={ctx?.popup} data-slot="moon-select-content" className={cn("moon-index-card", className)} {...props}>
          <BaseSelect.ScrollUpArrow className="moon-index-scroll top-0">
            <ChevronUp className="size-3.5" />
          </BaseSelect.ScrollUpArrow>
          <SelectList>{children}</SelectList>
          <BaseSelect.ScrollDownArrow className="moon-index-scroll bottom-0">
            <ChevronDown className="size-3.5" />
          </BaseSelect.ScrollDownArrow>
        </BaseSelect.Popup>
      </BaseSelect.Positioner>
    </BaseSelect.Portal>
  );
}

/** Tells the root while its row is the one being looked at. */
function Looked({ on, value }: { on: boolean; value: unknown }) {
  const ctx = useContext(SelectContext);
  const look = ctx?.look;
  const leave = ctx?.leave;
  useEffect(() => {
    if (!on || !look) return;
    look(value);
    return () => leave?.(value);
  }, [on, value, look, leave]);
  return null;
}

/** One ruled row. `description` adds a second, quieter line. */
export function SelectItem({
  className,
  children,
  description,
  ...props
}: Omit<React.ComponentProps<typeof BaseSelect.Item>, "className"> & { className?: string; description?: string }) {
  return (
    <BaseSelect.Item
      data-slot="moon-select-item"
      className={cn("moon-index-row", className)}
      {...props}
      render={(row, state) => (
        <div {...row}>
          <Looked on={state.highlighted} value={props.value} />
          {row.children}
        </div>
      )}
    >
      <BaseSelect.ItemIndicator data-slot="moon-select-tick" className="moon-index-tick">
        <svg viewBox="0 0 18 18" aria-hidden className="size-[13px] fill-current">
          <path d={TICK} />
        </svg>
      </BaseSelect.ItemIndicator>
      <span className="col-start-2 flex min-w-0 flex-col py-2">
        <BaseSelect.ItemText data-slot="moon-select-item-text" className="truncate">
          {children}
        </BaseSelect.ItemText>
        {description && <span className="text-xs text-muted-foreground">{description}</span>}
      </span>
    </BaseSelect.Item>
  );
}

/** A heading on the card, above a group of rows. */
export function SelectLabel({ className, ...props }: Omit<React.ComponentProps<typeof BaseSelect.GroupLabel>, "className"> & { className?: string }) {
  return <BaseSelect.GroupLabel data-slot="moon-select-label" className={cn("moon-index-label moon-label", className)} {...props} />;
}

/** A hairline between sections of the card. */
export function SelectSeparator({ className, ...props }: Omit<React.ComponentProps<typeof BaseSelect.Separator>, "className"> & { className?: string }) {
  return <BaseSelect.Separator data-slot="moon-select-separator" className={cn("moon-index-separator", className)} {...props} />;
}

"use client";

import { ContextMenu as BaseContextMenu } from "@base-ui/react/context-menu";
import { Check, ChevronRight, Ellipsis } from "lucide-react";
import { createContext, useContext, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { KbdShortcut } from "./kbd";
import { MenuFaces, MenuVoice, useMenuAnswer, wordsIn, type MenuAnswerProps } from "./menu-row";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./context-menu.css";

/*
 * Context menu, from the same press as the dropdown menu.
 *
 * Adapted from Arc UI Context Menu (MIT, uiarc.dev; licence at the foot of this file): a menu that grows from
 * the pointer, keeps its own highlight and hands focus back on close. Built
 * on Base UI's ContextMenu for roles, long press, type-ahead and focus.
 *
 * It wears the dropdown menu's look so the two read as a family: a compact
 * paper card, a 2 px ink guide in the margin beside the highlighted row
 * (360 ms glide for the pointer, at once for keys), and shortcuts printed
 * as Kbd keycaps. A chosen item presses its keycap; the action runs at once
 * and the menu lets go 150 ms later.
 *
 * The card grows from the pointer exactly as the dropdown grows from its
 * trigger: scale .97 about Base UI's --transform-origin, which is the point
 * you clicked, over --moon-tempo-open; it leaves over --moon-tempo-close. A visible
 * overflow button (ContextMenuOverflowTrigger) opens the same menu under
 * itself for touch and keyboard users.
 *
 * It remembers. With `remember`, the menu opens so that the last thing you
 * chose is already under the pointer: do it again on the next one with a
 * right-click and a click, or a right-click and Enter. A destructive row is
 * never put there.
 */

/** The last choice in each family of menus, by the name given to `remember`. */
const lastChoice = new Map<string, string>();
/** How far in from the row's edge the pointer comes to rest: over its icon. */
const REST_X = 26;

/** How long a pressed keycap is held before the menu starts to close. */
const HOLD_MS = 150;

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

type Actions = BaseContextMenu.Root.Actions;

type MenuCtx = {
  actions: React.RefObject<Actions | null>;
  /** The overflow button the menu is anchored to, or null when it opened at the pointer. */
  anchor: { el: HTMLElement; id: string } | null;
  open: boolean;
  openFrom: (el: HTMLElement, id: string) => void;
  close: () => void;
  popup: React.RefObject<HTMLDivElement | null>;
  remember?: string;
  /** Where the pointer asked for the menu. */
  point: React.RefObject<{ x: number; y: number } | null>;
};
const MenuContext = createContext<MenuCtx | null>(null);

export type ContextMenuProps = Omit<React.ComponentProps<typeof BaseContextMenu.Root>, "open" | "defaultOpen"> & {
  /**
   * Opens with the last choice under the pointer. Give the same name to every menu that shares it, such as
   * “files” for a menu on each file. It lasts until the page is reloaded.
   */
  remember?: string;
};

/** The menu root. Opens on right-click or long press of ContextMenuTrigger, or from ContextMenuOverflowTrigger. */
export function ContextMenu({ onOpenChange, actionsRef, remember, ...props }: ContextMenuProps) {
  const own = useRef<Actions | null>(null);
  const actions = actionsRef ?? own;
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState<MenuCtx["anchor"]>(null);
  const popup = useRef<HTMLDivElement>(null);
  const point = useRef<{ x: number; y: number } | null>(null);

  // Base UI dismisses an outside press only for menus its own trigger opened; do it for the overflow button too
  useEffect(() => {
    if (!open || !anchor) return;
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (target && popup.current?.contains(target)) return;
      actions.current?.close();
    };
    document.addEventListener("pointerdown", onDown, true);
    return () => document.removeEventListener("pointerdown", onDown, true);
  }, [open, anchor, actions]);

  return (
    <MenuContext.Provider
      value={{
        actions,
        anchor,
        open,
        openFrom: (el, id) => {
          setAnchor({ el, id });
          setOpen(true);
        },
        close: () => actions.current?.close(),
        popup,
        remember,
        point,
      }}
    >
      <BaseContextMenu.Root
        {...props}
        actionsRef={actions}
        open={open}
        onOpenChange={(next, details) => {
          // a right-click or long press opens at the pointer
          if (next) {
            setAnchor(null);
            const e = details.event;
            point.current = "clientX" in e ? { x: e.clientX, y: e.clientY } : null;
          }
          setOpen(next);
          onOpenChange?.(next, details);
        }}
      />
    </MenuContext.Provider>
  );
}

/** The area that opens the menu on right-click or long press. */
export function ContextMenuTrigger({ className, ...props }: Omit<React.ComponentProps<typeof BaseContextMenu.Trigger>, "className"> & { className?: string }) {
  return <BaseContextMenu.Trigger data-slot="moon-context-menu-trigger" className={cn("moon-ctx-trigger", className)} {...props} />;
}

/**
 * A visible "⋯" button that opens the same menu under itself, for touch and
 * keyboard. Put it inside the trigger area so both open the one menu.
 */
export function ContextMenuOverflowTrigger({
  className,
  onClick,
  onPointerDown,
  children,
  "aria-label": label = "More actions",
  ...props
}: React.ComponentProps<"button">) {
  const ctx = useContext(MenuContext);
  const id = useId();
  // a press while the menu is open closes it (outside press); the click that follows must not reopen it
  const wasOpen = useRef(false);
  const ours = !!ctx?.open && ctx.anchor?.id === id;
  return (
    <button
      type="button"
      data-slot="moon-context-menu-overflow"
      aria-label={label}
      aria-haspopup="menu"
      aria-expanded={ours}
      data-popup-open={ours ? "" : undefined}
      className={cn("moon-ctx-overflow moon-target", className)}
      onPointerDown={(e) => {
        wasOpen.current = !!ctx?.open;
        onPointerDown?.(e);
      }}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || !ctx) return;
        if (wasOpen.current) {
          // the press may already have closed it as an outside press; if not, this click closes it
          wasOpen.current = false;
          if (ctx.open) ctx.close();
          return;
        }
        if (ctx.open) ctx.close();
        else ctx.openFrom(e.currentTarget, id);
      }}
      onContextMenu={(e) => {
        // right-clicking the button itself opens the menu under it, not at the pointer
        e.preventDefault();
        e.stopPropagation();
        ctx?.openFrom(e.currentTarget, id);
      }}
      {...props}
    >
      {children ?? <Ellipsis className="size-4" />}
    </button>
  );
}

export const ContextMenuGroup = BaseContextMenu.Group;
export const ContextMenuRadioGroup = BaseContextMenu.RadioGroup;
export const ContextMenuSub = BaseContextMenu.SubmenuRoot;

/** The margin guide: one 2 px ink rule beside the highlighted row. First child of a positioned popup. */
function MarginGuide() {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const guide = ref.current;
    const popup = guide?.parentElement;
    if (!guide || !popup) return;
    let viaKeys = false;
    const onKey = () => (viaKeys = true);
    const onPointer = () => (viaKeys = false);
    popup.addEventListener("keydown", onKey, true);
    popup.addEventListener("pointermove", onPointer, true);

    const place = () => {
      const row = popup.querySelector<HTMLElement>("[data-highlighted]");
      if (!row) {
        guide.style.opacity = "0";
        return;
      }
      guide.dataset.tone = row.dataset.variant === "destructive" ? "destructive" : "default";
      const y = `0 ${row.offsetTop + 7}px`;
      const h = `${Math.max(row.offsetHeight - 14, 8)}px`;
      // snap for keys and arrive in place; a guide still inked from the last row glides from there
      const snap = viaKeys || Number(getComputedStyle(guide).opacity) < 0.02;
      if (snap) {
        guide.style.transition = "none";
        guide.style.opacity = viaKeys ? "1" : "0";
      }
      guide.style.translate = y;
      guide.style.height = h;
      if (snap) {
        void guide.offsetHeight;
        guide.style.transition = "";
      }
      guide.style.opacity = "1";
    };

    const observer = new MutationObserver(place);
    observer.observe(popup, { subtree: true, attributes: true, attributeFilter: ["data-highlighted"] });
    place();
    return () => {
      observer.disconnect();
      popup.removeEventListener("keydown", onKey, true);
      popup.removeEventListener("pointermove", onPointer, true);
    };
  }, []);

  return <span ref={ref} aria-hidden data-slot="moon-context-menu-guide" className="moon-ctx-guide" />;
}

const popupClass = "moon-ctx-popup relative max-h-(--available-height) max-w-[min(20rem,var(--available-width))] min-w-52 overflow-y-auto rounded-[10px] bg-popover py-1 pr-1 pl-1.5 text-popover-foreground shadow-(--moon-elevation-float) outline-none";

const itemClass = cn(
  // a long label wraps and its row grows with it
  "relative flex min-h-8 cursor-default items-center gap-2 rounded-md px-2 py-1.5 text-sm outline-none select-none pointer-coarse:min-h-11",
  "data-highlighted:bg-foreground/[0.045] data-popup-open:bg-foreground/[0.045]",
  "data-disabled:pointer-events-none data-disabled:opacity-50",
  "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted-foreground",
);

export type ContextMenuContentProps = React.ComponentProps<typeof BaseContextMenu.Popup> & {
  /** Where the menu is put, if not at the end of the page. */
  container?: React.ComponentProps<typeof BaseContextMenu.Portal>["container"];
};

/** Finds the last choice as the menu opens, and says how far to move the card so that it lies under the pointer. */
function Memory({ onFound }: { onFound: (at: number | null) => void }) {
  const ctx = useContext(MenuContext);
  const found = useRef(onFound);
  useLayoutEffect(() => {
    found.current = onFound;
  });
  const name = ctx?.remember;
  const self = useRef<HTMLSpanElement>(null);
  const point = ctx?.point;
  useLayoutEffect(() => {
    const words = name && point?.current ? lastChoice.get(name) : undefined;
    const row = words ? [...(self.current?.parentElement?.querySelectorAll<HTMLElement>("[data-memo]") ?? [])].find((r) => r.dataset.memo === words) : undefined;
    if (!row) return;
    found.current(row.offsetTop + row.offsetHeight / 2);
    // at the edge of the window the card can't always reach: only then is the row not chosen in advance
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        const p = point?.current;
        const r = row.getBoundingClientRect();
        if (p && p.y >= r.top && p.y <= r.bottom && p.x >= r.left && p.x <= r.right) row.focus({ preventScroll: true });
      });
    });
    return () => {
      cancelAnimationFrame(frame);
      found.current(null);
    };
  }, [name, point]);
  return <span ref={self} hidden />;
}

/** The menu card. Grows from the pointer, or from the overflow button when that opened it. */
export function ContextMenuContent({ className, children, finalFocus, container, ...props }: ContextMenuContentProps) {
  const ctx = useContext(MenuContext);
  const anchor = ctx?.anchor?.el;
  const [memory, setMemory] = useState<number | null>(null);
  const recalled = !anchor && memory !== null;
  return (
    <BaseContextMenu.Portal container={container}>
      <BaseContextMenu.Positioner
        anchor={anchor}
        side={anchor ? "bottom" : undefined}
        align={anchor ? "end" : undefined}
        sideOffset={anchor ? 6 : recalled ? -memory : undefined}
        alignOffset={recalled ? -REST_X : undefined}
        className="z-50 outline-none"
      >
        <BaseContextMenu.Popup ref={ctx?.popup} data-slot="moon-context-menu-content" finalFocus={finalFocus ?? (anchor ? () => anchor : undefined)} className={cn(popupClass, className)} {...props}>
          <MarginGuide />
          <Memory onFound={setMemory} />
          <MenuVoice>{children as React.ReactNode}</MenuVoice>
        </BaseContextMenu.Popup>
      </BaseContextMenu.Positioner>
    </BaseContextMenu.Portal>
  );
}

const ItemContext = createContext(false);

export type ContextMenuItemProps = Omit<React.ComponentProps<typeof BaseContextMenu.Item>, "onClick"> & MenuAnswerProps & {
  /** The action. Return a promise and the row waits for it before it says it is done. */
  onClick?: (e: Parameters<NonNullable<React.ComponentProps<typeof BaseContextMenu.Item>["onClick"]>>[0]) => unknown;
  /** Tints the row, the guide and the text in the destructive ink. */
  destructive?: boolean;
};

/** An action. Put a ContextMenuShortcut inside to show its keycaps; they press when the item is chosen. */
export function ContextMenuItem({ className, destructive, closeOnClick, onClick, onPointerDown, onPointerLeave, onBlur, done, failed, confirm, children, ...props }: ContextMenuItemProps) {
  const ctx = useContext(MenuContext);
  const managed = ctx != null && closeOnClick !== false;
  const [pressing, setPressing] = useState(false);
  const [chosen, setChosen] = useState(false);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const answer = useMenuAnswer({ done, failed, confirm }, () => managed && ctx.actions.current?.close());
  const words = wordsIn(children as React.ReactNode);
  const recall = () => {
    if (ctx?.remember && !destructive) lastChoice.set(ctx.remember, words);
  };

  return (
    <BaseContextMenu.Item
      data-slot="moon-context-menu-item"
      data-memo={destructive ? undefined : words}
      label={answer.answers ? words : undefined}
      onPointerLeave={(e) => {
        onPointerLeave?.(e);
        answer.leave();
      }}
      onBlur={(e) => {
        onBlur?.(e);
        answer.leave();
      }}
      data-variant={destructive ? "destructive" : undefined}
      closeOnClick={managed ? false : closeOnClick}
      onPointerDown={(e) => {
        onPointerDown?.(e);
        // the keycap goes down on press, not on release; it comes back up if the pointer lets go anywhere else
        if (e.button !== 0) return;
        setPressing(true);
        const release = () => {
          setPressing(false);
          window.removeEventListener("pointerup", release, true);
          window.removeEventListener("pointercancel", release, true);
        };
        window.addEventListener("pointerup", release, true);
        window.addEventListener("pointercancel", release, true);
      }}
      onClick={(e) => {
        // already chosen and on its way out: a second click must not run the action twice
        if (chosen) return;
        if (answer.answers) {
          if (answer.press(() => onClick?.(e))) recall();
          return;
        }
        recall();
        onClick?.(e);
        if (!managed) return;
        const hasKeys = e.currentTarget.querySelector("[data-slot=moon-context-menu-shortcut]");
        if (!hasKeys || reducedMotion()) {
          ctx.actions.current?.close();
          return;
        }
        setChosen(true);
        timers.current.push(window.setTimeout(() => ctx.actions.current?.close(), HOLD_MS));
        // stays down through the close; released once the menu has gone, in case it is kept mounted
        timers.current.push(window.setTimeout(() => setChosen(false), HOLD_MS + 400));
      }}
      className={cn(itemClass, destructive && "text-(--moon-destructive-text) data-highlighted:bg-(--moon-destructive-soft) [&_svg]:text-(--moon-destructive-text)!", className)}
      {...props}
    >
      <ItemContext.Provider value={pressing || chosen}>{answer.answers ? <MenuFaces answer={answer}>{children as React.ReactNode}</MenuFaces> : children}</ItemContext.Provider>
    </BaseContextMenu.Item>
  );
}

/** A persistent on/off choice; its check is separate from the guide and the tint. */
export function ContextMenuCheckboxItem({ className, children, ...props }: React.ComponentProps<typeof BaseContextMenu.CheckboxItem>) {
  return (
    <BaseContextMenu.CheckboxItem data-slot="moon-context-menu-checkbox-item" className={cn(itemClass, "pr-8", className)} {...props}>
      {children}
      <BaseContextMenu.CheckboxItemIndicator className="moon-ctx-mark absolute right-2 flex">
        <Check className="size-3.5 text-foreground" strokeWidth={2.25} />
      </BaseContextMenu.CheckboxItemIndicator>
    </BaseContextMenu.CheckboxItem>
  );
}

/** One of a set; the chosen one keeps a small ink dot. */
export function ContextMenuRadioItem({ className, children, ...props }: React.ComponentProps<typeof BaseContextMenu.RadioItem>) {
  return (
    <BaseContextMenu.RadioItem data-slot="moon-context-menu-radio-item" className={cn(itemClass, "pr-8", className)} {...props}>
      {children}
      <BaseContextMenu.RadioItemIndicator className="moon-ctx-mark absolute right-3 flex">
        <span className="size-1.5 rounded-full bg-foreground" />
      </BaseContextMenu.RadioItemIndicator>
    </BaseContextMenu.RadioItem>
  );
}

/** A group heading. */
export function ContextMenuLabel({ className, ...props }: React.ComponentProps<typeof BaseContextMenu.GroupLabel>) {
  return <BaseContextMenu.GroupLabel data-slot="moon-context-menu-label" className={cn("moon-label px-2 pt-2 pb-1 text-muted-foreground", className)} {...props} />;
}

/** A hairline between groups. */
export function ContextMenuSeparator({ className, ...props }: React.ComponentProps<typeof BaseContextMenu.Separator>) {
  return <BaseContextMenu.Separator data-slot="moon-context-menu-separator" className={cn("-mr-1 -ml-1.5 my-1 h-px bg-border", className)} {...props} />;
}

export type ContextMenuShortcutProps = {
  /** The keys, modifiers first: `mod` is ⌘ on Mac and Ctrl elsewhere. See KbdShortcut. */
  keys: string[];
  className?: string;
};

/** The item's shortcut as Kbd keycaps. They press down when the item is chosen. Display only. */
export function ContextMenuShortcut({ keys, className }: ContextMenuShortcutProps) {
  const pressed = useContext(ItemContext);
  return <KbdShortcut data-slot="moon-context-menu-shortcut" static size="sm" keys={keys} pressed={pressed} className={cn("ml-auto pl-3 pointer-coarse:hidden", className)} />;
}

/** Opens a submenu from its row. */
export function ContextMenuSubTrigger({ className, children, ...props }: React.ComponentProps<typeof BaseContextMenu.SubmenuTrigger>) {
  return (
    <BaseContextMenu.SubmenuTrigger data-slot="moon-context-menu-sub-trigger" className={cn(itemClass, className)} {...props}>
      {children}
      <ChevronRight className="ml-auto size-3.5" />
    </BaseContextMenu.SubmenuTrigger>
  );
}

/** The submenu card, attached to its parent row. */
export function ContextMenuSubContent({ className, children, ...props }: React.ComponentProps<typeof BaseContextMenu.Popup>) {
  return (
    <BaseContextMenu.Portal>
      <BaseContextMenu.Positioner sideOffset={4} alignOffset={-5} className="z-50 outline-none">
        <BaseContextMenu.Popup data-slot="moon-context-menu-content" className={cn(popupClass, className)} {...props}>
          <MarginGuide />
          {children as React.ReactNode}
        </BaseContextMenu.Popup>
      </BaseContextMenu.Positioner>
    </BaseContextMenu.Portal>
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

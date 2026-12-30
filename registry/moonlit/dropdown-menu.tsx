"use client";

import { Menu } from "@base-ui/react/menu";
import { Check, ChevronRight } from "lucide-react";
import { createContext, useContext, useEffect, useRef } from "react";
import { KbdShortcut } from "./kbd";
import { MenuFaces, MenuVoice, useMenuAnswer, wordsIn, type MenuAnswerProps } from "./menu-row";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./dropdown-menu.css";

/*
 * Dropdown menu, set with a margin guide and keycaps.
 *
 * Margin guide: one 2 px ink rule sits in the menu's margin beside the
 * highlighted row. It glides (360 ms) when the pointer moves and snaps when
 * the arrow keys move. The row itself only takes a faint tint, and checkbox
 * and radio items keep their own persistent mark, so "here" and "chosen"
 * never share a cue.
 *
 * Keycaps: shortcuts are printed as Kbd keycaps. The keycap goes down on pointerdown (or the Enter key) in
 * 100 ms; when the item is chosen it stays down while the menu lets go: the
 * action runs at once, the menu starts to close 150 ms later, so the press
 * is seen and never springs back. A cancelled press releases in 260 ms.
 *
 * Answers: a row can ask before it acts (confirm) and say what happened
 * (done), in its own place. See menu-row.tsx.
 *
 * The panel opens from its trigger (scale .97 about --transform-origin) over
 * --moon-tempo-open and closes over --moon-tempo-close: there at once, settled later.
 */

type Actions = Menu.Root.Actions;
const MenuActionsContext = createContext<React.RefObject<Actions | null> | null>(null);

/** How long the pressed keycap is held before the menu starts to close. */
const HOLD_MS = 150;

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export type DropdownMenuProps = React.ComponentProps<typeof Menu.Root>;

/** The menu root (Base UI Menu.Root). Holds the close action items use after their keycap press. */
export function DropdownMenu({ actionsRef, ...props }: DropdownMenuProps) {
  const own = useRef<Actions | null>(null);
  // keep the caller's actionsRef working too
  const ref = actionsRef ?? own;
  return (
    <MenuActionsContext.Provider value={ref}>
      <Menu.Root actionsRef={ref} {...props} />
    </MenuActionsContext.Provider>
  );
}

export const DropdownMenuTrigger = Menu.Trigger;
export const DropdownMenuGroup = Menu.Group;
export const DropdownMenuRadioGroup = Menu.RadioGroup;
export const DropdownMenuSub = Menu.SubmenuRoot;

/**
 * The margin guide. Place it as the first child of a `position: relative`
 * popup whose items get `data-highlighted`.
 */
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

  return <span ref={ref} aria-hidden data-slot="moon-dropdown-menu-guide" className="moon-dropdown-guide" />;
}

const popupClass = cn(
  "moon-dropdown-popup relative max-h-(--available-height) max-w-[min(20rem,var(--available-width))] min-w-48 overflow-y-auto rounded-[10px] bg-popover py-1 pr-1 pl-1.5 text-popover-foreground shadow-(--moon-elevation-float) outline-none",
);

const itemClass = cn(
  // a long label wraps and its row grows with it
  "relative flex min-h-8 cursor-default items-center gap-2 rounded-md px-2 py-1.5 text-sm outline-none select-none pointer-coarse:min-h-11",
  "data-highlighted:bg-foreground/[0.045] data-popup-open:bg-foreground/[0.045]",
  "data-disabled:pointer-events-none data-disabled:opacity-50",
  "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted-foreground",
);

export type DropdownMenuContentProps = React.ComponentProps<typeof Menu.Popup> &
  Pick<React.ComponentProps<typeof Menu.Positioner>, "align" | "sideOffset" | "side" | "alignOffset" | "anchor" | "collisionAvoidance"> & {
    /** Where the menu is put, if not at the end of the page. */
    container?: React.ComponentProps<typeof Menu.Portal>["container"];
  };

/** The menu panel. Settles open from its trigger; leaves a little sooner than it came. */
export function DropdownMenuContent({
  className,
  align = "start",
  sideOffset = 6,
  alignOffset,
  side,
  anchor,
  collisionAvoidance,
  container,
  children,
  ...props
}: DropdownMenuContentProps) {
  return (
    <Menu.Portal container={container}>
      <Menu.Positioner align={align} sideOffset={sideOffset} alignOffset={alignOffset} side={side} anchor={anchor} collisionAvoidance={collisionAvoidance} className="z-50 outline-none">
        <Menu.Popup data-slot="moon-dropdown-menu-content" className={cn(popupClass, className)} {...props}>
          <MarginGuide />
          <MenuVoice>{children as React.ReactNode}</MenuVoice>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  );
}

/**
 * Presses the item's keycap and closes the menu a beat later. The caller's
 * own onClick has already run, so the action is never delayed.
 */
function usePressAndClose(closeOnClick: boolean | undefined) {
  const actions = useContext(MenuActionsContext);
  const managed = actions != null && closeOnClick !== false;
  const onChosen = (el: HTMLElement) => {
    if (!managed) return;
    const keycap = el.querySelector("[data-slot='moon-dropdown-menu-shortcut']");
    if (!keycap || reducedMotion()) {
      actions.current?.close();
      return;
    }
    el.setAttribute("data-pressed", "");
    window.setTimeout(() => actions.current?.close(), HOLD_MS);
    // the keycap stays down through the close; release it only once the menu
    // has gone, in case the popup is kept mounted
    window.setTimeout(() => el.removeAttribute("data-pressed"), HOLD_MS + 400);
  };
  return { managed, onChosen };
}

export type DropdownMenuItemProps = Omit<React.ComponentProps<typeof Menu.Item>, "onClick"> & MenuAnswerProps & {
  /** The action. Return a promise and the row waits for it before it says it is done. */
  onClick?: (e: Parameters<NonNullable<React.ComponentProps<typeof Menu.Item>["onClick"]>>[0]) => unknown;
  /** Tints the row, the guide and the text in the destructive ink. */
  destructive?: boolean;
};

/** An action. Put a DropdownMenuShortcut inside to show its keycap. */
export function DropdownMenuItem({ className, destructive, closeOnClick, onClick, onPointerDown, onPointerLeave, onBlur, done, failed, confirm, children, ...props }: DropdownMenuItemProps) {
  const { managed, onChosen } = usePressAndClose(closeOnClick);
  const actions = useContext(MenuActionsContext);
  const answer = useMenuAnswer({ done, failed, confirm }, () => managed && actions?.current?.close());
  return (
    <Menu.Item
      label={answer.answers ? wordsIn(children) : undefined}
      onPointerLeave={(e) => {
        onPointerLeave?.(e);
        answer.leave();
      }}
      onBlur={(e) => {
        onBlur?.(e);
        answer.leave();
      }}
      data-slot="moon-dropdown-menu-item"
      data-variant={destructive ? "destructive" : undefined}
      closeOnClick={managed ? false : closeOnClick}
      onPointerDown={(e) => {
        onPointerDown?.(e);
        // the keycap goes down on press, not on release; it comes back up
        // if the pointer lets go anywhere else
        if (e.button !== 0) return;
        const el = e.currentTarget;
        el.setAttribute("data-pressing", "");
        const release = () => {
          el.removeAttribute("data-pressing");
          window.removeEventListener("pointerup", release, true);
          window.removeEventListener("pointercancel", release, true);
        };
        window.addEventListener("pointerup", release, true);
        window.addEventListener("pointercancel", release, true);
      }}
      onClick={(e) => {
        // already chosen and on its way out: a second click must not run the action twice
        if (e.currentTarget.hasAttribute("data-pressed")) return;
        if (answer.answers) return void answer.press(() => onClick?.(e));
        onClick?.(e);
        onChosen(e.currentTarget);
      }}
      className={cn(
        itemClass,
        destructive && "text-(--moon-destructive-text) data-highlighted:bg-(--moon-destructive-soft) [&_svg]:text-(--moon-destructive-text)!",
        className,
      )}
      {...props}
    >
      {answer.answers ? <MenuFaces answer={answer}>{children as React.ReactNode}</MenuFaces> : children}
    </Menu.Item>
  );
}

/** A persistent on/off choice; its check is separate from the guide and the tint. */
export function DropdownMenuCheckboxItem({ className, children, ...props }: React.ComponentProps<typeof Menu.CheckboxItem>) {
  return (
    <Menu.CheckboxItem data-slot="moon-dropdown-menu-checkbox-item" className={cn(itemClass, "pr-8", className)} {...props}>
      {children}
      <Menu.CheckboxItemIndicator className="moon-dropdown-mark absolute right-2 flex">
        <Check className="size-3.5 text-foreground" strokeWidth={2.25} />
      </Menu.CheckboxItemIndicator>
    </Menu.CheckboxItem>
  );
}

/** One of a set; the chosen one keeps a small ink dot. */
export function DropdownMenuRadioItem({ className, children, ...props }: React.ComponentProps<typeof Menu.RadioItem>) {
  return (
    <Menu.RadioItem data-slot="moon-dropdown-menu-radio-item" className={cn(itemClass, "pr-8", className)} {...props}>
      {children}
      <Menu.RadioItemIndicator className="moon-dropdown-mark absolute right-3 flex">
        <span className="size-1.5 rounded-full bg-foreground" />
      </Menu.RadioItemIndicator>
    </Menu.RadioItem>
  );
}

/** A group heading. */
export function DropdownMenuLabel({ className, ...props }: React.ComponentProps<typeof Menu.GroupLabel>) {
  return <Menu.GroupLabel data-slot="moon-dropdown-menu-label" className={cn("moon-label px-2 pt-2 pb-1 text-muted-foreground", className)} {...props} />;
}

/** A hairline between groups. */
export function DropdownMenuSeparator({ className, ...props }: React.ComponentProps<typeof Menu.Separator>) {
  return <Menu.Separator data-slot="moon-dropdown-menu-separator" className={cn("-mr-1 -ml-1.5 my-1 h-px bg-border", className)} {...props} />;
}

/**
 * The item's shortcut, as Kbd keycaps. They press down when the item is chosen. Display only:
 * modifiers first, `mod` for ⌘ on Mac and Ctrl elsewhere (see KbdShortcut).
 */
export function DropdownMenuShortcut({ keys, className }: { keys: string[]; className?: string }) {
  return <KbdShortcut data-slot="moon-dropdown-menu-shortcut" static size="sm" keys={keys} className={cn("ml-auto pl-3 pointer-coarse:hidden", className)} />;
}

/** Opens a submenu from its row. */
export function DropdownMenuSubTrigger({ className, children, ...props }: React.ComponentProps<typeof Menu.SubmenuTrigger>) {
  return (
    <Menu.SubmenuTrigger data-slot="moon-dropdown-menu-sub-trigger" className={cn(itemClass, className)} {...props}>
      {children}
      <ChevronRight className="ml-auto size-3.5" />
    </Menu.SubmenuTrigger>
  );
}

/** The submenu panel, attached to its parent row. */
export function DropdownMenuSubContent({ className, children, ...props }: React.ComponentProps<typeof Menu.Popup>) {
  return (
    <Menu.Portal>
      <Menu.Positioner sideOffset={4} alignOffset={-5} className="z-50 outline-none">
        <Menu.Popup data-slot="moon-dropdown-menu-content" className={cn(popupClass, className)} {...props}>
          <MarginGuide />
          <MenuVoice>{children as React.ReactNode}</MenuVoice>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  );
}

"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./kbd.css";

/*
 * Keycaps, cut like metal sorts.
 *
 * A cap is a face standing on a 1.5 px base. When its shortcut is really
 * pressed anywhere on the page, the face sinks 1.5 px onto the base and its
 * drop shadow collapses (a crossfade of a pseudo-element, never an animated
 * box-shadow). It goes down in 60 ms and comes back on the thud spring when
 * that key is let go, each key on its own, so a chord releases the way your
 * fingers do. A tap shorter than 90 ms is held to 90 ms so it can be seen.
 *
 * Shortcuts that type a character (a bare letter, `/`, `?`) are ignored while
 * focus is in a text field; chords with ⌘, Ctrl or Alt still count there.
 * Under reduced motion the face does not move; the shadow fades instead.
 */

type Platform = "mac" | "other";

const subscribeNoop = () => () => {};
function usePlatform(): Platform {
  return useSyncExternalStore(
    subscribeNoop,
    () => (/Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent) ? "mac" : "other"),
    () => "mac",
  );
}

/** Names you can use in `keys`. Anything else is shown as written and matched against `event.key`. */
type Named =
  | "mod"
  | "cmd"
  | "ctrl"
  | "alt"
  | "shift"
  | "enter"
  | "esc"
  | "tab"
  | "space"
  | "backspace"
  | "delete"
  | "up"
  | "down"
  | "left"
  | "right";

const MODS = new Set(["mod", "cmd", "ctrl", "alt", "shift"]);

const GLYPH: Record<Named, { mac: string; other: string; name: string; macName?: string }> = {
  mod: { mac: "⌘", other: "Ctrl", name: "Control", macName: "Command" },
  cmd: { mac: "⌘", other: "⌘", name: "Command" },
  ctrl: { mac: "⌃", other: "Ctrl", name: "Control" },
  alt: { mac: "⌥", other: "Alt", name: "Alt", macName: "Option" },
  shift: { mac: "⇧", other: "Shift", name: "Shift" },
  enter: { mac: "↵", other: "Enter", name: "Enter", macName: "Return" },
  esc: { mac: "Esc", other: "Esc", name: "Escape" },
  tab: { mac: "⇥", other: "Tab", name: "Tab" },
  space: { mac: "Space", other: "Space", name: "Space" },
  backspace: { mac: "⌫", other: "⌫", name: "Backspace", macName: "Delete" },
  delete: { mac: "⌦", other: "Del", name: "Delete", macName: "Forward delete" },
  up: { mac: "↑", other: "↑", name: "Up arrow" },
  down: { mac: "↓", other: "↓", name: "Down arrow" },
  left: { mac: "←", other: "←", name: "Left arrow" },
  right: { mac: "→", other: "→", name: "Right arrow" },
};

const EVENT_KEY: Partial<Record<Named, string>> = {
  enter: "enter",
  esc: "escape",
  tab: "tab",
  space: " ",
  backspace: "backspace",
  delete: "delete",
  up: "arrowup",
  down: "arrowdown",
  left: "arrowleft",
  right: "arrowright",
};

function normal(k: string) {
  return k.toLowerCase();
}

/** The real modifier a name stands for on this platform. */
function modifierOf(k: string, platform: Platform): "meta" | "ctrl" | "alt" | "shift" | null {
  switch (normal(k)) {
    case "mod":
      return platform === "mac" ? "meta" : "ctrl";
    case "cmd":
      return "meta";
    case "ctrl":
      return "ctrl";
    case "alt":
      return "alt";
    case "shift":
      return "shift";
    default:
      return null;
  }
}

/** Does this key event's main key match `k`? Letters and digits match by physical key, so ⌥ and ⇧ never change them. */
function matchesKey(k: string, e: KeyboardEvent) {
  const n = normal(k);
  const named = EVENT_KEY[n as Named];
  if (named) return e.key.toLowerCase() === named;
  if (/^[a-z]$/.test(n)) return e.code === `Key${n.toUpperCase()}`;
  if (/^[0-9]$/.test(n)) return e.code === `Digit${n}` || e.code === `Numpad${n}`;
  return e.key.toLowerCase() === n;
}

function isEditable(el: Element | null) {
  if (!el || !(el instanceof HTMLElement)) return false;
  if (el.isContentEditable) return true;
  if (el instanceof HTMLTextAreaElement) return !el.readOnly && !el.disabled;
  if (el instanceof HTMLInputElement)
    return !el.readOnly && !el.disabled && !/^(button|checkbox|color|file|hidden|image|radio|range|reset|submit)$/.test(el.type);
  return el.getAttribute("role") === "textbox";
}

/* One shared listener for every shortcut on the page. */
type Listener = { down: (e: KeyboardEvent) => void; up: (e: KeyboardEvent) => void; blur: () => void };
const listeners = new Set<Listener>();
let attached = false;
function attach() {
  if (attached || typeof window === "undefined") return;
  attached = true;
  window.addEventListener("keydown", (e) => listeners.forEach((l) => l.down(e)), true);
  window.addEventListener("keyup", (e) => listeners.forEach((l) => l.up(e)), true);
  window.addEventListener("blur", () => listeners.forEach((l) => l.blur()));
}

const MIN_HOLD = 90;

/**
 * Tracks which keys of a shortcut are held down. The whole chord presses when its last key goes
 * down with exactly the right modifiers; each cap then rises as its own key is released.
 */
function useShortcutPress(keys: string[], enabled: boolean, onTrigger?: (e: KeyboardEvent) => void) {
  const platform = usePlatform();
  const [down, setDown] = useState<boolean[]>(() => keys.map(() => false));
  const since = useRef(0);
  const timers = useRef<number[]>([]);
  const trigger = useRef(onTrigger);
  useEffect(() => {
    trigger.current = onTrigger;
  });
  const signature = keys.join("\u0000");

  useEffect(() => {
    if (!enabled) return;
    attach();
    const ks = signature.split("\u0000");
    const mods = ks.map((k) => modifierOf(k, platform));
    const main = ks.filter((_, i) => !mods[i]);
    const want = { meta: false, ctrl: false, alt: false, shift: false };
    mods.forEach((m) => m && (want[m] = true));
    const typing = !want.meta && !want.ctrl && !want.alt;

    const clearTimers = () => {
      timers.current.forEach((t) => window.clearTimeout(t));
      timers.current = [];
    };
    const release = (i: number | "all") => {
      const go = () =>
        setDown((d) => {
          if (i === "all") return d.some(Boolean) ? d.map(() => false) : d;
          if (!d[i]) return d;
          const n = d.slice();
          n[i] = false;
          return n;
        });
      const wait = MIN_HOLD - (performance.now() - since.current);
      if (wait > 0) timers.current.push(window.setTimeout(go, wait));
      else go();
    };

    const l: Listener = {
      down(e) {
        if (e.repeat || main.length === 0 || e.isComposing) return;
        if (!matchesKey(main[main.length - 1], e)) return;
        if (e.metaKey !== want.meta || e.ctrlKey !== want.ctrl || e.altKey !== want.alt) return;
        // shift matters for letters; for symbols such as ? it is part of typing the key itself
        if (want.shift !== e.shiftKey && (want.shift || /^[a-z0-9]$/i.test(main[main.length - 1]))) return;
        if (typing && isEditable(document.activeElement)) return;
        clearTimers();
        since.current = performance.now();
        setDown(ks.map(() => true));
        if (trigger.current) {
          e.preventDefault();
          trigger.current(e);
        }
      },
      up(e) {
        ks.forEach((k, i) => {
          const m = mods[i];
          const hit = m
            ? (m === "meta" && e.key === "Meta") || (m === "ctrl" && e.key === "Control") || (m === "alt" && e.key === "Alt") || (m === "shift" && e.key === "Shift")
            : matchesKey(k, e);
          if (hit) release(i);
        });
        // macOS swallows the keyup of a key released while ⌘ is held: let go of the main key with ⌘
        if (e.key === "Meta") release("all");
      },
      blur() {
        release("all");
      },
    };
    listeners.add(l);
    return () => {
      listeners.delete(l);
      clearTimers();
      setDown((d) => d.map(() => false));
    };
  }, [signature, enabled, platform]);

  return { down, platform };
}

export type KbdProps = React.ComponentProps<"kbd"> & {
  size?: "sm" | "md";
  /** Shows the cap pressed down. Normally set by KbdShortcut. */
  pressed?: boolean;
};

/** One keycap. A face on a 1.5 px base; `pressed` sinks the face onto it. */
export function Kbd({ className, size = "md", pressed, children, ...props }: KbdProps) {
  return (
    <kbd
      data-slot="moon-kbd"
      data-size={size}
      data-pressed={pressed ? "" : undefined}
      className={cn("moon-kbd", className)}
      {...props}
    >
      <span data-slot="moon-kbd-face" className="moon-kbd-face">
        {children}
      </span>
    </kbd>
  );
}

export type KbdShortcutProps = Omit<React.ComponentProps<"kbd">, "children"> & {
  /**
   * The keys, in order: modifiers first. Use `mod` for ⌘ on Mac and Ctrl elsewhere; also
   * `shift`, `alt`, `ctrl`, `cmd`, `enter`, `esc`, `tab`, `space`, `backspace`, `delete`, the
   * arrows `up` `down` `left` `right`, or a character such as `K` or `/`.
   */
  keys: string[];
  size?: "sm" | "md";
  /** A plain label that never reacts to the keyboard. */
  static?: boolean;
  /** Press the caps from outside, for previews. */
  pressed?: boolean;
  /** Run when the shortcut is pressed. When given, the browser's default for that chord is prevented. */
  onTrigger?: (event: KeyboardEvent) => void;
};

/**
 * A keyboard shortcut, shown as keycaps. When the shortcut is pressed anywhere on the page the caps
 * press down and rise as each key is released. Bare keys are ignored while typing in a field.
 */
export function KbdShortcut({ keys, size = "md", static: isStatic, pressed, onTrigger, className, ...props }: KbdShortcutProps) {
  const { down, platform } = useShortcutPress(keys, !isStatic, onTrigger);
  const spoken = keys
    .map((k) => {
      const g = GLYPH[normal(k) as Named];
      return g ? (platform === "mac" ? (g.macName ?? g.name) : g.name) : k.length === 1 ? k.toUpperCase() : k;
    })
    .join(" ");
  return (
    <kbd data-slot="moon-kbd-shortcut" data-size={size} className={cn("moon-kbd-shortcut", className)} {...props}>
      <span className="sr-only">{spoken}</span>
      {keys.map((k, i) => {
        const g = GLYPH[normal(k) as Named];
        const label = g ? g[platform] : k.length === 1 ? k.toUpperCase() : k;
        return (
          <Kbd
            key={`${k}-${i}`}
            aria-hidden
            size={size}
            pressed={pressed || down[i]}
            data-modifier={MODS.has(normal(k)) ? "" : undefined}
            data-wide={label.length > 1 ? "" : undefined}
          >
            {label}
          </Kbd>
        );
      })}
    </kbd>
  );
}

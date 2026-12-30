"use client";

import { Dialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./shortcuts.css";

/*
 * Shortcuts: a keyboard that tells you what each key does.
 *
 * A list answers “which key opens the sidebar?” and never “what does this key
 * do?”, which is what a hand on a keyboard wants to know. So here is the
 * keyboard. Each key that does something says what. Hold ⌘, or press it on
 * the screen, and the keys change to what they do with ⌘. Press any key and it
 * is read out large, and not done, so there is no harm in trying.
 */

type Mod = "mod" | "shift" | "alt" | "ctrl";
const ORDER: Mod[] = ["ctrl", "alt", "shift", "mod"];

export type Shortcut = {
  /** The keys: `["mod", "K"]`. Use mod for ⌘ on a Mac and Ctrl elsewhere; also shift, alt, ctrl. */
  keys: string[];
  /** What it does, in a few words. */
  label: string;
};

const mac = () => /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent);
const useMac = () => useSyncExternalStore(() => () => {}, mac, () => true);
const narrow = "(max-width: 820px)";
const useNarrow = () =>
  useSyncExternalStore(
    (run) => {
      const m = matchMedia(narrow);
      m.addEventListener("change", run);
      return () => m.removeEventListener("change", run);
    },
    () => matchMedia(narrow).matches,
    () => false,
  );

const isMod = (k: string): k is Mod => (ORDER as string[]).includes(k.toLowerCase());
const layerOf = (mods: Iterable<string>) => ORDER.filter((m) => [...mods].includes(m)).join("+");
/** One name for each key, however it was written. */
const plain = (k: string) => {
  const s = k.length === 1 ? k.toUpperCase() : k.toLowerCase();
  return { "↑": "up", "↓": "down", "←": "left", "→": "right", arrowup: "up", arrowdown: "down", arrowleft: "left", arrowright: "right", esc: "escape", " ": "space", return: "enter", del: "backspace", delete: "backspace", "?": "/", "+": "=", "<": ",", ">": "." }[s] ?? s;
};

/** Each row of the board: its keys, with a width where it isn’t one. */
const ROWS: [key: string, wide?: number][][] = [
  [["escape", 1.25], ["1"], ["2"], ["3"], ["4"], ["5"], ["6"], ["7"], ["8"], ["9"], ["0"], ["-"], ["="], ["backspace", 1.75]],
  [["tab", 1.6], ["Q"], ["W"], ["E"], ["R"], ["T"], ["Y"], ["U"], ["I"], ["O"], ["P"], ["["], ["]"], ["\\", 1.4]],
  [["", 1.85], ["A"], ["S"], ["D"], ["F"], ["G"], ["H"], ["J"], ["K"], ["L"], [";"], ["'"], ["enter", 2.15]],
  [["shift", 2.35], ["Z"], ["X"], ["C"], ["V"], ["B"], ["N"], ["M"], [","], ["."], ["/"], ["shift", 2.65]],
  [["ctrl", 1.3], ["alt", 1.3], ["mod", 1.6], ["space", 4.8], ["mod", 1.6], ["left"], ["up"], ["down"], ["right"]],
];

export type ShortcutsProps = {
  shortcuts: Shortcut[];
  title?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The key that opens it, when nobody is typing. Null for none. */
  hotkey?: string | null;
  /** Keeps it inside this element, which needs `position: relative`. */
  container?: HTMLElement | null;
  className?: string;
};

export function Shortcuts({ shortcuts, title = "What the keys do", open: openProp, defaultOpen = false, onOpenChange, hotkey = "?", container, className }: ShortcutsProps) {
  const [own, setOwn] = useState(defaultOpen);
  const open = openProp ?? own;
  const popup = useRef<HTMLDivElement>(null);
  const change = useCallback(
    (next: boolean) => {
      setOwn(next);
      onOpenChange?.(next);
    },
    [onOpenChange],
  );
  useEffect(() => {
    if (!hotkey || open) return;
    const key = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key !== hotkey || e.metaKey || e.ctrlKey || t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      e.preventDefault();
      change(true);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [hotkey, open, change]);
  return (
    <Dialog.Root open={open} onOpenChange={change}>
      <Dialog.Portal container={container ?? undefined}>
        <Dialog.Backdrop data-inside={container ? "" : undefined} className="moon-keys-shade" />
        <Dialog.Popup ref={popup} initialFocus={popup} data-slot="moon-keys" data-inside={container ? "" : undefined} className={cn("moon-keys", className)}>
          <Board shortcuts={shortcuts} title={title} />
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Board({ shortcuts, title }: { shortcuts: Shortcut[]; title: string }) {
  const onMac = useMac();
  const phone = useNarrow();
  /** Held on the real keyboard, and pressed on the screen. */
  const [held, setHeld] = useState<Mod[]>([]);
  const [fixed, setFixed] = useState<Mod[]>([]);
  const [at, setAt] = useState<{ key: string; hit: boolean } | null>(null);
  const board = useRef<HTMLDivElement>(null);

  /** layer → key → what it does */
  const map = useMemo(() => {
    const all = new Map<string, Map<string, string>>();
    for (const s of shortcuts) {
      const mods = s.keys.filter(isMod).map((k) => k.toLowerCase());
      const main = s.keys.find((k) => !isMod(k));
      if (!main) continue;
      const layer = layerOf(main === "?" ? [...mods, "shift"] : mods);
      if (!all.has(layer)) all.set(layer, new Map());
      all.get(layer)!.set(plain(main), s.label);
    }
    return all;
  }, [shortcuts]);

  const mods = held.length ? held : fixed;
  const layer = layerOf(mods);
  const here = map.get(layer);
  const glyph = (k: string) =>
    ({ mod: onMac ? "⌘" : "Ctrl", shift: "⇧", alt: onMac ? "⌥" : "Alt", ctrl: "⌃", escape: "esc", backspace: "⌫", enter: "↩", tab: "⇥", space: "space", up: "↑", down: "↓", left: "←", right: "→" })[k] ?? k;
  const chord = (k: string) => [...ORDER.filter((m) => mods.includes(m)).map(glyph), glyph(k)].join(onMac ? "" : "+");
  /** How many a modifier would add, for the number on its key. */
  const behind = (m: Mod) => map.get(layerOf([m]))?.size ?? 0;

  useEffect(() => {
    if (phone) return;
    const names: Record<string, Mod> = { Shift: "shift", Alt: "alt", [onMac ? "Meta" : "Control"]: "mod", ...(onMac ? { Control: "ctrl" as const } : {}) };
    const now = (e: KeyboardEvent): Mod[] => [e.shiftKey && "shift", e.altKey && "alt", (onMac ? e.metaKey : e.ctrlKey) && "mod", onMac && e.ctrlKey && "ctrl"].filter((m): m is Mod => !!m);
    const down = (e: KeyboardEvent) => {
      if (names[e.key]) {
        setHeld(now(e));
        return setAt(null);
      }
      // these keep their usual work here
      if (["Escape", "Tab"].includes(e.key) || ((e.key === "Enter" || e.key === " ") && (e.target as HTMLElement).closest("button"))) return;
      e.preventDefault();
      e.stopPropagation();
      setHeld(now(e));
      const from = /^Key|^Digit/.test(e.code) ? e.code.slice(-1) : e.key;
      setAt({ key: plain(from), hit: true });
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === "Meta") setHeld([]);
      else if (names[e.key]) setHeld(now(e));
      setAt((a) => (a?.hit ? { ...a, hit: false } : a));
    };
    const lost = () => setHeld([]);
    window.addEventListener("keydown", down, true);
    window.addEventListener("keyup", up, true);
    window.addEventListener("blur", lost);
    return () => {
      window.removeEventListener("keydown", down, true);
      window.removeEventListener("keyup", up, true);
      window.removeEventListener("blur", lost);
    };
  }, [onMac, phone]);

  const does = at && here?.get(at.key);
  const head = (
    <header className="moon-keys-head">
      <Dialog.Title>{title}</Dialog.Title>
      <Dialog.Close aria-label="Close" className="moon-keys-close moon-target">
        <X aria-hidden />
      </Dialog.Close>
    </header>
  );
  // no keyboard to show: the plain list
  if (phone)
    return (
      <>
        {head}
        <ul className="moon-keys-list">
          {shortcuts.map((s) => (
            <li key={s.keys.join()}>
              {s.label}
              <kbd>{s.keys.map((k) => glyph(isMod(k) ? k.toLowerCase() : k.length === 1 ? k.toUpperCase() : plain(k))).join(onMac ? " " : " + ")}</kbd>
            </li>
          ))}
        </ul>
      </>
    );
  return (
    <>
      {head}
      <div ref={board} className="moon-keys-board" onPointerLeave={() => setAt(null)}>
        {ROWS.map((row, r) => (
          <div key={r} className="moon-keys-row">
            {row.map(([k, wide = 1], i) => {
              const style = { flexGrow: wide };
              if (!k) return <span key={i} aria-hidden className="moon-keys-cap" data-blank="" style={style} />;
              if (isMod(k)) {
                const on = mods.includes(k);
                const n = behind(k);
                return (
                  <button
                    key={i}
                    type="button"
                    tabIndex={row.findIndex(([x]) => x === k) === i ? 0 : -1}
                    aria-pressed={on}
                    aria-label={`${{ mod: onMac ? "Command" : "Control", shift: "Shift", alt: onMac ? "Option" : "Alt", ctrl: "Control" }[k]} ${glyph(k)}${n ? `, ${n} shortcuts` : ""}`}
                    className="moon-keys-cap"
                    data-mod=""
                    data-empty={n || on ? undefined : ""}
                    data-on={on ? "" : undefined}
                    style={style}
                    onClick={() => setFixed((f) => (f.includes(k) ? f.filter((m) => m !== k) : [...f, k]))}
                  >
                    <span className="moon-keys-glyph">{glyph(k)}</span>
                    {!!n && !on && <span className="moon-keys-more">{n}</span>}
                  </button>
                );
              }
              const label = here?.get(k);
              return (
                <span key={i} data-does={label ? "" : undefined} data-at={at?.key === k ? "" : undefined} data-hit={at?.key === k && at.hit ? "" : undefined} className="moon-keys-cap" style={style} onPointerEnter={() => setAt({ key: k, hit: false })}>
                  <span className="moon-keys-glyph">{glyph(k)}</span>
                  {label && <span className="moon-keys-label">{label}</span>}
                </span>
              );
            })}
          </div>
        ))}
      </div>
      <p aria-live="polite" className="moon-keys-says">
        {at ? (
          <>
            <kbd>{chord(at.key)}</kbd> <span data-none={does ? undefined : ""}>{does ?? "does nothing here"}</span>
          </>
        ) : (
          <span data-none="">Press any key to see what it does. Hold {glyph("mod")} or {glyph("shift")} for more.</span>
        )}
      </p>
      {/* the same as a list, for those who can’t see the board */}
      <ul className="sr-only">
        {shortcuts.map((s) => (
          <li key={s.keys.join()}>
            {s.keys.join(" ")}: {s.label}
          </li>
        ))}
      </ul>
    </>
  );
}

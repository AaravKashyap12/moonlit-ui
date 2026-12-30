"use client";

import { X } from "lucide-react";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./shortcut-recorder.css";

/*
 * Shortcut recorder that shows what is free.
 *
 * Every other one is a guessing game: press something, be told it's taken, try again. Here a small keyboard lies
 * under the field. Hold Command and the keys that are free with Command stand up, while those already in use stay
 * down with a dot on them; point at one and it says what has it. Add Shift and it all changes.
 *
 * It takes real keys, or presses on the drawn ones, so a shortcut can be set from a phone.
 */

type Mod = "mod" | "ctrl" | "alt" | "shift";
const ORDER: Mod[] = ["mod", "ctrl", "alt", "shift"];

export type ShortcutUse = { keys: string; label: string };
export type ShortcutRecorderProps = {
  /** What it does: "Open search". */
  label: string;
  /** "mod+shift+k". mod is Command on a Mac and Ctrl elsewhere. An empty string is none. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (keys: string) => void;
  /** Shortcuts already in use, and by what. */
  taken?: ShortcutUse[];
  /** Someone took one that was in use. Clear it from the other command here. */
  onTake?: (from: ShortcutUse) => void;
  /** Mark the ones the browser keeps for itself. */
  browser?: boolean;
  className?: string;
};

const subscribe = () => () => {};
const useMac = () => useSyncExternalStore(subscribe, () => /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent), () => true);

const BROWSER: ShortcutUse[] = ["w", "t", "n", "q", "r", "l"].map((k) => ({ keys: `mod+${k}`, label: "the browser" })).concat(["w", "t", "n"].map((k) => ({ keys: `mod+shift+${k}`, label: "the browser" })));

/* fourteen and a half keys wide, as on a real one: [what it is, how wide] */
type Key = [string, number];
const one = (s: string): Key[] => [...s].map((k) => [k, 1]);
const BOARD: Key[][] = [
  [...one("`1234567890-="), ["backspace", 1.5]],
  [["tab", 1.5], ...one("qwertyuiop[]\\")],
  [["caps", 1.75], ...one("asdfghjkl;'"), ["enter", 1.75]],
  [["shift", 2.25], ...one("zxcvbnm,./"), ["shift", 2.25]],
  [["ctrl", 1.25], ["alt", 1.25], ["mod", 1.5], ["space", 6.5], ["mod", 1.5], ["alt", 1.25], ["ctrl", 1.25]],
];
const NAMES: Record<string, string> = { "`": "Backquote", "-": "Minus", "=": "Equal", "[": "BracketLeft", "]": "BracketRight", "\\": "Backslash", ";": "Semicolon", "'": "Quote", ",": "Comma", ".": "Period", "/": "Slash", space: "Space", enter: "Enter" };
const FROM_CODE = Object.fromEntries(Object.entries(NAMES).map(([k, code]) => [code, k]));
const FREE_KEYS = new Set([..."`1234567890-=qwertyuiop[]\\asdfghjkl;'zxcvbnm,./", "enter", "space"]);

const isMod = (k: string): k is Mod => (ORDER as string[]).includes(k);
const tidy = (keys: string) => {
  const parts = keys.toLowerCase().split("+").filter(Boolean);
  return [...ORDER.filter((m) => parts.includes(m)), ...parts.filter((p) => !isMod(p))].join("+");
};
const glyph = (k: string, mac: boolean) =>
  ({ mod: mac ? "⌘" : "Ctrl", ctrl: mac ? "⌃" : "Win", alt: mac ? "⌥" : "Alt", shift: mac ? "⇧" : "Shift", enter: "↵", space: "Space", backspace: "⌫", tab: "⇥", caps: "⇪" })[k] ?? k.toUpperCase();
const spoken = (k: string, mac: boolean) => ({ mod: mac ? "Command" : "Control", ctrl: mac ? "Control" : "Windows", alt: mac ? "Option" : "Alt", shift: "Shift", enter: "Enter", space: "Space" })[k] ?? k.toUpperCase();

/** Which key was pressed, whatever Shift or Option have made of it. */
function keyOf(e: KeyboardEvent | React.KeyboardEvent) {
  if (/^[a-z]$/i.test(e.key) && !e.altKey) return e.key.toLowerCase();
  const code = "code" in e ? e.code : "";
  return /^Key([A-Z])$/.exec(code)?.[1].toLowerCase() ?? /^Digit(\d)$/.exec(code)?.[1] ?? FROM_CODE[code] ?? null;
}

export function ShortcutRecorder({ label, value: valueProp, defaultValue = "", onValueChange, taken = [], onTake, browser = true, className }: ShortcutRecorderProps) {
  const mac = useMac();
  const [own, setOwn] = useState(defaultValue);
  const value = tidy(valueProp ?? own);
  const [on, setOn] = useState(false);
  const [held, setHeld] = useState<Mod[]>([]);
  /** Something pressed that can't simply be had. */
  const [asked, setAsked] = useState<{ keys: string; use: ShortcutUse | null } | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [landed, setLanded] = useState(0);
  const field = useRef<HTMLButtonElement>(null);
  const root = useRef<HTMLDivElement>(null);

  const uses = useMemo(() => {
    const map = new Map<string, ShortcutUse>();
    if (browser) for (const u of BROWSER) map.set(u.keys, u);
    for (const u of taken) map.set(tidy(u.keys), u);
    return map;
  }, [taken, browser]);

  const set = (keys: string) => {
    if (valueProp === undefined) setOwn(keys);
    onValueChange?.(keys);
  };
  const stop = () => {
    setOn(false);
    setHeld([]);
    setAsked(null);
  };
  const start = () => {
    setOn(true);
    setHeld([]);
    setAsked(null);
  };
  const accept = (keys: string) => {
    set(keys);
    setLanded((n) => n + 1);
    stop();
  };
  const press = (key: string, mods: Mod[]) => {
    const keys = tidy([...mods, key].join("+"));
    if (!mods.some((m) => m !== "shift")) return setAsked({ keys, use: null });
    const use = uses.get(keys);
    if (use && keys !== value) return setAsked({ keys, use });
    accept(keys);
  };

  // whoever lets go of a key in another window never tells us
  useEffect(() => {
    if (!on) return;
    const away = () => setHeld([]);
    window.addEventListener("blur", away);
    return () => window.removeEventListener("blur", away);
  }, [on]);

  const modsOf = (e: React.KeyboardEvent): Mod[] => ORDER.filter((m) => (m === "mod" ? (mac ? e.metaKey : e.ctrlKey) : m === "ctrl" ? (mac ? e.ctrlKey : e.metaKey) : m === "alt" ? e.altKey : e.shiftKey));
  const parts = value ? value.split("+") : [];
  const mods = on ? held : (parts.filter(isMod) as Mod[]);
  const main = on ? (asked?.keys.split("+").find((k) => !isMod(k)) ?? null) : (parts.find((k) => !isMod(k)) ?? null);
  const shownParts = on ? (asked ? asked.keys.split("+") : held) : parts;
  /** With nothing held, every letter waits for a modifier. */
  const ready = mods.some((m) => m !== "shift");
  const useOf = (k: string) => (ready ? uses.get(tidy([...mods, k].join("+"))) : undefined);
  const clash = !on && value ? uses.get(value) : undefined;
  const pointed = over && ready ? { keys: tidy([...mods, over].join("+")), use: useOf(over) } : null;
  const say = (keys: string) => keys.split("+").map((k) => glyph(k, mac)).join(mac ? "" : " + ");
  const free = ready ? [...FREE_KEYS].filter((k) => !useOf(k)).length : 0;

  const words = asked
    ? asked.use
      ? asked.use.label === "the browser"
        ? `${say(asked.keys)} belongs to the browser`
        : `${say(asked.keys)} is ${asked.use.label}`
      : `Hold ${glyph("mod", mac)}, ${glyph("ctrl", mac)} or ${glyph("alt", mac)} with it`
    : pointed
      ? pointed.use
        ? `${say(pointed.keys)} is ${pointed.use.label}`
        : `${say(pointed.keys)} is free`
      : on
        ? ready
          ? `${free} keys free with ${say(mods.join("+"))}`
          : `Hold ${glyph("mod", mac)}, ${glyph("ctrl", mac)} or ${glyph("alt", mac)}`
        : clash
          ? `${say(value)} is also ${clash.label}`
          : value
            ? "Press the keys to change it"
            : "No shortcut yet";
  const tone = asked || clash || pointed?.use ? "taken" : pointed ? "free" : undefined;

  /** The keyboard on the page is pressed one key at a time, so its modifiers stay down. */
  const tap = (k: string) => {
    if (!on) setOn(true);
    setAsked(null);
    if (isMod(k)) return setHeld((h) => (h.includes(k) ? h.filter((m) => m !== k) : ORDER.filter((m) => m === k || h.includes(m))));
    if (FREE_KEYS.has(k)) press(k, on ? held : mods);
  };

  return (
    <div
      ref={root}
      role="group"
      aria-label={label}
      data-slot="moon-shortcut"
      data-on={on ? "" : undefined}
      className={cn("moon-shortcut", className)}
      onBlur={(e) => on && !e.currentTarget.contains(e.relatedTarget) && stop()}
    >
      <div className="moon-shortcut-panel">
        <div className="moon-shortcut-top">
          <span className="moon-shortcut-name">{label}</span>
          <button
            ref={field}
            type="button"
            className="moon-shortcut-field"
            aria-pressed={on}
            aria-label={`${label}: ${value ? value.split("+").map((k) => spoken(k, mac)).join(" ") : on ? "Press the keys" : "Add one"}. ${on ? "Recording. Escape stops" : "Press to change"}`}
            onClick={(e) => {
              // Safari does not give the keyboard to a button that is clicked
              e.currentTarget.focus();
              if (on) stop();
              else start();
            }}
            onKeyDown={(e) => {
              if (!on) return;
              const now = modsOf(e);
              if (e.key === "Escape") return e.stopPropagation(), e.preventDefault(), stop();
              if (e.key === "Tab" && !now.some((m) => m !== "shift")) return stop();
              e.preventDefault();
              if (e.repeat) return;
              if (e.key === "Backspace" && !now.length) return set(""), stop();
              setHeld(now);
              const k = keyOf(e);
              if (k === null) return setAsked(null);
              press(k, now);
            }}
            onKeyUp={(e) => {
              if (!on) return;
              if (e.key === " " || e.key === "Enter") e.preventDefault();
              if (!asked) setHeld(modsOf(e));
            }}
          >
            {shownParts.length ? (
              <span key={on ? "live" : landed} className="moon-shortcut-caps" data-landed={!on && landed ? "" : undefined}>
                {shownParts.map((k) => (
                  <kbd key={k}>{glyph(k, mac)}</kbd>
                ))}
              </span>
            ) : (
              <span className="moon-shortcut-empty">{on ? "Press the keys" : "Add one"}</span>
            )}
            {on && <i aria-hidden className="moon-shortcut-live" />}
          </button>
          {value && !on && (
            <button type="button" className="moon-shortcut-clear moon-target" aria-label="Remove the shortcut" onClick={() => (set(""), field.current?.focus())}>
              <X aria-hidden />
            </button>
          )}
        </div>
        <div className="moon-shortcut-say" data-tone={tone}>
          <span aria-live="polite">{words}</span>
          {asked?.use && asked.use.label !== "the browser" && (
            <button
              type="button"
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => {
                onTake?.(asked.use!);
                accept(asked.keys);
                field.current?.focus();
              }}
            >
              Use it here instead
            </button>
          )}
        </div>
      </div>
      <div className="moon-shortcut-board" dir="ltr" data-ready={ready ? "" : undefined} onPointerLeave={() => setOver(null)}>
        {BOARD.map((row, r) => (
          <div key={r}>
            {row.map(([k, wide], i) => {
              const down = isMod(k) ? mods.includes(k) : k === main;
              const can = isMod(k) || FREE_KEYS.has(k);
              const use = can && !isMod(k) ? useOf(k) : undefined;
              return (
                <button
                  key={i}
                  type="button"
                  tabIndex={-1}
                  aria-hidden={!can || undefined}
                  disabled={!can}
                  aria-label={can ? `${spoken(k, mac)}${use ? `, ${use.label}` : ""}` : undefined}
                  aria-pressed={can ? down : undefined}
                  data-key={k}
                  data-extra={/^[^a-z0-9]$|^(tab|caps|backspace)$/.test(k) ? "" : undefined}
                  data-kind={isMod(k) ? "mod" : can ? "key" : "still"}
                  data-taken={use && !down ? "" : undefined}
                  data-clash={down && !isMod(k) && (asked || clash) ? "" : undefined}
                  className="moon-shortcut-key"
                  style={{ "--w": wide, "--d": Math.hypot(r - 4, i - 2) } as React.CSSProperties}
                  onPointerDown={(e) => e.preventDefault()}
                  onPointerEnter={(e) => e.pointerType !== "touch" && setOver(can && !isMod(k) ? k : null)}
                  onClick={() => {
                    field.current?.focus({ preventScroll: true });
                    tap(k);
                  }}
                >
                  <span>{glyph(k, mac)}</span>
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

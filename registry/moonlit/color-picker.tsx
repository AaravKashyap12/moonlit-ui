"use client";

import { Popover as BasePopover } from "@base-ui/react/popover";
import { Slider as BaseSlider } from "@base-ui/react/slider";
import { Check, ChevronDown, Copy, CornerDownLeft, Pipette, X } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { contrast, inGamut, maxChroma, nameOf, over, parseColor, peakOf, readable, sayColor, toHex, toRgb, type Oklch } from "./color-words";
import "./moonlit.css";
import "./color-picker.css";

/*
 * Colour picker, laid out like a book of paint chips.
 *
 * Each hue is a page: lightness goes up the side and strength goes across, in steps that are even to the eye
 * (OKLCH). A chip is there only if a screen can show that colour, so every page has its own outline, and
 * turning the hue turns the page. Press a chip for that chip, or drag for anything between them; the chips
 * nearest the marker shrink to make room for it.
 *
 * The field under it reads values and words. "a bit warmer", "too dark", "readable", "moss but lighter": a
 * hollow marker shows where that would be while it is typed, and Enter walks there. The words on the tray are
 * the same words, one press each.
 *
 * Turning the hue keeps the lightness, so words that could be read on the colour still can.
 */

const COLS = 14;
const ROWS = 10;
const TOP = 0.965;
const STEP = 0.087;
const HUES = 49;
const WALK = 820;

type Format = "hex" | "rgb" | "oklch";
/** `s` is its share, 0 to 1, of the strongest there is at that lightness and hue: it is what stays put as the hue turns. */
type Spot = { l: number; s: number; h: number; a: number };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const turn = (h: number) => ((h % 360) + 360) % 360;
const strength = (p: Spot) => p.s * maxChroma(p.l, p.h);
const colourOf = (p: Spot): Oklch => ({ l: p.l, c: strength(p), h: p.h, a: p.a });
function spotOf(o: Oklch, last?: Spot): Spot {
  const h = o.c < 0.002 && last ? last.h : o.h;
  const most = maxChroma(o.l, h);
  return { l: o.l, h, a: o.a, s: most < 0.004 ? (last?.s ?? 0) : clamp(o.c / most, 0, 1) };
}
const round = (v: number, n: number) => Number(v.toFixed(n));
export function formatColor(o: Oklch, format: Format) {
  if (format === "hex") return toHex(o);
  if (format === "rgb") return `rgb(${toRgb(o).join(" ")}${o.a < 1 ? ` / ${Math.round(o.a * 100)}%` : ""})`;
  return `oklch(${round(o.l, 3)} ${round(o.c, 3)} ${round(o.h, 1)}${o.a < 1 ? ` / ${Math.round(o.a * 100)}%` : ""})`;
}
const css = (l: number, c: number, h: number) => `oklch(${l.toFixed(3)} ${c.toFixed(4)} ${h.toFixed(1)})`;
const quiet = (k: number) => 1 - (1 - k) ** 4;

const white: Oklch = { l: 1, c: 0, h: 0, a: 1 };
const WORDS = ["Lighter", "Darker", "Warmer", "Cooler", "Softer", "Bolder"];

export type ColorPickerProps = {
  /** Any CSS colour: #hex, rgb(), hsl() or oklch(). */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** How the value is written when it is given back, and first shown. The person can change how it is shown. */
  format?: Format;
  /** What the colour will be read on, or what will be read on it. Contrast is counted against this. */
  against?: string;
  /** Adds a strip for how see-through it is. */
  opacity?: boolean;
  /** Your own colours, to pick in one press. */
  swatches?: string[];
  /** The words on the tray. Anything the field understands. */
  words?: string[];
  /** Leaves out the tray, for when it is already inside a panel. */
  bare?: boolean;
  className?: string;
  "aria-label"?: string;
};

export function ColorPicker({
  value,
  defaultValue = "#3e63dd",
  onValueChange,
  format = "hex",
  against = "#ffffff",
  opacity,
  swatches,
  words = WORDS,
  bare,
  className,
  "aria-label": label = "Colour",
}: ColorPickerProps) {
  const [target, setTarget] = useState<Spot>(() => spotOf(parseColor(value ?? defaultValue) ?? white));
  /** What is drawn: the target, or somewhere on the way to it. */
  const [shown, setShown] = useState(target);
  const [moving, setMoving] = useState<"drag" | "walk" | null>(null);
  const [said, setSaid] = useState("");
  /** A word just pressed, shown in the field for a moment: that is where words go. */
  const [told, setTold] = useState<{ word: string } | null>(null);
  useEffect(() => {
    if (!told) return;
    const t = setTimeout(() => setTold(null), 900);
    return () => clearTimeout(t);
  }, [told]);
  const sent = useRef(value ?? defaultValue);
  const walk = useRef(0);
  const at = useRef(shown);
  at.current = shown;

  const go = (to: Spot, how: "walk" | "now" = "now") => {
    cancelAnimationFrame(walk.current);
    setTarget(to);
    if (how === "now" || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setMoving((m) => (m === "walk" ? null : m));
      return setShown(to);
    }
    const from = at.current;
    const swing = turn(to.h - from.h + 180) - 180;
    const far = Math.abs(to.l - from.l) * 3 + Math.abs(to.s - from.s) + Math.abs(swing) / 90;
    const time = clamp(WALK * (0.6 + far * 0.4), 480, 1150);
    const t0 = performance.now();
    setMoving("walk");
    const step = (t: number) => {
      const k = quiet(clamp((t - t0) / time, 0, 1));
      if (k >= 0.9995) {
        setShown(to);
        return setMoving(null);
      }
      const mix = (a: number, b: number) => a + (b - a) * k;
      setShown({ l: mix(from.l, to.l), s: mix(from.s, to.s), h: turn(from.h + swing * k), a: mix(from.a, to.a) });
      walk.current = requestAnimationFrame(step);
    };
    walk.current = requestAnimationFrame(step);
  };
  useEffect(() => () => cancelAnimationFrame(walk.current), []);

  const set = (to: Spot, how?: "walk" | "now") => {
    go(to, how);
    const next = formatColor(colourOf(to), format);
    if (next === sent.current) return;
    sent.current = next;
    onValueChange?.(next);
  };

  // a new value from outside: walk to it, unless it is only our own coming back
  useEffect(() => {
    if (value === undefined || value === sent.current) return;
    sent.current = value;
    const read = parseColor(value);
    if (read) go(spotOf(read, at.current), "walk");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const paper = useMemo(() => parseColor(against) ?? white, [against]);
  const now = colourOf(shown);
  const final = colourOf(target);
  const [ghost, setGhost] = useState<Oklch | null>(null);

  const say = (text: string) => {
    const read = sayColor(text, final, paper);
    if (!read) return false;
    const to = spotOf(opacity ? read : { ...read, a: 1 }, target);
    set(to, "walk");
    setSaid(`${text}. ${nameOf(colourOf(to))}, ${toHex(colourOf(to))}`);
    return true;
  };

  return (
    <div role="group" aria-label={label} data-slot="moon-color" data-bare={bare ? "" : undefined} data-moving={moving ?? undefined} className={cn("moon-color", className)}>
      <div className="moon-color-panel">
        <Page shown={shown} ghost={ghost} paper={paper} onGrab={() => setMoving("drag")} onDrop={() => setMoving(null)} onMove={set} target={target} onFix={() => say("Readable")} />
        <Hue value={shown.h} ghost={ghost && ghost.c > 0.01 ? ghost.h : null} onChange={(h) => set({ ...target, h })} />
        {opacity && <Opacity colour={now} onChange={(a) => set({ ...target, a })} />}
        <Say colour={final} startFormat={format} told={told?.word ?? null} read={(t, soFar) => sayColor(t, final, paper, soFar)} say={say} onGhost={setGhost} onPick={(hex) => set(spotOf(parseColor(hex) ?? final, target), "walk")} />
        {swatches && swatches.length > 0 && (
          <div role="group" aria-label="Your colours" className="moon-color-swatches">
            {swatches.map((s) => {
              const read = parseColor(s);
              if (!read) return null;
              const on = toHex(read) === toHex(final);
              return (
                <button key={s} type="button" aria-label={`${nameOf(read)}, ${s}`} aria-pressed={on} className="moon-color-swatch moon-target" style={{ "--c": s } as React.CSSProperties} onClick={() => set(spotOf(read, target), "walk")} />
              );
            })}
          </div>
        )}
      </div>
      {words.length > 0 && (
        <div role="group" aria-label="Change it a little" className="moon-color-words">
          {words.map((w) => (
            <button key={w} type="button" className="moon-color-word" onClick={() => say(w) && setTold({ word: w.toLowerCase() })}>
              {w}
            </button>
          ))}
        </div>
      )}
      <span className="sr-only" aria-live="polite">
        {said}
      </span>
    </div>
  );
}

/* ---- the page of chips */

/** Where a colour lies on its page, in chips from the top left. */
function lie(o: Pick<Oklch, "l" | "c" | "h">, per: number) {
  return { x: clamp(o.c / per, 0, COLS - 1), y: clamp((TOP - o.l) / STEP, -0.4, ROWS - 0.6) };
}
/** Strength per chip: the strongest of this hue reaches the last column. */
const perChip = (h: number) => peakOf(h).c / (COLS - 1.15);
/** The same, eased between whole degrees, so that nothing twitches as the page turns. */
function per(h: number) {
  const f = turn(h);
  const k = f - Math.floor(f);
  return perChip(Math.floor(f)) * (1 - k) + perChip(Math.floor(f) + 1) * k;
}

function Page({
  shown,
  target,
  ghost,
  paper,
  onGrab,
  onDrop,
  onMove,
  onFix,
}: {
  shown: Spot;
  target: Spot;
  ghost: Oklch | null;
  paper: Oklch;
  onGrab: () => void;
  onDrop: () => void;
  onMove: (to: Spot, how?: "walk" | "now") => void;
  onFix: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const up = useRef<HTMLInputElement>(null);
  const across = useRef<HTMLInputElement>(null);
  const held = useRef<{ dx: number; dy: number; moved: boolean; x: number; y: number } | null>(null);
  const p = per(shown.h);
  const now = colourOf(shown);
  const spot = lie(now, p);
  const chips = [];
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) {
      const l = TOP - r * STEP;
      const here = c === 0 || inGamut(l, c * p * 0.985, shown.h);
      // just small enough to stay clear of the marker
      const size = here ? clamp((Math.max(Math.abs(c - spot.x), Math.abs(r - spot.y)) - 0.69) / 0.43, 0, 1) : 0;
      chips.push(<i key={`${r}-${c}`} style={{ background: css(l, c * p, shown.h), scale: size === 1 ? undefined : size < 0.26 ? 0 : size.toFixed(3) }} />);
    }

  /** The colour at a place on the page. Beyond the edge of the chips is the edge. */
  const take = (x: number, y: number): Spot => {
    const l = clamp(TOP - y * STEP, 0, 1);
    const most = maxChroma(l, target.h);
    const c = Math.max(0, x) * per(target.h);
    return { ...target, l, s: most < 0.002 ? target.s : clamp(c / most, 0, 1) };
  };
  const spotAt = (e: React.PointerEvent) => {
    const b = box.current!.getBoundingClientRect();
    return { x: ((e.clientX - b.left) / b.width) * COLS - 0.5, y: ((e.clientY - b.top) / b.height) * ROWS - 0.5 };
  };
  const nudge = (dl: number, ds: number) => onMove(take(clamp(lie(colourOf(target), per(target.h)).x + ds, 0, COLS), (TOP - target.l) / STEP - dl));

  const solid: Oklch = { ...now, a: 1 };
  const ratio = contrast(over(now, paper), paper);
  const clear = ratio >= 4.5;
  const paperName = paper.l > 0.995 ? "white" : paper.l < 0.005 ? "black" : nameOf(paper).toLowerCase();
  const said = `${nameOf(solid)}, ${toHex(solid)}`;
  const hollow = ghost && lie(ghost, per(ghost.c > 0.01 ? ghost.h : shown.h));

  return (
    <div
      ref={box}
      dir="ltr"
      data-slot="moon-color-page"
      className="moon-color-page"
      style={{ "--cols": COLS, "--rows": ROWS } as React.CSSProperties}
      onPointerDown={(e) => {
        if (e.button !== 0 || (e.target as Element).closest("button")) return;
        e.preventDefault();
        e.currentTarget.dataset.hand = "";
        up.current?.focus({ preventScroll: true });
        e.currentTarget.setPointerCapture(e.pointerId);
        const q = spotAt(e);
        const near = Math.hypot(q.x - spot.x, q.y - spot.y) < 0.8;
        onGrab();
        if (near) held.current = { dx: spot.x - q.x, dy: spot.y - q.y, moved: false, x: e.clientX, y: e.clientY };
        else {
          // the chip that was pressed, or the nearest there is in that row
          const y = clamp(Math.round(q.y), 0, ROWS - 1);
          let x = clamp(Math.round(q.x), 0, COLS - 1);
          while (x > 0 && !inGamut(TOP - y * STEP, x * per(target.h) * 0.985, target.h)) x--;
          held.current = { dx: x - q.x, dy: y - q.y, moved: false, x: e.clientX, y: e.clientY };
          onMove(take(x, y), "walk");
        }
      }}
      onPointerMove={(e) => {
        const h = held.current;
        if (!h) return;
        if (!e.buttons) return void ((held.current = null), onDrop());
        if (!h.moved && Math.hypot(e.clientX - h.x, e.clientY - h.y) < 4) return;
        h.moved = true;
        const q = spotAt(e);
        // the grip slides to the middle of the marker as it goes, so the marker is under the hand at the edges too
        h.dx *= 0.9;
        h.dy *= 0.9;
        onMove(take(q.x + h.dx, q.y + h.dy));
      }}
      onPointerUp={() => ((held.current = null), onDrop())}
      onPointerCancel={() => ((held.current = null), onDrop())}
      onKeyDown={(e) => {
        const far = e.shiftKey ? 0.2 : 1;
        const step = { ArrowUp: [far, 0], ArrowDown: [-far, 0], ArrowRight: [0, far], ArrowLeft: [0, -far] }[e.key];
        delete e.currentTarget.dataset.hand;
        if (!step) return;
        e.preventDefault();
        (step[0] ? up : across).current?.focus();
        nudge(step[0], step[1]);
      }}
    >
      <span aria-hidden className="moon-color-chips">
        {chips}
      </span>
      {hollow && (
        <i aria-hidden className="moon-color-ghost" style={{ "--x": hollow.x, "--y": hollow.y, "--c": css(ghost.l, ghost.c, ghost.h) } as React.CSSProperties} />
      )}
      <i aria-hidden data-slot="moon-color-marker" className="moon-color-marker" style={{ "--x": spot.x, "--y": spot.y, "--c": css(now.l, now.c, now.h) } as React.CSSProperties} />
      <input
        ref={up}
        type="range"
        className="moon-color-range"
        aria-label="Lightness"
        aria-valuetext={`${Math.round(target.l * 100)}%. ${said}`}
        min={0}
        max={100}
        value={Math.round(target.l * 100)}
        onChange={(e) => onMove({ ...target, l: Number(e.target.value) / 100 })}
      />
      <input
        ref={across}
        type="range"
        tabIndex={-1}
        className="moon-color-range"
        aria-label="Strength"
        aria-valuetext={`${Math.round(target.s * 100)}%. ${said}`}
        min={0}
        max={100}
        value={Math.round(target.s * 100)}
        onChange={(e) => onMove({ ...target, s: Number(e.target.value) / 100 })}
      />
      <div className="moon-color-note">
        <span className="moon-color-name">{nameOf(solid)}</span>
        {clear ? (
          <span className="moon-color-ratio">
            <Check aria-hidden />
            {ratio.toFixed(1)} on {paperName}
          </span>
        ) : (
          <button type="button" className="moon-color-ratio moon-target" data-faint="" onClick={onFix} aria-label={`${ratio.toFixed(1)} on ${paperName} is hard to read. Make it readable`}>
            {ratio.toFixed(1)} on {paperName}
          </button>
        )}
      </div>
    </div>
  );
}

/* ---- the hue, and how see-through */

const bars = Array.from({ length: HUES }, (_, i) => (i / (HUES - 1)) * 360);

function Hue({ value, ghost, onChange }: { value: number; ghost: number | null; onChange: (h: number) => void }) {
  const at = (value / 360) * (HUES - 1);
  return (
    <BaseSlider.Root dir="ltr" data-slot="moon-color-hue" className="moon-color-hue" min={0} max={360} step={1} largeStep={15} value={value} onValueChange={(v) => onChange(v as number)} thumbAlignment="center">
      <BaseSlider.Control className="moon-color-strip">
        <BaseSlider.Track className="moon-color-bars">
          {bars.map((h, i) => (
            <i key={i} aria-hidden style={{ background: css(0.72, 0.16, h), scale: `1 ${(1 + 0.75 * Math.exp(-((i - at) ** 2) / 5)).toFixed(3)}` }} />
          ))}
          {ghost !== null && <i aria-hidden className="moon-color-hue-ghost" style={{ insetInlineStart: `${(ghost / 360) * 100}%` }} />}
          <BaseSlider.Thumb aria-label="Hue" getAriaValueText={(_, v) => `${Math.round(v)}°`} className="moon-color-thumb" style={{ "--c": css(0.68, 0.19, value) } as React.CSSProperties} />
        </BaseSlider.Track>
      </BaseSlider.Control>
    </BaseSlider.Root>
  );
}

function Opacity({ colour, onChange }: { colour: Oklch; onChange: (a: number) => void }) {
  return (
    <BaseSlider.Root dir="ltr" data-slot="moon-color-opacity" min={0} max={100} step={1} value={Math.round(colour.a * 100)} onValueChange={(v) => onChange((v as number) / 100)} thumbAlignment="center">
      <BaseSlider.Control className="moon-color-strip">
        <BaseSlider.Track className="moon-color-clear" style={{ "--c": css(colour.l, colour.c, colour.h) } as React.CSSProperties}>
          <BaseSlider.Thumb aria-label="Opacity" getAriaValueText={(_, v) => `${v}%`} className="moon-color-thumb" style={{ "--c": css(colour.l, colour.c, colour.h) } as React.CSSProperties} />
        </BaseSlider.Track>
      </BaseSlider.Control>
    </BaseSlider.Root>
  );
}

/* ---- the field that takes values and words */

type Dropper = { open: () => Promise<{ sRGBHex: string }> };

function Say({
  colour,
  startFormat,
  told,
  read,
  say,
  onGhost,
  onPick,
}: {
  colour: Oklch;
  startFormat: Format;
  told: string | null;
  read: (text: string, soFar?: boolean) => Oklch | null;
  say: (text: string) => boolean;
  onGhost: (o: Oklch | null) => void;
  onPick: (hex: string) => void;
}) {
  const [format, setFormat] = useState<Format>(startFormat);
  const [text, setText] = useState<string | null>(null);
  const [lost, setLost] = useState(false);
  const [copied, setCopied] = useState<"yes" | "no" | null>(null);
  const [dropper, setDropper] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const note = useId();
  const own = formatColor(colour, format);
  const typed = text !== null && text.trim() !== "" && text !== own;
  const guess = typed ? read(text, true) : null;
  const whole = typed && !!read(text);

  useEffect(() => setDropper("EyeDropper" in window), []);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(null), 1600);
    return () => clearTimeout(t);
  }, [copied]);

  const type = (t: string) => {
    setText(t);
    setLost(false);
    onGhost(t.trim() && t !== own ? read(t, true) : null);
  };
  const done = () => {
    setText(null);
    setLost(false);
    onGhost(null);
  };
  /** The value selected once more, ready to be typed over; unless the person has gone elsewhere. */
  const again = () => requestAnimationFrame(() => document.activeElement === input.current && input.current?.select());
  const next: Record<Format, Format> = { hex: "rgb", rgb: "oklch", oklch: "hex" };

  return (
    <div className="moon-color-say" data-lost={lost ? "" : undefined}>
      <i aria-hidden className="moon-color-now" style={{ "--c": guess ? css(guess.l, guess.c, guess.h) : css(colour.l, colour.c, colour.h), "--a": guess ? 1 : colour.a } as React.CSSProperties} />
      <input
        ref={input}
        type="text"
        dir="auto"
        aria-label="Colour, as a value or in words"
        aria-describedby={lost ? note : undefined}
        aria-invalid={lost || undefined}
        spellCheck={false}
        autoCapitalize="off"
        autoComplete="off"
        placeholder="a bit warmer"
        value={text ?? told ?? own}
        data-told={text === null && told ? "" : undefined}
        onFocus={(e) => e.currentTarget.select()}
        onChange={(e) => type(e.target.value)}
        onBlur={() => {
          // a value typed in full is meant; words are only meant once Enter is pressed
          if (typed && parseColor(text)) say(text);
          done();
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape" && text !== null) {
            e.stopPropagation();
            done();
            again();
          }
          if (e.key !== "Enter" || !typed) return;
          e.preventDefault();
          if (!say(text)) return setLost(true);
          done();
          again();
        }}
      />
      {typed ? (
        <span id={note} className="moon-color-hint">
          {lost ? "Try “darker”" : whole ? <CornerDownLeft aria-label="Enter to use it" /> : null}
        </span>
      ) : (
        <>
          <button type="button" className="moon-color-format moon-target" aria-label={`Shown as ${format}. Change to ${next[format]}`} onClick={() => setFormat(next[format])}>
            {format}
          </button>
          <button
            type="button"
            className="moon-color-tool moon-target"
            aria-label={copied === "yes" ? "Copied" : copied === "no" ? "Couldn’t copy. Select it and copy it by hand" : "Copy"}
            data-done={copied ?? undefined}
            // the browser may say no, or have no clipboard at all
            onClick={() => Promise.resolve().then(() => navigator.clipboard.writeText(own)).then(() => setCopied("yes"), () => setCopied("no"))}
          >
            {copied === "yes" ? <Check strokeWidth={2.6} /> : copied === "no" ? <X strokeWidth={2.6} /> : <Copy />}
          </button>
          {dropper && (
            <button
              type="button"
              className="moon-color-tool moon-target"
              aria-label="Pick a colour from the screen"
              onClick={() =>
                new (window as unknown as { EyeDropper: new () => Dropper }).EyeDropper().open().then(
                  (r) => onPick(r.sRGBHex),
                  () => {},
                )
              }
            >
              <Pipette />
            </button>
          )}
        </>
      )}
    </div>
  );
}

/* ---- as a field in a form */

export type ColorFieldProps = Omit<ColorPickerProps, "bare" | "className"> & {
  /** Adds the value to a form. */
  name?: string;
  disabled?: boolean;
  /** Open as the page arrives. It leaves the keyboard where it was. */
  defaultOpen?: boolean;
  id?: string;
  className?: string;
  "aria-labelledby"?: string;
};

/** The picker behind a button that shows the colour, its name and its value. */
export function ColorField({ value, defaultValue = "#3e63dd", onValueChange, name, disabled, defaultOpen, id, className, "aria-label": label, "aria-labelledby": labelledby, ...props }: ColorFieldProps) {
  const [own, setOwn] = useState(value ?? defaultValue);
  const shown = value ?? own;
  const read = parseColor(shown) ?? white;
  const words = useId();
  const [arrived, setArrived] = useState(!!defaultOpen);
  return (
    <BasePopover.Root defaultOpen={defaultOpen} onOpenChange={() => setArrived(false)}>
      <BasePopover.Trigger id={id} disabled={disabled} data-slot="moon-color-field" className={cn("moon-color-field", className)} aria-labelledby={labelledby ? `${labelledby} ${words}` : undefined} aria-label={label && !labelledby ? `${label}: ${nameOf(read)}, ${shown}` : undefined}>
        <i aria-hidden className="moon-color-now" style={{ "--c": css(read.l, read.c, read.h), "--a": read.a } as React.CSSProperties} />
        <span id={words} className="moon-color-field-words">
          {nameOf(read)}
          <bdi dir="ltr">{shown}</bdi>
        </span>
        <ChevronDown aria-hidden />
      </BasePopover.Trigger>
      {name && <input type="hidden" name={name} value={shown} disabled={disabled} />}
      <BasePopover.Portal>
        <BasePopover.Positioner side="bottom" align="start" sideOffset={8} collisionPadding={8} className="moon-color-positioner">
          <BasePopover.Popup data-slot="moon-color-popup" className="moon-color-popup" initialFocus={arrived ? false : undefined} aria-label={label ?? "Colour"}>
            <ColorPicker
              {...props}
              aria-label={label ?? "Colour"}
              value={shown}
              onValueChange={(v) => {
                setOwn(v);
                onValueChange?.(v);
              }}
            />
          </BasePopover.Popup>
        </BasePopover.Positioner>
      </BasePopover.Portal>
    </BasePopover.Root>
  );
}

export { contrast, nameOf, parseColor, readable, sayColor, toHex };

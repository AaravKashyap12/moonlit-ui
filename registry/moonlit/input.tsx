"use client";

import { Input as BaseInput } from "@base-ui/react/input";
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./field.css";

/*
 * A line on a printed form.
 *
 * The field is a faint tinted sheet sitting on a baseline rule. Focus inks
 * the rule to 2 px, spreading out from the point you clicked (from the start
 * edge for keyboard focus). When the value is invalid a red-pencil wave is
 * drawn under the typed text only, measured with a mirror span in the same
 * font. The label and hint never move.
 */

const GroupContext = createContext(false);

/** Handlers that set where the focus rule spreads from. */
function useRuleOrigin() {
  const lastPointer = useRef(0);
  const onPointerDown = useCallback((e: React.PointerEvent<HTMLElement>) => {
    const frame = e.currentTarget;
    const r = frame.getBoundingClientRect();
    frame.style.setProperty("--rule-origin", `${Math.round(e.clientX - r.left)}px`);
    lastPointer.current = performance.now();
  }, []);
  const onFocus = useCallback((e: React.FocusEvent<HTMLElement>) => {
    // keyboard or programmatic focus: spread from the start edge
    if (performance.now() - lastPointer.current < 600) return;
    const frame = e.currentTarget;
    frame.style.setProperty("--rule-origin", getComputedStyle(frame).direction === "rtl" ? "100%" : "0%");
  }, []);
  return { onPointerDown, onFocus };
}

function useMergedRef<T>(own: React.RefObject<T | null>, ref: React.Ref<T> | undefined) {
  return useCallback(
    (node: T | null) => {
      own.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) (ref as React.RefObject<T | null>).current = node;
    },
    [own, ref],
  );
}

/** A hand-drawn wave, `w` px long. Peaks vary a little so it reads as pencil, not a pattern. */
function wavePath(w: number) {
  const half = 2.6;
  let d = "M0 2.5";
  for (let x = 0, i = 0; x < w; x += half, i++) {
    const amp = 2.3 + Math.sin(i * 1.7) * 0.35;
    d += ` q${half / 2} ${i % 2 ? amp : -amp} ${half} 0`;
  }
  return d;
}

type Geometry = { left: number; clip: number; text: number; scroll: number };

/** The proofreader's wave under the typed text. Decorative; the error sentence carries the meaning. */
function ProofMark({ input, text, invalid }: { input: React.RefObject<HTMLInputElement | null>; text: string; invalid: boolean }) {
  const mirror = useRef<HTMLSpanElement>(null);
  const [geo, setGeo] = useState<Geometry | null>(null);
  const [draw, setDraw] = useState(0);
  const was = useRef(invalid);
  const live = useRef(invalid);
  live.current = invalid;

  // a fresh stroke each time the field becomes invalid
  useEffect(() => {
    if (invalid && !was.current) setDraw((n) => n + 1);
    was.current = invalid;
  }, [invalid]);

  const measure = useCallback(() => {
    const el = input.current;
    const m = mirror.current;
    if (!el || !m || !live.current) return;
    const cs = getComputedStyle(el);
    const pl = parseFloat(cs.paddingLeft);
    const pr = parseFloat(cs.paddingRight);
    const clip = el.clientWidth - pl - pr;
    const textW = m.offsetWidth;
    const align = cs.textAlign;
    const offset = align === "right" || align === "end" ? Math.max(0, clip - textW) : align === "center" ? Math.max(0, (clip - textW) / 2) : 0;
    setGeo({ left: el.offsetLeft + pl + offset, clip: clip - offset, text: textW, scroll: el.scrollLeft });
  }, [input]);

  useLayoutEffect(measure, [measure, text, invalid]);

  useEffect(() => {
    const el = input.current;
    if (!el) return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    el.addEventListener("scroll", measure);
    return () => {
      ro.disconnect();
      el.removeEventListener("scroll", measure);
    };
  }, [input, measure]);

  const shown = invalid && text.length > 0 && !!geo && geo.text > 0;

  return (
    <>
      <span ref={mirror} aria-hidden data-slot="moon-input-mirror" className="pointer-events-none invisible absolute top-0 left-0 whitespace-pre">
        {text}
      </span>
      {geo && geo.text > 0 && (
        <span
          aria-hidden
          data-slot="moon-input-proof-mark"
          data-shown={shown ? "" : undefined}
          className="pointer-events-none absolute top-[calc(50%+7px)] h-[5px] overflow-hidden"
          style={{ left: geo.left, width: Math.max(0, geo.clip) }}
        >
          <svg width={geo.text + 2} height="5" className="block text-destructive" style={{ transform: `translateX(${-geo.scroll}px)` }}>
            <path key={draw} d={wavePath(geo.text + 2)} pathLength={1} />
          </svg>
        </span>
      )}
    </>
  );
}

export type InputProps = Omit<React.ComponentProps<typeof BaseInput>, "className"> & {
  /** Classes for the visible frame (size, width, type). */
  className?: string;
  /** Classes for the inner `<input>` element. */
  inputClassName?: string;
};

/**
 * Text input on a baseline rule. Focus inks the rule to 2 px from the point
 * you clicked; an invalid value gets a red-pencil wave under the typed text.
 * Use inside `Field` so the label, hint and error are wired up, or pass
 * `aria-invalid` and `aria-describedby` yourself.
 */
export function Input({ className, inputClassName, ref, ...props }: InputProps) {
  const grouped = useContext(GroupContext);
  const inputRef = useRef<HTMLInputElement>(null);
  const merged = useMergedRef<HTMLInputElement>(inputRef, ref as React.Ref<HTMLInputElement> | undefined);
  const origin = useRuleOrigin();
  const [typed, setTyped] = useState(() => String(props.value ?? props.defaultValue ?? ""));
  const [invalid, setInvalid] = useState(false);
  const text = props.value !== undefined ? String(props.value) : typed;
  // A controlled input already knows its text from props. Reading it from the
  // native input event as well re-renders before React's onChange runs, which
  // restores the old value and drops the keystroke, so only track it when uncontrolled.
  const controlled = useRef(props.value !== undefined);
  controlled.current = props.value !== undefined;
  const masked = props.type === "password" ? "•".repeat(text.length) : text;

  useLayoutEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    const read = () => setInvalid(el.getAttribute("aria-invalid") === "true");
    const sync = () => {
      if (!controlled.current) setTyped(el.value);
    };
    read();
    sync();
    const mo = new MutationObserver(read);
    mo.observe(el, { attributes: true, attributeFilter: ["aria-invalid"] });
    el.addEventListener("input", sync);
    return () => {
      mo.disconnect();
      el.removeEventListener("input", sync);
    };
  }, []);

  const control = (
    <BaseInput
      ref={merged}
      data-slot="moon-input-control"
      className={cn(
        "h-full w-full min-w-0 flex-1 bg-transparent px-3 text-inherit outline-none",
        "disabled:cursor-not-allowed",
        "file:mr-3 file:border-0 file:bg-transparent file:text-sm file:font-medium",
        grouped && "px-2.5",
        inputClassName,
      )}
      {...props}
    />
  );

  if (grouped)
    return (
      <span data-slot="moon-input" className={cn("relative flex h-full min-w-0 flex-1 items-center", className)}>
        {control}
        <ProofMark input={inputRef} text={masked} invalid={invalid} />
      </span>
    );

  return (
    <span data-slot="moon-input" className={cn("moon-proof-field h-9 pointer-coarse:h-11", className)} {...origin}>
      {control}
      <ProofMark input={inputRef} text={masked} invalid={invalid} />
      <span aria-hidden data-slot="moon-input-rule" />
    </span>
  );
}

/** Multi-line text on the same baseline rule. Errors show the rule in red and the note below. */
export function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  const origin = useRuleOrigin();
  return (
    <span data-slot="moon-textarea-frame" className={cn("moon-proof-field min-h-20 items-stretch", className)} {...origin}>
      {/* the field's own control, drawn as a textarea, so its label, note and error are said with it */}
      <BaseInput
        data-slot="moon-textarea"
        className="field-sizing-content min-h-20 w-full resize-y bg-transparent px-3 py-2 text-inherit outline-none disabled:cursor-not-allowed"
        render={<textarea />}
        {...(props as unknown as React.ComponentProps<typeof BaseInput>)}
      />
      <span aria-hidden data-slot="moon-input-rule" />
    </span>
  );
}

/** An input with joined prefix, suffix or button on one rule. The rule follows the inner input's focus. */
export function InputGroup({ className, children, ...props }: React.ComponentProps<"div">) {
  const origin = useRuleOrigin();
  return (
    <div
      data-slot="moon-input-group"
      className={cn("moon-proof-field h-9 pointer-coarse:h-11", className)}
      {...props}
      onPointerDown={(e) => {
        origin.onPointerDown(e);
        props.onPointerDown?.(e);
      }}
      onFocus={(e) => {
        origin.onFocus(e);
        props.onFocus?.(e);
      }}
    >
      <GroupContext.Provider value={true}>{children}</GroupContext.Provider>
      <span aria-hidden data-slot="moon-input-rule" />
    </div>
  );
}

/** Text or an icon set inside an InputGroup, before or after the input. */
export function InputAddon({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="moon-input-addon"
      className={cn(
        "flex h-full shrink-0 items-center gap-1 px-3 text-sm text-muted-foreground pointer-coarse:text-base [&:has(~[data-slot=moon-input])]:pr-0 [[data-slot=moon-input]~&]:pl-0 [&_svg]:size-4",
        className,
      )}
      {...props}
    />
  );
}

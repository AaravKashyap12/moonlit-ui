"use client";

import { createContext, useContext, useLayoutEffect, useRef, useState } from "react";
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";
import { Radio as BaseRadio } from "@base-ui/react/radio";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./radio-group.css";

/*
 * Radio: one dot, several holes.
 *
 * There is only one dot, so choosing something else means it has to go there:
 * it lifts out of one ring, travels, and drops into the next. That is what a
 * set of radios means, and nothing else on the page has to say it. Between
 * rings one above the other it goes straight; side by side, it hops over the
 * words between. A choice made on the way turns it back from where it is.
 *
 * A choice may need one more answer (which day? what amount?). RadioDetail
 * holds it: its line opens under the option it belongs to, and closes again.
 *
 * The ring gives under the finger on pointerdown. Nothing plays on first
 * render, and under reduced motion the dot only fades.
 */

const ValueContext = createContext<unknown>(undefined);

/** Moves the one dot. Watches which ring is checked, so it is right however the value was changed. */
function useOneDot(root: React.RefObject<HTMLDivElement | null>) {
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const dotOf = (r: Element | null | undefined) => r?.querySelector<HTMLElement>("[data-slot='moon-radio-dot']") ?? null;
    const checked = () => el.querySelector("[role='radio'][data-checked]");
    let last = checked();
    let keys = false;
    const onKey = () => (keys = true);
    const onPointer = () => (keys = false);
    let frame = 0;
    let land = () => {};
    const middle = (e: Element) => {
      const r = e.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width };
    };
    const watch = new MutationObserver(() => {
      const next = checked() as HTMLElement | null;
      if (next === last) return;
      const left = last as HTMLElement | null;
      const from = dotOf(left);
      last = next;
      // where the dot is this instant, even in mid-air
      const now = from && middle(from);
      cancelAnimationFrame(frame);
      land();
      const dot = dotOf(next);
      const ring = dot?.parentElement;
      const old = from?.parentElement;
      if (!now?.w || !dot || !ring || !old || !next || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const was = middle(old);
      const off = { x: now.x - was.x, y: now.y - was.y };
      const scale = ring.getBoundingClientRect().width / ring.offsetWidth || 1;
      const far = Math.hypot(middle(ring).x - now.x, middle(ring).y - now.y) / scale;
      if (far < 1) return;
      const time = (keys ? 300 : 480) + Math.min(90, far * 0.4);
      // it stretches a little the way it is going, and is round again before it lands
      const pull = Math.min(0.6, far / 150);
      const start = performance.now();
      next.dataset.carrying = "";
      land = () => {
        delete next.dataset.carrying;
        dot.style.translate = dot.style.scale = "";
        land = () => {};
      };
      // the rows may be opening and closing as it goes, so both holes are looked at in every frame
      const step = (t: number) => {
        const u = Math.min(1, Math.max(0, t - start) / time);
        if (u === 1) return land();
        const e = 1 - (1 - u) ** 2;
        const k = e * e * (3 - 2 * e);
        const a = middle(old);
        const b = middle(ring);
        const gone = { x: a.x + off.x - b.x, y: a.y + off.y - b.y };
        const flat = Math.abs(gone.x) > Math.abs(gone.y);
        const arc = Math.sin(Math.PI * k);
        dot.style.translate = `${(gone.x * (1 - k)) / scale}px ${(gone.y * (1 - k)) / scale - (flat ? Math.min(22, 10 + far * 0.06) * arc : 0)}px`;
        dot.style.scale = flat ? `${1 + pull * arc} ${1 - pull * arc * 0.35}` : `${1 - pull * arc * 0.35} ${1 + pull * arc}`;
        frame = requestAnimationFrame(step);
      };
      step(start);
    });
    watch.observe(el, { subtree: true, attributes: true, attributeFilter: ["data-checked"] });
    el.addEventListener("keydown", onKey, true);
    el.addEventListener("pointerdown", onPointer, true);
    return () => {
      watch.disconnect();
      cancelAnimationFrame(frame);
      land();
      el.removeEventListener("keydown", onKey, true);
      el.removeEventListener("pointerdown", onPointer, true);
    };
  }, [root]);
}

/** A set of radios. Arrow keys move and choose at once; Tab leaves the group. */
export function RadioGroup({ className, ref, onValueChange, ...props }: Omit<React.ComponentProps<typeof BaseRadioGroup>, "className"> & { className?: string }) {
  const own = useRef<HTMLDivElement | null>(null);
  const [value, setValue] = useState<unknown>(props.defaultValue);
  useOneDot(own);
  return (
    <ValueContext value={props.value !== undefined ? props.value : value}>
      <BaseRadioGroup
        ref={(el: HTMLDivElement | null) => {
          own.current = el;
          if (typeof ref === "function") return ref(el);
          if (ref) ref.current = el;
        }}
        data-slot="moon-radio-group"
        className={cn("grid gap-3", className)}
        onValueChange={(v, details) => {
          onValueChange?.(v, details);
          if (!details.isCanceled) setValue(v);
        }}
        {...props}
      />
    </ValueContext>
  );
}

/**
 * The one more thing an option needs to know. Put it after its radio, with the same value: it opens while that
 * option is chosen. What is in it is kept, so a change of mind loses nothing.
 */
export function RadioDetail({ value, className, children, ...props }: React.ComponentProps<"div"> & { value: unknown }) {
  const open = useContext(ValueContext) === value;
  return (
    <div
      data-slot="moon-radio-detail"
      data-open={open || undefined}
      inert={!open}
      className="moon-radio-detail"
      // the arrow keys belong to what is in here, not to the radios
      onKeyDown={(e) => e.stopPropagation()}
      {...props}
    >
      <div className="min-h-0 overflow-hidden">
        <div className={cn("pt-3", className)}>{children}</div>
      </div>
    </div>
  );
}

const ring = [
  "moon-punch-ring moon-target peer relative flex size-[18px] shrink-0 items-center justify-center rounded-full bg-card outline-none",
  "focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring",
  "data-disabled:cursor-not-allowed data-disabled:opacity-45",
];

type RadioProps = Omit<React.ComponentProps<typeof BaseRadio.Root>, "className"> & { className?: string };

/** The ink dot. Decorative; the radio's checked state carries the meaning. */
function Dot() {
  return <span aria-hidden data-slot="moon-radio-dot" className="moon-punch-dot" />;
}

/**
 * A radio whose dot seats when chosen, like a punch. Arrow keys choose at once; the dot is readable within
 * 80 ms, so repeated use never waits for it.
 */
export function Radio({ className, ...props }: RadioProps) {
  return (
    <BaseRadio.Root data-slot="moon-radio" className={cn(ring, className)} {...props}>
      <Dot />
    </BaseRadio.Root>
  );
}

/** A radio presented as a selectable card. Put a title and description inside. */
export function RadioCard({ className, children, ...props }: RadioProps) {
  return (
    <BaseRadio.Root
      data-slot="moon-radio-card"
      className={cn(
        "moon-punch-card group relative flex w-full items-start gap-3 rounded-[12px] bg-card p-4 text-left outline-none",
        "focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring",
        "data-disabled:cursor-not-allowed data-disabled:opacity-50",
        className,
      )}
      {...props}
    >
      <span
        aria-hidden
        className="moon-punch-ring relative mt-0.5 flex size-[18px] shrink-0 items-center justify-center rounded-full bg-card"
      >
        <Dot />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">{children}</span>
    </BaseRadio.Root>
  );
}

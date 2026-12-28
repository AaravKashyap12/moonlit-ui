"use client";

import { Checkbox as BaseCheckbox } from "@base-ui/react/checkbox";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./checkbox.css";

type Pt = [number, number];

/**
 * A pen stroke as a filled outline: a polyline whose width changes at each
 * point, so the long stroke can thin out as the pen lifts.
 */
function taper(points: Pt[], widths: number[]) {
  const left: Pt[] = [];
  const right: Pt[] = [];
  const normal = (a: Pt, b: Pt): Pt => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [-(b[1] - a[1]) / len, (b[0] - a[0]) / len];
  };
  points.forEach((p, i) => {
    const n1 = normal(points[Math.max(0, i - 1)], points[Math.max(1, i)]);
    const n2 = normal(points[Math.min(i, points.length - 2)], points[Math.min(points.length - 1, i + 1)]);
    // mitred: average the two segment normals and stretch so the width holds at the elbow
    let nx = n1[0] + n2[0];
    let ny = n1[1] + n2[1];
    const len = Math.hypot(nx, ny) || 1;
    nx /= len;
    ny /= len;
    const h = widths[i] / 2 / Math.max(0.5, nx * n1[0] + ny * n1[1]);
    left.push([p[0] + nx * h, p[1] + ny * h]);
    right.push([p[0] - nx * h, p[1] - ny * h]);
  });
  const f = (n: number) => n.toFixed(2);
  const end = widths[widths.length - 1] / 2;
  const start = widths[0] / 2;
  const out = left.map((p) => `${f(p[0])} ${f(p[1])}`).join(" L");
  const back = right
    .reverse()
    .map((p) => `${f(p[0])} ${f(p[1])}`)
    .join(" L");
  return `M${out} A${f(end)} ${f(end)} 0 0 0 ${back} A${f(start)} ${f(start)} 0 0 0 ${f(left[0][0])} ${f(left[0][1])}Z`;
}

/* the tick: a short stroke down to the elbow, then a long one up and out, thinning */
const TICK_LINE: Pt[] = [
  [4.1, 9.3],
  [7.3, 12.5],
  [14.9, 3.9],
];
const TICK = taper(TICK_LINE, [1.7, 2.15, 0.75]);
const TICK_PATH = `M${TICK_LINE.map((p) => p.join(" ")).join(" L")}`;
const DASH_LINE: Pt[] = [
  [4.6, 9.1],
  [13.4, 8.8],
];
const DASH = taper(DASH_LINE, [1.9, 1.3]);
const DASH_PATH = `M${DASH_LINE.map((p) => p.join(" ")).join(" L")}`;

type CheckboxProps = Omit<React.ComponentProps<typeof BaseCheckbox.Root>, "className"> & { className?: string };

/**
 * Checkbox with a ledger tick: a pen tick drawn as a short stroke and then a
 * long, tapering stroke from the elbow (360 ms). Supports `indeterminate`,
 * drawn as one short pen dash. Under reduced motion the mark appears at once.
 */
export function Checkbox({ className, ...props }: CheckboxProps) {
  const id = useId().replace(/:/g, "");
  return (
    <BaseCheckbox.Root
      data-slot="moon-checkbox"
      className={cn(
        "moon-ledger-check group/checkbox moon-target peer relative flex size-[18px] shrink-0 items-center justify-center rounded-[4px] bg-card text-foreground outline-none",
        "focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring",
        "data-disabled:cursor-not-allowed data-disabled:opacity-45",
        className,
      )}
      {...props}
    >
      <svg viewBox="0 0 18 18" aria-hidden className="pointer-events-none absolute inset-0 size-full overflow-visible">
        <mask id={`${id}-t`} maskUnits="userSpaceOnUse" x="0" y="0" width="18" height="18">
          <path d={TICK_PATH} pathLength={1} data-mark="tick" className="moon-ledger-pen" />
        </mask>
        <mask id={`${id}-d`} maskUnits="userSpaceOnUse" x="0" y="0" width="18" height="18">
          <path d={DASH_PATH} pathLength={1} data-mark="dash" className="moon-ledger-pen" />
        </mask>
        <path d={TICK} mask={`url(#${id}-t)`} data-glyph="tick" className="moon-ledger-ink" />
        <path d={DASH} mask={`url(#${id}-d)`} data-glyph="dash" className="moon-ledger-ink" />
      </svg>
    </BaseCheckbox.Root>
  );
}

/** Lines of text, as boxes relative to `container`. */
function useLineBoxes(container: React.RefObject<HTMLElement | null>, text: React.RefObject<HTMLElement | null>) {
  const [boxes, setBoxes] = useState<{ x: number; y: number; w: number; h: number }[]>([]);
  const measure = useCallback(() => {
    const c = container.current;
    const t = text.current;
    if (!c || !t) return;
    const base = c.getBoundingClientRect();
    setBoxes(
      Array.from(t.getClientRects())
        .filter((r) => r.width > 1)
        .map((r) => ({ x: r.left - base.left, y: r.top - base.top, w: r.width, h: r.height })),
    );
  }, [container, text]);
  useLayoutEffect(measure, [measure]);
  useEffect(() => {
    const c = container.current;
    if (!c) return;
    const ro = new ResizeObserver(measure);
    ro.observe(c);
    document.fonts?.ready.then(measure);
    return () => ro.disconnect();
  }, [container, measure]);
  return boxes;
}

/** A hand pen line through each line of the label, drawn left to right, one line after the other. */
function Strike({ container, text, done }: { container: React.RefObject<HTMLElement | null>; text: React.RefObject<HTMLElement | null>; done: boolean }) {
  const boxes = useLineBoxes(container, text);
  const total = boxes.reduce((s, b) => s + b.w, 0) || 1;
  let at = 0;
  return (
    <>
      {boxes.map((b, i) => {
        const w = b.w + 4;
        const share = b.w / total;
        const from = at;
        at += share;
        // a slight rise and a little wander, as a ruler-less pen line does
        const d = `M1 3.1 C${(w * 0.3).toFixed(1)} 2.6 ${(w * 0.62).toFixed(1)} 3.4 ${(w - 1).toFixed(1)} 2.4`;
        return (
          <svg
            key={i}
            aria-hidden
            data-slot="moon-checkbox-strike"
            data-done={done ? "" : undefined}
            width={w}
            height="6"
            className="pointer-events-none absolute overflow-visible text-foreground"
            style={{ left: b.x - 2, top: b.y + b.h * 0.56 - 3, ["--strike-share" as string]: share.toFixed(3), ["--strike-from" as string]: from.toFixed(3) }}
          >
            <path d={d} pathLength={1} />
          </svg>
        );
      })}
    </>
  );
}

type CheckboxItemProps = CheckboxProps & {
  /** `task` crosses the label out with a pen line when checked. */
  variant?: "default" | "task";
  /** Classes for the label text. */
  labelClassName?: string;
};

/**
 * A checkbox with its label. The `task` variant strikes the label through
 * with a hand pen line (640 ms, left to right) and keeps it readable.
 */
export function CheckboxItem({ variant = "default", children, className, labelClassName, onCheckedChange, ...props }: CheckboxItemProps) {
  const container = useRef<HTMLSpanElement>(null);
  const text = useRef<HTMLSpanElement>(null);
  const [own, setOwn] = useState(Boolean(props.defaultChecked));
  const checked = props.checked ?? own;
  return (
    <label data-slot="moon-checkbox-item" data-variant={variant} className={cn("flex items-start gap-2.5 text-sm text-foreground", props.disabled && "cursor-not-allowed", className)}>
      <span className="flex h-5 items-center">
        <Checkbox
          {...props}
          onCheckedChange={(value, details) => {
            setOwn(value);
            onCheckedChange?.(value, details);
          }}
        />
      </span>
      <span
        ref={container}
        data-slot="moon-checkbox-label"
        className={cn(
          "relative min-w-0",
          variant === "task" && "transition-colors duration-(--moon-tempo-leave) ease-(--moon-ease-quiet)",
          variant === "task" && checked && "text-muted-foreground",
          props.disabled && "opacity-45",
          labelClassName,
        )}
      >
        <span ref={text}>{children}</span>
        {variant === "task" && <Strike container={container} text={text} done={checked && !props.indeterminate} />}
      </span>
    </label>
  );
}

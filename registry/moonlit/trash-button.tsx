"use client";

import { useCallback, useRef, useState } from "react";
import { Button, type ButtonProps } from "./button";
import { useToast } from "./toast";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./trash-button.css";

/* ------------------------------------------------------------------ */
/* The bin. The lid is its own group so it can tip open on a hinge.    */

function BinIcon() {
  return (
    <svg
      data-slot="moon-bin-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      focusable="false"
      className="relative overflow-visible"
    >
      <g data-slot="moon-bin-lid">
        <path d="M3.75 6h16.5" />
        <path d="M9.25 6V4.6c0-.6.45-1.1 1.05-1.1h3.4c.6 0 1.05.5 1.05 1.1V6" />
      </g>
      <path d="M5.75 6l.9 12.9a2 2 0 0 0 2 1.85h6.7a2 2 0 0 0 2-1.85L18.25 6" />
      <path d="M10.25 10.25v6.25M13.75 10.25v6.25" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Motion. Web Animations, so one call can choreograph row, lid, slip. */

const EASE_OUT = "cubic-bezier(.22,1,.36,1)";
const EASE_IN = "cubic-bezier(.55,0,1,.45)";
const IN_OUT = "cubic-bezier(.65,0,.35,1)";
const QUIET = "cubic-bezier(.2,.8,.12,1)"; // --moon-ease-quiet
const LID_OPEN = 22;
const LID_SETTLE = 3.5;
const SLIP_TURN = 12;

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/** The library's soft spring (a linear() curve from the theme), or a plain settle where it isn't defined. */
const glide = () => getComputedStyle(document.documentElement).getPropertyValue("--moon-ease-glide").trim() || QUIET;

/** +1: the slip arrives from the left (a row). −1: from the right (a button's own label). */
type Dir = 1 | -1;

type Stage = { host: HTMLElement; lid: SVGGElement | null; size: number; end: () => void };

/**
 * Where the throw is drawn. Standalone, on the real icon. In a row, on a copy
 * floated over the icon, so the row can collapse without clipping the bin; the
 * next row's bin slides up underneath it and takes its place. The copy follows
 * the row every frame, so it stays put in a scrolling or re-centring layout.
 */
function stageOn(svg: SVGSVGElement, row: HTMLElement | null): Stage {
  const cs = getComputedStyle(svg);
  const size = parseFloat(cs.width) || 16;
  if (!row) {
    return { host: svg.parentElement as HTMLElement, lid: svg.querySelector("[data-slot=moon-bin-lid]"), size, end: () => {} };
  }
  const rect = svg.getBoundingClientRect();
  const anchor = row.getBoundingClientRect();
  const dx = rect.left - anchor.left;
  const dy = rect.top - anchor.top;
  const host = document.createElement("div");
  host.dataset.slot = "moon-bin-float";
  host.setAttribute("aria-hidden", "true");
  Object.assign(host.style, {
    position: "absolute",
    left: "0px",
    top: "0px",
    width: `${size}px`,
    height: `${size}px`,
    transformOrigin: "0 0",
    pointerEvents: "none",
    zIndex: "70",
    color: cs.color,
  });
  const scale = rect.width / size;
  let frame = 0;
  const place = () => {
    const r = row.getBoundingClientRect();
    host.style.transform = `translate(${r.left + dx + window.scrollX}px, ${r.top + dy + window.scrollY}px) scale(${scale})`;
    frame = requestAnimationFrame(place);
  };
  // Carry the local theme across, in case this part of the page has its own.
  for (const name of ["--card", "--moon-border-strong", "--muted-foreground", "--moon-scrim"]) {
    host.style.setProperty(name, cs.getPropertyValue(name));
  }
  const copy = svg.cloneNode(true) as SVGSVGElement;
  copy.style.cssText = `position:relative;display:block;width:${size}px;height:${size}px;visibility:visible`;
  // carry the hover peek across to the floating copy: hold it while the swing waits
  // (its first 0.16 × 320 ms), then let it go as the swing opens, so the lid never drops first
  const realLid = svg.querySelector<SVGGElement>("[data-slot=moon-bin-lid]");
  const copyLid = copy.querySelector<SVGGElement>("[data-slot=moon-bin-lid]");
  const peek = realLid ? getComputedStyle(realLid).rotate : "none";
  if (copyLid && peek && peek !== "none" && peek !== "0deg") {
    copyLid.animate([{ rotate: peek }, { rotate: "0deg" }], { delay: 51, duration: 160, easing: EASE_OUT, fill: "both" });
  }
  host.append(copy);
  document.body.append(host);
  place();
  svg.style.visibility = "hidden";
  return {
    host,
    lid: copy.querySelector("[data-slot=moon-bin-lid]"),
    size,
    end: () => {
      cancelAnimationFrame(frame);
      host.remove();
      svg.style.visibility = "";
    },
  };
}

/** A paper slip with three faint lines, clipped at the bin's rim so it drops in behind it. */
function addSlip(stage: Stage) {
  const { size } = stage;
  const rim = (6 / 24) * size;
  const w = Math.round(size * 0.62);
  const h = Math.round(size * 0.8);
  const [left, top, right] = [120, 80, 60];
  const clip = document.createElement("div");
  clip.setAttribute("aria-hidden", "true");
  Object.assign(clip.style, {
    position: "absolute",
    left: `${-left}px`,
    top: `${-top}px`,
    width: `${left + size + right}px`,
    height: `${top + rim}px`,
    overflow: "hidden",
    pointerEvents: "none",
  });
  const x = document.createElement("div");
  Object.assign(x.style, { position: "absolute", left: `${left + size / 2 - w / 2}px`, top: `${top + rim - h}px`, width: `${w}px`, height: `${h}px` });
  const y = document.createElement("div");
  y.style.cssText = "position:absolute;inset:0";
  const paper = document.createElement("div");
  paper.dataset.slot = "moon-bin-slip";
  paper.innerHTML = "<i></i><i></i><i></i>";
  y.append(paper);
  x.append(y);
  clip.append(x);
  stage.host.prepend(clip);
  return { x, y, paper, below: h + 1, remove: () => clip.remove() };
}

/** The slip's path, in px from the bin's mouth. Played forwards to throw in, in reverse to throw back out. */
function fly(slip: ReturnType<typeof addSlip>, dir: Dir, inRow: boolean, timing: KeywordlessTiming) {
  const x0 = (inRow ? -46 : -24) * dir; // always from the open side of the lid
  const y0 = inRow ? 8 : -6;
  const apex = inRow ? -16 : -15;
  const s0 = inRow ? 1.7 : 1.3;
  return [
    slip.x.animate(
      [
        { transform: `translateX(${x0}px)`, easing: "cubic-bezier(.3,.5,.4,1)" },
        { transform: "translateX(0px)", offset: 0.8 },
        { transform: "translateX(0px)" },
      ],
      timing,
    ),
    slip.y.animate(
      [
        { transform: `translateY(${y0}px)`, easing: "cubic-bezier(.2,.7,.4,1)" },
        { transform: `translateY(${apex}px)`, offset: 0.42, easing: "cubic-bezier(.6,0,.9,.5)" },
        { transform: `translateY(${slip.below}px)` },
      ],
      timing,
    ),
    slip.paper.animate(
      [
        { opacity: 0, transform: `rotate(0deg) scale(${s0 * 0.94})` },
        { opacity: 1, transform: `rotate(0deg) scale(${s0})`, offset: 0.12, easing: "cubic-bezier(.45,0,.55,1)" },
        { opacity: 1, transform: `rotate(${SLIP_TURN * dir}deg) scale(1)` },
      ],
      timing,
    ),
  ];
}
type KeywordlessTiming = { duration: number; delay?: number; direction?: PlaybackDirection; fill?: FillMode };

function swing(lid: SVGGElement | null, dir: Dir, frames: [offset: number, open: number, easing?: string][], duration: number) {
  if (!lid) return [];
  lid.style.transformOrigin = dir === 1 ? "20.25px 6px" : "3.75px 6px";
  return [lid.animate(frames.map(([offset, deg, easing]) => ({ offset, transform: `rotate(${deg * dir}deg)`, easing })), { duration })];
}

const BOX = ["height", "paddingTop", "paddingBottom", "marginTop", "marginBottom", "borderTopWidth", "borderBottomWidth"] as const;
const boxOf = (el: HTMLElement): Keyframe => {
  const cs = getComputedStyle(el);
  return Object.fromEntries(BOX.map((k) => [k, cs[k]]));
};
const FLAT: Keyframe = Object.fromEntries(BOX.map((k) => [k, "0px"]));

const settle = (animations: Animation[]) => Promise.all(animations.map((a) => a.finished)).then(() => {}, () => {});

/**
 * Throw a slip from `row` into the bin on `button`, and collapse the row.
 * Without a row only the lid and slip play. Resolves when it is done
 * (600 ms with a row, 320 ms without; a 120 ms fade under reduced motion).
 * The row is left collapsed: remove it from your data when this resolves.
 */
export async function tossIntoBin(button: HTMLElement, row?: HTMLElement | null): Promise<void> {
  const svg = button.querySelector<SVGSVGElement>("[data-slot=moon-bin-icon]");
  if (!svg || reducedMotion()) {
    if (row) await settle([row.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: "forwards" })]);
    return;
  }
  const dir: Dir = button.dataset.from === "right" ? -1 : 1;
  const stage = stageOn(svg, row ?? null);
  const slip = addSlip(stage);
  // Slip in by 250 ms (230 alone); lid open 50–135 ms, shut at 255 ms, settled by 320 ms.
  const animations = [
    ...fly(slip, dir, !!row, { duration: row ? 250 : 230, fill: "both" }),
    ...swing(
      stage.lid,
      dir,
      [[0, 0], [0.16, 0, EASE_OUT], [0.42, LID_OPEN], [0.68, LID_OPEN, EASE_IN], [0.8, 0, EASE_OUT], [0.9, LID_SETTLE, "ease-in-out"], [1, 0]],
      320,
    ),
  ];
  if (row) {
    row.style.overflow = "hidden";
    animations.push(
      row.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: QUIET, fill: "forwards" }),
      // closes 150–600 ms, so the next row's bin slides up under this one…
      row.animate([boxOf(row), FLAT], { delay: 150, duration: 450, easing: IN_OUT, fill: "forwards" }),
      // …and the floated bin, lid long shut, hands over to it as it arrives
      stage.host.animate([{ opacity: 1 }, { opacity: 0 }], { delay: 535, duration: 65, fill: "forwards" }),
    );
    // One bin on screen: the next row's own bin steps aside while it travels up, and reappears in place.
    const icon = nextRow(row)?.querySelector<HTMLElement>("[data-slot=moon-trash-icon]");
    if (icon) {
      animations.push(
        icon.animate(
          [{ opacity: 1 }, { opacity: 1, offset: 0.25 }, { opacity: 0, offset: 0.36 }, { opacity: 0, offset: 0.78 }, { opacity: 1, offset: 0.89 }, { opacity: 1 }],
          { duration: 600 },
        ),
      );
    }
  }
  await settle(animations);
  slip.remove();
  stage.end();
}

/**
 * The reverse: the slip is thrown back out of the bin and `row` re-expands
 * where it was. Call it on the row's first render after an undo.
 */
export async function restoreFromBin(button: HTMLElement | null, row?: HTMLElement | null): Promise<void> {
  if (row) row.getAnimations().forEach((a) => a.cancel());
  const svg = button?.querySelector<SVGSVGElement>("[data-slot=moon-bin-icon]");
  if (!button || !svg || reducedMotion()) {
    if (row) await settle([row.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120 })]);
    return;
  }
  const dir: Dir = button.dataset.from === "right" ? -1 : 1;
  const box = row ? boxOf(row) : null; // measured before anything moves
  const stage = stageOn(svg, row ?? null);
  const slip = addSlip(stage);
  const animations = [
    ...fly(slip, dir, !!row, { duration: 320, delay: 40, direction: "reverse", fill: "both" }),
    ...swing(
      stage.lid,
      dir,
      [[0, 0, EASE_OUT], [0.26, LID_OPEN], [0.44, LID_OPEN, EASE_IN], [0.68, 0, EASE_OUT], [0.8, LID_SETTLE, "ease-in-out"], [1, 0]],
      340,
    ),
  ];
  const opening: Animation[] = [];
  if (row && box) {
    row.style.overflow = "hidden";
    opening.push(
      // coming back is slower and softer than going: the row opens on the soft spring
      row.animate([FLAT, box], { duration: 700, easing: glide() }),
      row.animate([{ opacity: 0 }, { opacity: 1 }], { delay: 140, duration: 400, easing: QUIET, fill: "backwards" }),
    );
  }
  // the real bin takes over as soon as the lid is shut; the row may still be settling
  await settle(animations);
  slip.remove();
  stage.end();
  await settle(opening);
  // thrown away again meanwhile? then the row is closing and must keep clipping
  if (row && !row.hasAttribute("data-binning")) row.style.overflow = "";
}

/** The next row still in the list, if any. */
function nextRow(row: HTMLElement) {
  let next = row.nextElementSibling;
  while (next && (!next.hasAttribute("data-bin-row") || next.hasAttribute("data-binning"))) next = next.nextElementSibling;
  return next as HTMLElement | null;
}

/** Keep keyboard users in the list: focus the next row's bin, or the previous one. */
function passFocus(row: HTMLElement) {
  if (!row.contains(document.activeElement)) return;
  const list = row.parentElement;
  const rows = list ? Array.from(list.children).filter((el): el is HTMLElement => el instanceof HTMLElement && el.hasAttribute("data-bin-row")) : [];
  const live = rows.filter((el) => el === row || !el.hasAttribute("data-binning"));
  const i = live.indexOf(row);
  const next = live[i + 1] ?? live[i - 1];
  const target = next?.querySelector<HTMLElement>("[data-slot=moon-trash-button]") ?? next ?? (list?.hasAttribute("tabindex") ? list : null);
  target?.focus({ preventScroll: true });
}

/* ------------------------------------------------------------------ */

export type TrashButtonProps = Omit<ButtonProps, "children" | "onClick"> & {
  /** Accessible name, such as "Delete INV-2041". Required when there is no visible text; defaults to "Delete". */
  label?: string;
  /** Visible text beside the bin, such as "Delete". Without it the button is icon-only. */
  children?: React.ReactNode;
  /** Called once the slip is in the bin. In a row, remove the row's item here (or use `useBin`). */
  onDelete?: () => void;
  /** The row to collapse. Defaults to the closest `[data-bin-row]` ancestor; `false` for none. */
  row?: React.RefObject<HTMLElement | null> | false;
};

/**
 * TrashButton: deleting throws the thing into the bin.
 *
 * In a row, the row lifts as a small paper slip that arcs into this button's
 * bin; the lid tips open about 22°, the slip drops in behind the rim, and the
 * lid shuts with a small settle while the row collapses (600 ms). On its
 * own, with a visible label, only the lid and slip play. Keyboard focus moves
 * to the next row. Under reduced motion the row fades out in 120 ms with no flight.
 */
export function TrashButton({ label, children, onDelete, row, variant, size, className, ref, ...props }: TrashButtonProps) {
  const self = useRef<HTMLElement | null>(null);
  const [tossing, setTossing] = useState(false);
  const iconOnly = children == null;

  const setRef = useCallback(
    (el: HTMLElement | null) => {
      self.current = el;
      if (typeof ref === "function") ref(el);
      else if (ref) ref.current = el;
    },
    [ref],
  );

  async function handleClick() {
    const button = self.current;
    if (!button || tossing) return;
    const rowEl = row === false ? null : (row?.current ?? button.closest<HTMLElement>("[data-bin-row]"));
    setTossing(true);
    if (rowEl) {
      rowEl.setAttribute("data-binning", "");
      passFocus(rowEl);
    }
    await tossIntoBin(button, rowEl);
    rowEl?.removeAttribute("data-binning");
    setTossing(false);
    onDelete?.();
  }

  return (
    <Button
      ref={setRef}
      data-slot="moon-trash-button"
      data-from={iconOnly ? "left" : "right"}
      data-tossing={tossing ? "" : undefined}
      aria-label={label ?? (iconOnly ? "Delete" : undefined)}
      variant={variant ?? (iconOnly ? "ghost" : "secondary")}
      size={size ?? (iconOnly ? "icon-sm" : "sm")}
      className={className}
      onClick={handleClick}
      {...props}
    >
      <span
        data-slot="moon-trash-icon"
        className={cn(
          "relative inline-flex",
          iconOnly &&
            "text-muted-foreground transition-colors duration-(--moon-tempo-leave) ease-(--moon-ease-quiet) group-hover/button:text-foreground group-hover/button:duration-(--moon-tempo-hover) group-focus-visible/button:text-foreground",
        )}
      >
        <BinIcon />
      </span>
      {children}
    </Button>
  );
}

/* ------------------------------------------------------------------ */

export type UseBinOptions<T> = {
  /** A stable key per item. */
  getKey: (item: T) => string;
  /** Toast title. Default "Moved to bin". */
  title?: (item: T) => React.ReactNode;
  description?: (item: T) => React.ReactNode;
  /** The item went into the bin. */
  onDelete?: (item: T) => void;
  /** Undo brought it back. */
  onRestore?: (item: T) => void;
};

/**
 * useBin: list state for TrashButton, with Undo.
 *
 * Keep binned items in your data; the hook hides them from `items`, offers
 * Undo in a toast, and on Undo puts the row back in its original place,
 * throws the slip back out of the bin and focuses the restored row.
 *
 *   const bin = useBin(files, { getKey: (f) => f.id, title: (f) => `${f.name} moved to bin` });
 *   bin.items.map((f) => (
 *     <li key={f.id} {...bin.row(f)}>
 *       {f.name}
 *       <TrashButton label={`Delete ${f.name}`} onDelete={() => bin.trash(f)} />
 *     </li>
 *   ));
 *
 * Rows animate their own height, padding and margins, so give the list no `gap`
 * (use borders or dividers instead). Give the list `tabIndex={-1}` if it should
 * receive focus once it is empty.
 */
export function useBin<T>(items: readonly T[], { getKey, title, description, onDelete, onRestore }: UseBinOptions<T>) {
  const toast = useToast();
  const [binned, setBinned] = useState<ReadonlySet<string>>(() => new Set());
  const inBin = useRef(new Set<string>());
  const restoring = useRef(new Set<string>());
  const notices = useRef(new Map<string, string>());
  const focusNext = useRef<HTMLElement | null>(null);

  function restore(item: T) {
    const key = getKey(item);
    if (!inBin.current.delete(key)) return;
    const notice = notices.current.get(key);
    notices.current.delete(key);
    if (notice) toast.close(notice);
    restoring.current.add(key);
    setBinned(new Set(inBin.current));
    onRestore?.(item);
  }

  function trash(item: T) {
    const key = getKey(item);
    if (inBin.current.has(key)) return;
    inBin.current.add(key);
    setBinned(new Set(inBin.current));
    onDelete?.(item);
    const id = toast.add({
      title: title?.(item) ?? "Moved to bin",
      description: description?.(item),
      actionProps: { children: "Undo", onClick: () => restore(item) },
      onClose: () => {
        if (notices.current.get(key) === id) notices.current.delete(key);
      },
    });
    notices.current.set(key, id);
  }

  function row(item: T) {
    return {
      "data-bin-row": "",
      ref: (el: HTMLElement | null) => {
        if (!el || !restoring.current.delete(getKey(item))) return;
        const button = el.querySelector<HTMLElement>("[data-slot=moon-trash-button]");
        void restoreFromBin(button, el);
        // Several can come back at once (restore all): focus the first in the list,
        // after the toast has let go of focus.
        if (focusNext.current) return;
        focusNext.current = button ?? el;
        requestAnimationFrame(() => {
          focusNext.current?.focus({ preventScroll: true });
          focusNext.current = null;
        });
      },
    };
  }

  return {
    /** Items not in the bin, in their original order. */
    items: items.filter((item) => !binned.has(getKey(item))),
    /** Spread onto each row element. */
    row,
    /** Put an item in the bin and offer Undo. Pass to TrashButton's onDelete. */
    trash,
    /** Take an item back out of the bin. */
    restore,
    /** Keys currently in the bin. */
    binned,
  };
}

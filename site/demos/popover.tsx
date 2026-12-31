"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { Button } from "@/registry/moonlit/button";
import { Field, FieldLabel } from "@/registry/moonlit/field";
import { Input, InputAddon, InputGroup } from "@/registry/moonlit/input";
import { Popover, PopoverClose, PopoverContent, PopoverDescription, PopoverTitle, PopoverTrigger } from "@/registry/moonlit/popover";
import { cn } from "@/lib/utils";
import { elsewhere, Room, useArrival, useRoom } from "./room";
import type { Demo } from "./types";
import { part } from "@/site/parts/popover";

/* ---- Settings: a print job's margins and bleed, drawn live on the page ---- */

type Margins = { top: number; bottom: number; inside: number; outside: number };

const clampMm = (v: string, max: number) => Math.max(0, Math.min(max, Math.round(Number(v) || 0)));

function MmField({ label, value, max, onChange, onLook }: { label: string; value: number; max: number; onChange: (v: number) => void; onLook?: (on: boolean) => void }) {
  return (
    <Field>
      <FieldLabel className="text-[13px]/[18px] font-normal text-muted-foreground">{label}</FieldLabel>
      <InputGroup className="h-8">
        <Input type="number" inputMode="numeric" min={0} max={max} value={value} onChange={(e) => onChange(clampMm(e.target.value, max))} onFocus={() => onLook?.(true)} onBlur={() => onLook?.(false)}
          inputClassName="tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
        />
        <InputAddon className="text-[13px]/[18px]">mm</InputAddon>
      </InputGroup>
    </Field>
  );
}

/** An open book, at the size it is drawn: lines of text in the type area the margins leave. The margin being set is measured on the right-hand page. */
function Spread({ m, look }: { m: Margins; look: keyof Margins | null }) {
  const k = 1.42;
  const W = 148 * k;
  const H = 210 * k;
  const w = Math.max(0, W - (m.inside + m.outside) * k);
  const h = Math.max(0, H - (m.top + m.bottom) * k);
  const y = m.top * k;
  const lead = 9.5;
  const rows = Math.max(0, Math.floor(h / lead));
  const cx = m.inside * k + w / 2;
  const cy = y + h / 2;
  const at = look && { top: [cx, 0, cx, y], bottom: [cx, y + h, cx, H], inside: [0, cy, m.inside * k, cy], outside: [m.inside * k + w, cy, W, cy] }[look];
  const page = (x: number, turn: number) =>
    Array.from({ length: rows }, (_, i) => {
      const n = i + turn;
      const end = n % 11 === 6 ? 0.6 : 1;
      const start = n % 11 === 7 ? 10 : 0;
      return <rect key={i} x={x + start} y={y + i * lead + 2.5} width={Math.max(0, w * end - start)} height={3} fill="currentColor" fillOpacity={0.2} />;
    });
  return (
    <svg aria-hidden viewBox={`${-W - 4} -4 ${W * 2 + 8} ${H + 8}`} className="mx-auto block h-auto w-full max-w-[430px] overflow-visible text-foreground max-sm:hidden">
      <defs>
        <linearGradient id="spread-fold" x1="0" x2="1">
          <stop offset="0" stopColor="currentColor" stopOpacity="0" />
          <stop offset="0.5" stopColor="currentColor" stopOpacity="0.1" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect x={-W} width={W * 2} height={H} className="fill-card drop-shadow-[0_10px_18px_rgb(28_25_23/0.10)]" stroke="currentColor" strokeOpacity={0.28} strokeWidth={0.75} />
      <rect x={-16} width={32} height={H} fill="url(#spread-fold)" />
      <line y2={H} stroke="currentColor" strokeOpacity={0.28} strokeWidth={0.75} />
      {/* the left-hand page is the right-hand one in a mirror: its outside margin is on the left */}
      {page(-W + m.outside * k, 3)}
      {page(m.inside * k, 0)}
      {at && (
        <g stroke="currentColor" strokeWidth={1.25} strokeLinecap="round">
          <line x1={at[0]} y1={at[1]} x2={at[2]} y2={at[3]} />
          <path d={look === "top" || look === "bottom" ? `M${at[0] - 4} ${at[1]}h8M${at[0] - 4} ${at[3]}h8` : `M${at[0]} ${at[1] - 4}v8M${at[2]} ${at[1] - 4}v8`} />
          <rect x={m.inside * k} y={y} width={w} height={h} fill="none" strokeWidth={0.75} strokeOpacity={0.5} />
        </g>
      )}
    </svg>
  );
}

/** On a phone there is room for one page. */
function OnePage({ m }: { m: Margins }) {
  return (
    <div aria-hidden className="mx-auto aspect-[148/210] w-[190px] bg-card shadow-[0_0_0_1px_var(--moon-border-strong),0_10px_18px_rgb(28_25_23/0.10)] sm:hidden">
      <div
        className="h-full w-full bg-[repeating-linear-gradient(to_bottom,rgb(from_var(--foreground)_r_g_b/0.2)_0_3px,transparent_3px_9px)] bg-content-box [background-clip:content-box] [background-origin:content-box]"
        style={{ padding: `${(m.top / 210) * 269}px ${(m.outside / 148) * 190}px ${(m.bottom / 210) * 269}px ${(m.inside / 148) * 190}px` }}
      />
    </div>
  );
}

/** The panel opens over the very page it changes. So it is pulled aside, and the page is read while it is set. */
function Settings() {
  const [m, setM] = useState<Margins>({ top: 18, bottom: 24, inside: 20, outside: 14 });
  const [look, setLook] = useState<keyof Margins | null>(null);
  const [open, setOpen] = useState(false);
  const [room, setRoom] = useRoom();
  const [wide, setWide] = useState(true);
  const theirs = useArrival(() => {
    setWide(window.innerWidth >= 640);
    setOpen(true);
  }, 700);
  const mine = () => (theirs.current = true);
  const set = (k: keyof Margins) => ({ value: m[k], max: 40, onChange: (v: number) => setM((p) => ({ ...p, [k]: v })), onLook: (on: boolean) => setLook(on ? k : null) });
  return (
    <Room roomRef={setRoom} className="min-h-[480px] px-3 pt-2 pb-8 max-sm:min-h-[690px]">
      <div onPointerDownCapture={mine} onKeyDownCapture={mine} className="mx-auto w-full max-w-[600px] rounded-[14px] bg-card shadow-(--moon-elevation-sheet)">
        <div className="flex items-center justify-between gap-4 border-b py-3.5 pr-4 pl-5">
          <p className="min-w-0 truncate text-[15px] font-medium tracking-[-0.01em]">Spring catalogue, A5</p>
          <Popover
            open={open}
            onOpenChange={(next, details) => {
              if (!next && !theirs.current && elsewhere(room, details)) return details.cancel();
              setOpen(next);
              if (!next) setLook(null);
            }}
          >
            <PopoverTrigger render={<Button variant="secondary" size="sm" />}>Margins</PopoverTrigger>
            <PopoverContent movable container={room} defaultMoved={wide ? { x: -262, y: 66 } : { x: 0, y: 318 }} initialFocus={() => theirs.current} onPointerDownCapture={mine} onKeyDownCapture={mine} className="w-[248px]">
              <PopoverTitle>Margins</PopoverTitle>
              <PopoverDescription className="mt-0.5">From the trim to the type.</PopoverDescription>
              <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-3">
                <MmField label="Top" {...set("top")} />
                <MmField label="Bottom" {...set("bottom")} />
                <MmField label="Inside" {...set("inside")} />
                <MmField label="Outside" {...set("outside")} />
              </div>
              <div className="mt-4 flex justify-end">
                <PopoverClose render={<Button size="sm" />}>Done</PopoverClose>
              </div>
            </PopoverContent>
          </Popover>
        </div>
        <div className="px-5 py-6">
          <Spread m={m} look={look} />
          <OnePage m={m} />
          <p className="mt-4 text-center text-[13px]/[18px] text-muted-foreground tabular-nums">
            {`Type area ${148 - m.inside - m.outside} × ${210 - m.top - m.bottom} mm, ${Math.max(0, Math.floor((210 - m.top - m.bottom) / 5))} lines to a page`}
          </p>
        </div>
      </div>
    </Room>
  );
}

/* ---- At the edge: a contact sheet. Scroll the strip with a frame open. ---- */

const frames = ["gate", "ada", "pines", "mere", "kofi", "house", "ines", "fog", "mei", "morning", "ravi", "sara"].map((name, i) => ({
  no: i + 1,
  src: `/art/frame-${name}.avif`,
  exposure: ["1/125 s at f/4", "1/250 s at f/2.8", "1/60 s at f/5.6", "1/500 s at f/2", "1/250 s at f/4"][i % 5]!,
}));

function ContactSheet() {
  const [card, setCard] = useState<HTMLDivElement | null>(null);
  const [picks, setPicks] = useState<Set<number>>(() => new Set([4, 9]));
  const toggle = (no: number) =>
    setPicks((p) => {
      const n = new Set(p);
      if (n.has(no)) n.delete(no);
      else n.add(no);
      return n;
    });
  return (
    <div ref={setCard} className="mx-auto w-full max-w-[460px] rounded-[16px] bg-card shadow-(--moon-elevation-sheet)">
      <div className="flex items-baseline justify-between gap-3 px-5 pt-4">
        <p className="text-sm font-medium text-foreground">Contact sheet, roll 14</p>
        <p className="text-[13px]/[18px] text-muted-foreground tabular-nums">{picks.size} selected</p>
      </div>
      <div className="mt-3 flex snap-x gap-1.5 overflow-x-auto overscroll-x-contain px-5 py-1 pb-5 [scrollbar-width:thin]">
        {frames.map((f) => {
          const picked = picks.has(f.no);
          return (
            <Popover key={f.no}>
              <PopoverTrigger
                aria-label={`Frame ${f.no}${picked ? ", selected" : ""}`}
                className="group/frame relative h-[68px] w-[88px] shrink-0 snap-start scroll-ml-5 rounded-[4px] bg-cover outline-none moon-target focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring"
                style={{ backgroundImage: `url(${f.src})` }}
              >
                <span
                  aria-hidden
                  className={cn(
                    "absolute inset-x-2 inset-y-1.5 rotate-[-4deg] rounded-[50%] border-2 border-[#c4453a] opacity-0 transition-opacity duration-(--moon-tempo-mark) ease-(--moon-ease-quiet)",
                    picked && "opacity-100",
                  )}
                />
                <span aria-hidden className="absolute inset-0 rounded-[inherit] shadow-[inset_0_0_0_1px_var(--border)] group-data-[popup-open]/frame:shadow-[0_0_0_2px_var(--card),0_0_0_3.5px_var(--foreground)]" />
              </PopoverTrigger>
              <PopoverContent
                side="bottom"
                collisionBoundary={card ?? undefined}
                collisionPadding={12}
                collisionAvoidance={{ side: "none", align: "shift" }}
                className="w-[220px] p-3.5"
              >
                <PopoverTitle>Frame {f.no}</PopoverTitle>
                <PopoverDescription className="tabular-nums">{f.exposure}, ISO 400</PopoverDescription>
                <Button variant={picked ? "secondary" : "primary"} size="sm" className="mt-3 w-full" onClick={() => toggle(f.no)}>
                  {picked ? "Unmark" : "Mark as select"}
                </Button>
              </PopoverContent>
            </Popover>
          );
        })}
      </div>
      <p className="border-t px-5 py-3 text-[13px]/[18px] text-muted-foreground">Open a frame, then scroll the strip: the panel stays on the sheet and its arrow follows the frame.</p>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return state === "edge" ? <ContactSheet /> : <Settings />;
}

/* ---- Tile: the strip moves under an open panel; the panel stops at the edge and its arrow slides to keep aim ---- */

const TILE_W = 252;
const PANEL_W = 164;
const FRAME_W = 52;
const GAP = 5;
const ACTIVE = 4;
/** Strip offsets: the open frame near the middle, then carried toward the right edge. */
const OFFSETS = [-126, -52];

/** Tile: the strip moves under an open panel; the panel stops at the edge of the sheet, and its arrow goes on pointing at the frame. */
function Tile({ run }: { run: number }) {
  const reduced = useReducedMotion() ?? false;
  const offset = useMotionValue(OFFSETS[0]!);
  const [picked, setPicked] = useState(false);
  useEffect(() => {
    if (!run) return;
    const to = OFFSETS[run % OFFSETS.length]!;
    if (reduced) {
      offset.jump(to);
      return;
    }
    const c = animate(offset, to, { type: "spring", visualDuration: 0.7, bounce: 0 });
    const t = window.setTimeout(() => setPicked((p) => !p), 1150);
    return () => {
      c.stop();
      window.clearTimeout(t);
    };
  }, [run, reduced, offset]);
  // centre of the open frame, in tile coordinates
  const fx = useTransform(offset, (o) => o + ACTIVE * (FRAME_W + GAP) + FRAME_W / 2);
  const panelX = useTransform(fx, (x) => Math.round(Math.min(TILE_W - 10 - PANEL_W, Math.max(10, x - PANEL_W / 2))));
  const arrowX = useTransform([fx, panelX] as const, ([x, p]: number[]) => Math.round(Math.min(PANEL_W - 14 - 20, Math.max(14, x! - p! - 10))));
  return (
    <div className="relative h-[192px] w-[252px] overflow-clip rounded-[15px] bg-card shadow-(--moon-elevation-sheet)">
      <motion.div className="absolute top-3.5 left-0 flex gap-[5px]" style={{ x: offset }}>
        {Array.from({ length: 9 }, (_, i) => (
          <span key={i} className="relative h-[42px] shrink-0 rounded-[5px] bg-cover" style={{ width: FRAME_W, backgroundImage: `url(${frames[i]!.src})` }}>
            <span className={cn("absolute inset-0 rounded-[inherit] shadow-[inset_0_0_0_1px_var(--border)]", i === ACTIVE && "shadow-[0_0_0_2px_var(--card),0_0_0_3.5px_var(--foreground)]")} />
          </span>
        ))}
      </motion.div>
      <motion.div className="moon-popover-popup absolute top-[72px] left-0 p-3" style={{ x: panelX, width: PANEL_W }}>
        <motion.span className="moon-popover-arrow absolute left-0" data-side="bottom" style={{ x: arrowX }}>
          <svg width="20" height="10" viewBox="0 0 20 10" aria-hidden>
            <path className="moon-popover-arrow-fill" d="M0 9.5C4.6 9.5 7.2 1.5 10 1.5S15.4 9.5 20 9.5V10H0Z" />
            <path className="moon-popover-arrow-rule" d="M0 9.5C4.6 9.5 7.2 1.5 10 1.5S15.4 9.5 20 9.5" />
          </svg>
        </motion.span>
        <p className="text-[13.5px]/[18px] font-medium text-foreground">Frame 5</p>
        <p className="text-[12px]/[17px] text-muted-foreground tabular-nums">1/250 s at f/4</p>
        <span className={cn("mt-2.5 flex h-[30px] items-center justify-center gap-1.5 rounded-[8px] text-[12.5px] font-medium transition-colors duration-(--moon-tempo-mark)", picked ? "bg-card text-foreground shadow-[inset_0_0_0_1px_var(--moon-border-strong)]" : "bg-primary text-primary-foreground")}>
          {picked && <Check className="size-3.5" strokeWidth={2.4} />}
          {picked ? "Marked" : "Mark as select"}
        </span>
      </motion.div>
    </div>
  );
}

function Default({ state }: { state: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative mx-auto flex w-full max-w-[460px] justify-end rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-950">
      <button
        onClick={() => setOpen((o) => !o)}
        className="rounded-md border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-900"
      >
        {state === "edge" ? "Frame 05" : "Bleed 3 mm"}
      </button>
      {open && (
        <div className="absolute top-full right-0 z-10 mt-2 w-56 rounded-md border border-gray-200 bg-white p-3 text-sm text-gray-700 shadow-lg dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300">
          <p className="font-medium">Bleed</p>
          <input defaultValue={3} className="mt-2 w-full rounded border border-gray-300 px-2 py-1 dark:border-gray-700 dark:bg-gray-950" />
        </div>
      )}
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile, Default };

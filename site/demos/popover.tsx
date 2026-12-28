"use client";

import { useEffect, useState } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { Button } from "@/registry/moonlit/button";
import { Field, FieldLabel } from "@/registry/moonlit/field";
import { Input, InputAddon, InputGroup } from "@/registry/moonlit/input";
import { Popover, PopoverClose, PopoverContent, PopoverDescription, PopoverTitle, PopoverTrigger } from "@/registry/moonlit/popover";
import { cn } from "@/lib/utils";
import type { Demo } from "./types";
import { part } from "@/site/parts/popover";

/* ---- Settings: a print job's margins and bleed, drawn live on the page ---- */

type Margins = { top: number; bottom: number; inside: number; outside: number };

const clampMm = (v: string, max: number) => Math.max(0, Math.min(max, Math.round(Number(v) || 0)));

function MmField({ label, value, max, onChange }: { label: string; value: number; max: number; onChange: (v: number) => void }) {
  return (
    <Field>
      <FieldLabel className="text-[13px]/[18px] font-normal text-muted-foreground">{label}</FieldLabel>
      <InputGroup className="h-8">
        <Input type="number" inputMode="numeric" min={0} max={max} value={value} onChange={(e) => onChange(clampMm(e.target.value, max))}
          inputClassName="tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
        />
        <InputAddon className="text-[13px]/[18px]">mm</InputAddon>
      </InputGroup>
    </Field>
  );
}

/** An A5 spread's right-hand page, at 0.8 px per mm: trim, bleed (dashed) and the type area. */
function PagePlan({ m, bleed }: { m: Margins; bleed: number }) {
  const k = 0.8;
  const W = 148 * k;
  const H = 210 * k;
  const pad = 12;
  return (
    <svg aria-hidden width={W + pad * 2} height={H + pad * 2} viewBox={`0 0 ${W + pad * 2} ${H + pad * 2}`} className="shrink-0 text-foreground">
      <rect x={pad - bleed * k} y={pad - bleed * k} width={W + bleed * k * 2} height={H + bleed * k * 2} fill="none" stroke="currentColor" strokeOpacity={0.3} strokeDasharray="2 2" strokeWidth={0.75} />
      <rect x={pad} y={pad} width={W} height={H} className="fill-card" stroke="currentColor" strokeOpacity={0.55} strokeWidth={0.75} />
      <rect
        x={pad + m.inside * k}
        y={pad + m.top * k}
        width={Math.max(0, W - (m.inside + m.outside) * k)}
        height={Math.max(0, H - (m.top + m.bottom) * k)}
        fill="currentColor"
        fillOpacity={0.05}
        stroke="currentColor"
        strokeOpacity={0.35}
        strokeWidth={0.75}
      />
    </svg>
  );
}

function Settings() {
  const [m, setM] = useState<Margins>({ top: 18, bottom: 24, inside: 20, outside: 14 });
  const [bleed, setBleed] = useState(3);
  const set = (k: keyof Margins) => (v: number) => setM((p) => ({ ...p, [k]: v }));
  return (
    <div className="mx-auto w-full max-w-[460px] rounded-[16px] bg-card shadow-(--moon-elevation-sheet)">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-b px-5 py-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-foreground">Spring catalogue, A5, 48 pp</p>
        </div>
        <div className="flex gap-2">
          <Popover>
            <PopoverTrigger render={<Button variant="secondary" size="sm" />}>
              Margins <span className="text-muted-foreground tabular-nums">{m.top}/{m.bottom}</span>
            </PopoverTrigger>
            <PopoverContent className="w-[264px]">
              <PopoverTitle>Margins</PopoverTitle>
              <PopoverDescription className="mt-0.5">From the trim to the type area.</PopoverDescription>
              <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-3">
                <MmField label="Top" value={m.top} max={40} onChange={set("top")} />
                <MmField label="Bottom" value={m.bottom} max={40} onChange={set("bottom")} />
                <MmField label="Inside" value={m.inside} max={40} onChange={set("inside")} />
                <MmField label="Outside" value={m.outside} max={40} onChange={set("outside")} />
              </div>
              <div className="mt-4 flex justify-end">
                <PopoverClose render={<Button size="sm" />}>Done</PopoverClose>
              </div>
            </PopoverContent>
          </Popover>
          <Popover>
            <PopoverTrigger render={<Button variant="secondary" size="sm" />}>
              Bleed <span className="text-muted-foreground tabular-nums">{bleed} mm</span>
            </PopoverTrigger>
            <PopoverContent className="w-[248px]">
              <PopoverTitle>Bleed</PopoverTitle>
              <PopoverDescription className="mt-0.5">Image printed past the trim, so no white edge shows when it’s cut.</PopoverDescription>
              <div className="mt-4">
                <MmField label="All edges" value={bleed} max={10} onChange={setBleed} />
              </div>
              <div className="mt-4 flex justify-end">
                <PopoverClose render={<Button size="sm" />}>Done</PopoverClose>
              </div>
            </PopoverContent>
          </Popover>
        </div>
      </div>
      <div className="flex items-start justify-between gap-5 px-5 py-5">
        <dl className="flex min-w-0 flex-col gap-3 text-[13px]/[18px]">
          {[
            ["Trim", "148 × 210 mm"],
            ["Type area", `${148 - m.inside - m.outside} × ${210 - m.top - m.bottom} mm`],
            ["Bleed", `${bleed} mm`],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="text-muted-foreground">{k}</dt>
              <dd className="whitespace-nowrap text-foreground tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
        <PagePlan m={m} bleed={bleed} />
      </div>
    </div>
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

const TILE_W = 260;
const PANEL_W = 150;
const FRAME_W = 34;
const GAP = 4;
const ACTIVE = 7;
/** Strip offsets: the open frame near the middle, then carried toward the right edge. */
const OFFSETS = [-153, -61];

function Tile({ run }: { run: number }) {
  const reduced = useReducedMotion() ?? false;
  const offset = useMotionValue(OFFSETS[0]!);
  useEffect(() => {
    if (!run) return;
    const to = OFFSETS[run % OFFSETS.length]!;
    if (reduced) {
      offset.jump(to);
      return;
    }
    const c = animate(offset, to, { type: "spring", visualDuration: 0.7, bounce: 0 });
    return () => c.stop();
  }, [run, reduced, offset]);
  // centre of the open frame, in tile coordinates
  const fx = useTransform(offset, (o) => o + ACTIVE * (FRAME_W + GAP) + FRAME_W / 2);
  const panelX = useTransform(fx, (x) => Math.round(Math.min(TILE_W - 8 - PANEL_W, Math.max(8, x - PANEL_W / 2))));
  const arrowX = useTransform([fx, panelX] as const, ([x, p]: number[]) => Math.round(Math.min(PANEL_W - 14 - 20, Math.max(14, x! - p! - 10))));
  return (
    <div className="relative h-[132px] w-[260px] overflow-hidden">
      <motion.div className="absolute top-0 left-0 flex gap-1" style={{ x: offset }}>
        {Array.from({ length: 12 }, (_, i) => (
          <span
            key={i}
            className={cn("relative h-[28px] shrink-0 rounded-[3px] shadow-[inset_0_0_0_1px_var(--border)]", i === ACTIVE && "shadow-[inset_0_0_0_1.5px_var(--foreground)]")}
            style={{ width: FRAME_W, backgroundImage: `url(${frames[i]!.src})`, backgroundSize: "cover" }}
          />
        ))}
      </motion.div>
      <motion.div className="moon-popover-popup absolute top-[40px] left-0 p-3" style={{ x: panelX, width: PANEL_W }}>
        <motion.span className="moon-popover-arrow absolute left-0" data-side="bottom" style={{ x: arrowX }}>
          <svg width="20" height="10" viewBox="0 0 20 10" aria-hidden>
            <path className="moon-popover-arrow-fill" d="M0 9.5C4.6 9.5 7.2 1.5 10 1.5S15.4 9.5 20 9.5V10H0Z" />
            <path className="moon-popover-arrow-rule" d="M0 9.5C4.6 9.5 7.2 1.5 10 1.5S15.4 9.5 20 9.5" />
          </svg>
        </motion.span>
        <p className="text-[13px]/[18px] font-medium text-foreground">Frame 8</p>
        <p className="text-xs text-muted-foreground tabular-nums">1/60 s at f/5.6</p>
        <span className="mt-2 block h-6 rounded-[7px] bg-primary" />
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

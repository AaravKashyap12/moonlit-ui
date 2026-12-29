"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ChevronDown, Monitor, RotateCcw, Smartphone, Tablet } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import { CopyButton } from "@/registry/moonlit/copy-button";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/registry/moonlit/tabs";
import { Code } from "@/site/code";
import { demoList, demos, groups } from "@/site/demos";
import { agentPrompt, installCommand, FOLDER } from "@/site/prompt";
import type { PartFile } from "@/site/registry";
import { REGISTRY_LIVE } from "@/site/config";
import { InstallChip, RegistryPending } from "@/site/install";
import type { Part } from "@/site/catalogue";
import { useTheme } from "@/registry/moonlit/use-theme";
import { fitArea, fitOf, type Fit } from "@/site/preview-stage";

/**
 * The one thing to try first, set as a typesetter's note in the margin beside
 * the specimen. A single imperative, no mechanics: the caption under the stage
 * says how it behaves.
 */
const TRY: Record<string, string> = {
  button: "Hover or tab onto a button; its second impression slides into register.",
  "split-button": "Open the chevron. The menu grows out of the pill, as wide as it.",
  copy: "Copy the install line. The tick waits for the clipboard to say yes.",
  bin: "Delete a draft, then press Undo to throw it back out.",
  stamp: "Press Mark as paid. The impression lands once and never moves.",
  confirm: "Hold Delete project, and let go before the bin is full.",
  "theme-toggle": "Change the theme and watch the roller re-ink the page.",
  toast: "Send a few in a row, then point at the stack to fan it out.",
  alert: "In the second example, dismiss one; the text below closes up.",
  progress: "Replay it and watch the count roll as the hairline fills.",
  meter: "Replay it: the shares are laid down left to right.",
  skeleton: "Replay it: the placeholders develop once, then hold still.",
  empty: "Replay it and watch the drawing ink itself in.",
  field: "Click partway along a field; the baseline inks from there.",
  combobox: "Clear the client, type “studio”, then pick one with ↓ and Enter.",
  select: "Open a list; the chosen row sits exactly over the trigger.",
  choice: "Pick another card and watch the pen check its corner.",
  checkbox: "Tick a setting; the pen writes into the elbow, then lifts.",
  radio: "Choose another option; the old dot lifts out as the new one seats.",
  switch: "Press and hold a switch, then let go.",
  stepper: "Step up past a ten and watch the carry ripple left.",
  slider: "Drag the thumb; the ticks you pass rise and settle.",
  date: "Open the calendar and press Page Down to turn the leaf.",
  otp: "Type a wrong code; it shakes once and clears.",
  rating: "Sweep across the marks, then use the arrow keys.",
  tags: "Type a word and press comma; a slip condenses around it.",
  "inline-edit": "Click partway along a value and rename it.",
  composer: "Write two lines with Shift+Enter, then send.",
  signature: "Sign on the line, then Undo the last stroke.",
  file: "Drag any file over the sheet; a hairline draws round its edge.",
  upload: "Replay it and watch each row's rule fill with ink.",
  tabs: "Switch tabs and watch the letters invert under the block.",
  breadcrumb: "Open the “…” to see the levels it folded away.",
  pagination: "Page forward until the range shifts; the numbers roll.",
  steps: "Press Next, then Back. The line drains the way it filled.",
  tree: "Open a folder and watch its branch draw down.",
  command: "Type a few letters, then press Enter on a row.",
  dropdown: "Open the menu and choose from the keyboard.",
  "context-menu": "Right-click a proof; the menu grows from that point.",
  popover: "Open the panel; it grows out of the arrow's tip.",
  hovercard: "Rest on a link, then move to the next one.",
  tooltip: "Move along the toolbar; one tooltip glides between buttons.",
  dialog: "Add a client, and watch the sheet settle square.",
  drawer: "Open an invoice, then drag the sheet and let it go.",
  score: "Press play, then take hold of the line and pull it back.",
  peel: "Take the loose corner and pull. Let go early and it lies back down.",
  folder: "Come near, thumb through the headings, then drop a loose paper in.",
  folio: "Lift the cover by its corner, and look again at the moon.",
  hours: "Slide the ribbon until it shows through every paper.",
  measure: "Take the corner of the text and pull. Then watch the wren.",
  witness: "Choose a claim, then change your mind before the line lands.",
  prints: "Gather them, lay them out, then follow the tracks.",
  lightbox: "Open a print, click to zoom 2×, then close it home.",
  card: "Point at a card to lift it off its stack.",
  accordion: "Open a question; it lifts off as its own sheet.",
  resizable: "Drag a seam until a panel reaches its limit.",
  carousel: "Throw the strip and let it settle on a frame.",
  sortable: "Drag a slip by its handle, or lift it with Space.",
  table: "Sort a column and follow one value to its new row. In the next example, tick a few and watch the total.",
  filters: "Pick a status, then remove its token below.",
  chart: "Run along the lines; the label rolls to each real point.",
  stat: "Replay it; the digits roll and the line reshapes in place.",
  heatmap: "Point at a busy week, or open View as table.",
  timeline: "Replay it: the newest event opens at the top.",
  compare: "Drag the line across the picture, or use ← and →.",
  avatar: "Point along the group; one name label follows you.",
  badge: "Move the invoice on, and watch its moon fill.",
  kbd: "Press one of the shortcuts shown; its caps sink and rise.",
};

type Usage = { imports: string; code: string };
const PMS = ["pnpm", "npm", "yarn", "bun"] as const;
export type PM = (typeof PMS)[number];

// one source for every install command on the site (site/prompt.ts)
const addCmd = (pm: PM, id: string) => installCommand(id, pm);
const depCmd = (pm: PM, deps: string[]) =>
  ({ pnpm: `pnpm add ${deps.join(" ")}`, npm: `npm install ${deps.join(" ")}`, yarn: `yarn add ${deps.join(" ")}`, bun: `bun add ${deps.join(" ")}` })[pm];

export const hair = "shadow-[inset_0_0_0_0.5px_rgb(from_var(--foreground)_r_g_b/0.12)]";
export const focus = "outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-ring";

/* ---------- small building blocks ---------- */

export function Heading({ id, children, level = 2 }: { id: string; children: React.ReactNode; level?: 2 | 3 }) {
  const Tag = level === 2 ? "h2" : "h3";
  return (
    <Tag
      id={id}
      className={cn(
        // the root keeps 80 px clear of the nav; 16 more lands a heading at 96
        "scroll-mt-4 font-semibold tracking-[-0.02em] text-balance",
        level === 2 ? "mt-14 mb-4 text-[22px] leading-[28px]" : "mt-8 mb-3 text-[16px] leading-[22px]",
      )}
    >
      {children}
    </Tag>
  );
}

/**
 * A code surface: the source scrolls sideways in its own labelled region, and
 * the copy button keeps a 40 px gutter of its own, so no line ever runs under it.
 */
export function CodeBlock({ code, label = "Copy code", short }: { code: string; label?: string; /** Scrolls inside a window a dozen lines tall. */ short?: boolean }) {
  return (
    <div data-copy-surface className={cn("flex min-w-0 overflow-clip rounded-[14px] bg-muted/60 [--copy-surface-border:0px] [--copy-tag-surface:color-mix(in_oklab,var(--muted)_60%,var(--background))]", hair)}>
      <div role="region" aria-label={label.replace(/^Copy /, "")} tabIndex={0} className={cn("min-w-0 flex-1 overflow-x-auto rounded-l-[14px] focus-visible:-outline-offset-2", short && "max-h-[284px] overflow-y-auto", focus)}>
        <Code source={code} className="w-max min-w-full py-4 pr-4" />
      </div>
      <div className="flex w-10 shrink-0 justify-center pt-2">
        <CopyButton value={code} label={label} />
      </div>
    </div>
  );
}

function PmSwitch({ pm, setPm }: { pm: PM; setPm: (p: PM) => void }) {
  return (
    <div role="radiogroup" aria-label="Package manager" className="flex items-center gap-0.5">
      {PMS.map((p) => (
        <button
          key={p}
          type="button"
          role="radio"
          aria-checked={pm === p}
          onClick={() => setPm(p)}
          className={cn(
            "rounded-[7px] px-2 py-1 font-mono text-[12px] quiet",
            focus,
            pm === p ? "bg-background text-foreground shadow-[inset_0_0_0_0.5px_rgb(from_var(--foreground)_r_g_b/0.16)]" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {p}
        </button>
      ))}
    </div>
  );
}

export function Command({ cmd, pm, setPm }: { cmd: string; pm: PM; setPm: (p: PM) => void }) {
  return (
    <div data-copy-surface className={cn("overflow-clip rounded-[14px] bg-muted/60 [--copy-surface-border:0px] [--copy-tag-surface:color-mix(in_oklab,var(--muted)_60%,var(--background))]", hair)}>
      <div className="flex items-center justify-between gap-3 border-b-[0.5px] border-foreground/10 py-1.5 pr-2 pl-2.5">
        <PmSwitch pm={pm} setPm={setPm} />
        <CopyButton value={cmd} label="Copy command" />
      </div>
      <pre tabIndex={0} aria-label="Command" className={cn("overflow-x-auto px-4 py-3.5 font-mono text-[12.5px] leading-5 text-foreground focus-visible:-outline-offset-2", focus)}>{cmd}</pre>
    </div>
  );
}

/** One framed specimen with a replay control; the same frame serves the main preview and every example. */
type Width = "wide" | "tablet" | "phone";
const WIDTHS: { id: Width; label: string; px?: number; Icon: typeof Monitor }[] = [
  { id: "wide", label: "Full width", Icon: Monitor },
  { id: "tablet", label: "Tablet, 768 px", px: 768, Icon: Tablet },
  { id: "phone", label: "Phone, 390 px", px: 390, Icon: Smartphone },
];

type Stock = "paper" | "ink";
/** The theme class that scopes the tokens to one stock, so a preview can sit on paper inside an ink page and back. */
const stockClass = (stock?: Stock) => (stock === "paper" ? "light" : stock === "ink" ? "dark" : undefined);

/** The margin note: one thing to try, in the editorial italic, with a pencil tick that points at the specimen. */
function MarginNote({ children, tick = true, small, className }: { children: React.ReactNode; tick?: boolean; small?: boolean; className?: string }) {
  return (
    <div className={className}>
      <p className={cn("relative font-editorial text-muted-foreground italic text-pretty", small ? "text-[16px] leading-[22px]" : "text-[17px] leading-[23px]")}>
        {tick && <span aria-hidden className="absolute top-[11px] -left-[22px] hidden h-px w-[14px] bg-foreground/35 xl:block" />}
        <span className="sr-only">Try this: </span>
        {children}
      </p>
    </div>
  );
}

const stageSurface =
  // on ink the stage sits a step below the sheets, so a card in the demo reads as a sheet
  "relative flex flex-col overflow-hidden rounded-[18px] bg-card text-foreground transition-colors duration-[120ms] ease-[cubic-bezier(.2,0,0,1)] motion-reduce:transition-none dark:bg-background";

/** The stage's top line: the note (when the margin is too narrow to hold it), what the frame measures, and Replay. */
function StageRow({ note, label, onReplay }: { note?: React.ReactNode; label?: React.ReactNode; onReplay: () => void }) {
  return (
    <div className="relative z-10 flex items-start gap-3 py-1.5 pr-1.5 pl-4 sm:pl-5">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 pt-1.5">
        {note && (
          <MarginNote small tick={false} className="xl:hidden">
            {note}
          </MarginNote>
        )}
        {label}
      </div>
      <button
        type="button"
        aria-label="Replay"
        onClick={onReplay}
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground quiet hover:text-foreground active:scale-[0.96] pointer-coarse:size-11",
          focus,
        )}
      >
        <RotateCcw className="size-3.5" />
      </button>
    </div>
  );
}

/** Height a measured frame holds before its document reports in, so the page does not jump when it does. */
const frameFallback: Record<Fit, number> = { compact: 240, sheet: 420, drop: 540, broad: 420 };

/**
 * The specimen in a document of its own, at a true CSS width: the part's own
 * breakpoints apply and the child's innerWidth is exactly the width named.
 * If the column is narrower than that, the frame is scaled down whole, and
 * says so. Changing width only restyles the frame; the document stays
 * mounted, so whatever the reader did (paid, picked, dragged) carries across.
 * Nothing is written to storage.
 */
function MeasuredFrame({ part, state, width, stock, note }: { part: Part; state: string; width: Width; stock: Stock; note?: React.ReactNode }) {
  const fit = fitOf(part.id);
  const holder = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [avail, setAvail] = useState(0);
  const [h, setH] = useState<number | null>(null);
  const [replay, setReplay] = useState(0);
  useLayoutEffect(() => {
    const el = holder.current;
    if (!el) return;
    setAvail(Math.floor(el.clientWidth - 24));
    const ro = new ResizeObserver(([e]) => setAvail(Math.floor(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // the frame's document carries its own stock on its root
  const ink = useCallback(() => {
    const root = frame.current?.contentDocument?.documentElement;
    if (!root) return;
    root.dataset.stock = stock;
    root.classList.toggle("dark", stock === "ink");
    root.classList.toggle("light", stock === "paper");
  }, [stock]);
  useEffect(ink, [ink]);
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.source !== frame.current?.contentWindow) return;
      const d = e.data as { type?: string; h?: number } | null;
      if (d?.type !== "preview:height" || typeof d.h !== "number") return;
      ink();
      setH(d.h);
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, [ink]);
  const px = WIDTHS.find((w) => w.id === width)?.px ?? avail;
  const scale = avail > 0 && px > avail ? avail / px : 1;
  const height = h ?? frameFallback[fit];
  const label = avail > 0 && (
    <span className="font-mono text-[12px] leading-[17px] text-muted-foreground tabular">
      {px} CSS px{scale < 1 && ` at ${Math.round(scale * 100)}%`}
    </span>
  );
  return (
    <div className={cn(stageSurface, hair, "bg-background dark:bg-background")}>
      <StageRow note={note} label={label} onReplay={() => (setH(null), setReplay((r) => r + 1))} />
      <div ref={holder} className="relative px-3 pb-3">
        <div
          style={{ width: avail > 0 ? px * scale : "100%", height: height * scale }}
          className={cn("mx-auto overflow-hidden rounded-[14px] bg-card", hair)}
        >
          <iframe
            key={replay}
            ref={frame}
            onLoad={ink}
            title={`${part.name} at ${px} CSS px`}
            src={`/preview/${part.id}?state=${encodeURIComponent(state)}`}
            style={{ width: avail > 0 ? px : "100%", height, transform: scale < 1 ? `scale(${scale})` : undefined, transformOrigin: "0 0" }}
            className={cn("block border-0 bg-card transition-opacity duration-(--tempo-swap) ease-(--ease-quiet) motion-reduce:transition-none", h ? "opacity-100" : "opacity-0")}
          />
        </div>
      </div>
    </div>
  );
}

/** One specimen on its stage, sized to its job, with a replay control; the same stage serves the main preview and every example. */
function Frame({ part, state, stock, note }: { part: Part; state: string; stock?: Stock; note?: React.ReactNode }) {
  const demo = demos[part.id];
  const reduce = useReducedMotion();
  const [replay, setReplay] = useState(0);
  return (
    <div className={cn(stageSurface, hair, stockClass(stock))}>
      <div aria-hidden className="dot-ground pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_center,black,transparent_72%)]" />
      <StageRow note={note} onReplay={() => setReplay((r) => r + 1)} />
      <div className={cn("relative flex justify-center", fitArea[fitOf(part.id)])}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div
          key={replay}
          className="relative w-full min-w-0"
          // reduced motion: the replayed specimen is simply there, final frame first
          initial={reduce ? false : { opacity: 0, scale: 0.985, y: 6, filter: "blur(2px)" }}
          animate={{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)", transition: reduce ? { duration: 0 } : { type: "spring", bounce: 0, visualDuration: 0.5 } }}
          exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, scale: 0.99, filter: "blur(2px)", transition: { duration: 0.22, ease: [0.2, 0.8, 0.12, 1] } }}
        >
          <demo.Proof state={state} />
        </motion.div>
      </AnimatePresence>
      </div>
    </div>
  );
}

function PreviewCode({
  part,
  usage,
  width,
  setWidth,
  note,
  className,
}: {
  part: Part;
  usage?: Usage;
  width: Width;
  setWidth: (w: Width) => void;
  note?: React.ReactNode;
  className?: string;
}) {
  const code = usage ? `${usage.imports}\n\n${usage.code}` : undefined;
  const [tab, setTab] = useState("preview");
  // the first narrow width moves the specimen into a measured frame; it stays
  // there, at every width, so later switches keep what the reader did
  const [framed, setFramed] = useState(false);
  // the preview's own stock; until chosen it follows the site theme
  const { resolvedTheme } = useTheme();
  const [own, setOwn] = useState<Stock | null>(null);
  const stock: Stock = own ?? (resolvedTheme === "dark" ? "ink" : "paper");
  const state = part.states[0]?.id ?? "default";
  return (
    <Tabs variant="underline" value={tab} onValueChange={(v) => setTab(String(v))} className={cn("flex min-w-0 flex-col gap-2 sm:gap-3", className)}>
      <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-2">
        <TabsList aria-label={`${part.name} preview`}>
          <TabsTab value="preview">Preview</TabsTab>
          <TabsTab value="code">Code</TabsTab>
        </TabsList>
        <div className="flex items-center gap-2 pb-1">
          {tab === "preview" && (
            <div role="group" aria-label="Preview width" className="hidden items-center gap-0.5 rounded-[10px] p-0.5 shadow-[inset_0_0_0_0.5px_rgb(from_var(--foreground)_r_g_b/0.18)] sm:flex">
              {WIDTHS.map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={width === id}
                  // the one reset this control can cause is named before it happens
                  aria-label={!framed && id !== "wide" ? `${label}. Restarts the demo once` : label}
                  title={!framed && id !== "wide" ? `${label} · restarts the demo once` : label}
                  onClick={() => {
                    if (id !== "wide") setFramed(true);
                    setWidth(id);
                  }}
                  className={cn(
                    "grid size-7 place-items-center rounded-[8px] quiet",
                    width === id ? "bg-foreground/[0.08] text-foreground" : "text-muted-foreground hover:text-foreground",
                    focus,
                  )}
                >
                  <Icon className="size-3.5" />
                </button>
              ))}
            </div>
          )}
          {tab === "preview" && (
            <div role="radiogroup" aria-label="Preview stock" className="flex h-8 items-center gap-0.5 rounded-[10px] p-0.5 shadow-[inset_0_0_0_0.5px_rgb(from_var(--foreground)_r_g_b/0.18)]">
              {(["paper", "ink"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  role="radio"
                  aria-checked={stock === k}
                  tabIndex={stock === k ? 0 : -1}
                  onClick={() => setOwn(k)}
                  onKeyDown={(e) => {
                    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return;
                    e.preventDefault();
                    const next = k === "paper" ? "ink" : "paper";
                    setOwn(next);
                    (e.currentTarget.parentElement?.querySelector(`[data-stock="${next}"]`) as HTMLElement | null)?.focus();
                  }}
                  data-stock={k}
                  className={cn(
                    "flex h-7 items-center gap-1.5 rounded-[8px] px-2 text-[12px] quiet",
                    stock === k ? "bg-foreground/[0.08] text-foreground" : "text-muted-foreground hover:text-foreground",
                    focus,
                  )}
                >
                  <span aria-hidden className={cn("size-2.5 rounded-full shadow-[inset_0_0_0_0.5px_rgb(from_var(--foreground)_r_g_b/0.4)]", k === "paper" ? "bg-[#f7f6f3]" : "bg-[#100f0e]")} />
                  {k === "paper" ? "Paper" : "Ink"}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
      {/* kept mounted, so a look at the code does not undo what was done in the preview */}
      <TabsPanel value="preview" keepMounted>
        {framed ? (
          <MeasuredFrame part={part} state={state} width={width} stock={stock} note={note} />
        ) : (
          <Frame part={part} state={state} stock={own ?? undefined} note={note} />
        )}
        <p className="mt-3 max-w-[640px] px-1 text-[14px] leading-5 text-muted-foreground text-pretty">
          {part.behaviour}
          {part.motion.length > 0 && (
            <>
              {" "}
              <a href="#motion" className="whitespace-nowrap text-foreground underline decoration-foreground/40 decoration-1 underline-offset-[3px] quiet hover:decoration-foreground">
                Timings
              </a>
            </>
          )}
        </p>
      </TabsPanel>
      <TabsPanel value="code">{code ? <CodeBlock code={code} /> : <p className="text-[14px] text-muted-foreground">See Usage below.</p>}</TabsPanel>
    </Tabs>
  );
}

/**
 * Taking it home, directly under the object: the install command and the
 * agent prompt, side by side. The full installation (CLI and manual) is one
 * jump away, linked from the top of the page.
 */
function TakeIt({ part, pm, className }: { part: Part; pm: PM; className?: string }) {
  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      {/* the install command, beside the thing it installs */}
      <InstallChip id={part.id} pm={pm} />
      <CopyButton
        value={agentPrompt(part)}
        variant="label"
        label="Copy prompt for your agent"
        className="rounded-[10px] bg-transparent pr-3 pl-2.5 text-[13px] font-normal shadow-[inset_0_0_0_0.5px_rgb(from_var(--foreground)_r_g_b/0.18)] hover:bg-foreground/[0.04]"
      >
        Copy prompt
      </CopyButton>
    </div>
  );
}

function StepDot({ n }: { n: number }) {
  return (
    <span className="absolute top-0 -left-[34px] flex size-5 items-center justify-center rounded-full bg-background font-mono text-[11px] text-muted-foreground shadow-[inset_0_0_0_0.5px_rgb(from_var(--foreground)_r_g_b/0.25)]">
      {n}
    </span>
  );
}

/** The files a part is made of, one at a time, each with its own copy button. */
function Files({ files }: { files: PartFile[] }) {
  const [at, setAt] = useState(0);
  const [open, setOpen] = useState(false);
  const file = files[at];
  const long = file.code.split("\n").length > 14;
  return (
    <div data-copy-surface className={cn("overflow-clip rounded-[14px] bg-muted/60 [--copy-surface-border:0px] [--copy-tag-surface:color-mix(in_oklab,var(--muted)_60%,var(--background))]", hair)}>
      <div className="flex items-center justify-between gap-3 border-b-[0.5px] border-foreground/10 py-1.5 pr-2 pl-2.5">
        <div role="radiogroup" aria-label="File" className="flex min-w-0 flex-wrap items-center gap-0.5">
          {files.map((f, i) => (
            <button
              key={f.name}
              type="button"
              role="radio"
              aria-checked={i === at}
              onClick={() => setAt(i)}
              className={cn(
                "rounded-[7px] px-2 py-1 font-mono text-[12px] quiet",
                focus,
                i === at ? "bg-background text-foreground shadow-[inset_0_0_0_0.5px_rgb(from_var(--foreground)_r_g_b/0.16)]" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {f.name}
            </button>
          ))}
        </div>
        <CopyButton key={file.name} value={file.code} label={`Copy ${file.name}`} className="self-start" />
      </div>
      <div className="relative">
        <div role="region" aria-label={file.name} tabIndex={0} className={cn("focus-visible:-outline-offset-2", long && !open ? "max-h-[260px] overflow-hidden" : "overflow-x-auto", focus)}>
          <Code source={file.code} className="w-max min-w-full py-4 pr-4" />
        </div>
        {long && !open && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex h-28 items-end justify-center bg-gradient-to-t from-muted via-muted/80 to-transparent pb-4">
            <button
              type="button"
              onClick={() => setOpen(true)}
              className={cn(
                "pointer-events-auto flex items-center gap-1.5 rounded-full bg-background px-3.5 py-1.5 text-[13px] font-medium shadow-[inset_0_0_0_0.5px_rgb(from_var(--foreground)_r_g_b/0.2),0_1px_2px_rgb(0_0_0/0.05)] quiet active:scale-[0.96]",
                focus,
              )}
            >
              Expand <ChevronDown className="size-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

const Mono = ({ children }: { children: React.ReactNode }) => <code className="rounded-[5px] bg-muted px-1.5 py-0.5 font-mono text-[12.5px]">{children}</code>;

function Installation({ part, files, pm, setPm }: { part: Part; files: PartFile[]; pm: PM; setPm: (p: PM) => void }) {
  let n = 0;
  return (
    <Tabs variant="underline" defaultValue={REGISTRY_LIVE ? "cli" : "manual"} className="flex flex-col gap-3">
      <TabsList aria-label="Installation method">
        <TabsTab value="cli">CLI</TabsTab>
        <TabsTab value="manual">Manual</TabsTab>
      </TabsList>
      <TabsPanel value="cli">
        {REGISTRY_LIVE ? (
          <div className="flex flex-col gap-3">
            <Command cmd={addCmd(pm, part.id)} pm={pm} setPm={setPm} />
            {part.setup && (
              <>
                <p className="mt-2 text-[14px] font-medium">{part.setup.say}</p>
                <CodeBlock code={part.setup.code} label="Copy setup" />
              </>
            )}
          </div>
        ) : (
          <RegistryPending />
        )}
      </TabsPanel>
      <TabsPanel value="manual">
        <ol className="ml-2.5 flex flex-col gap-7 border-l-[0.5px] border-foreground/15 pl-6">
          {part.deps.length > 0 && (
            <li className="relative">
              <StepDot n={++n} />
              <p className="mb-3 text-[14px] font-medium">Install the dependencies</p>
              <Command cmd={depCmd(pm, part.deps)} pm={pm} setPm={setPm} />
            </li>
          )}
          <li className="relative">
            <StepDot n={++n} />
            <p className="mb-3 text-[14px] font-medium">
              Copy {files.length > 1 ? `these ${files.length} files` : "this file"} into <Mono>{FOLDER}</Mono>
            </p>
            <Files files={files} />
          </li>
          {part.setup && (
            <li className="relative">
              <StepDot n={++n} />
              <p className="mb-3 text-[14px] font-medium">{part.setup.say}</p>
              <CodeBlock code={part.setup.code} label="Copy setup" />
            </li>
          )}
        </ol>
      </TabsPanel>
      <p className="text-[14px] leading-[22px] text-muted-foreground text-pretty">
        Your project needs{" "}
        <a href="/installation" className={cn("rounded-[4px] text-foreground underline decoration-foreground/40 underline-offset-[3px] quiet hover:decoration-foreground", focus)}>
          Tailwind CSS 4 and shadcn set up
        </a>
        . The colours come from{" "}
        <a href="/theming" className={cn("rounded-[4px] text-foreground underline decoration-foreground/40 underline-offset-[3px] quiet hover:decoration-foreground", focus)}>
          your own theme
        </a>
        , and nothing outside <Mono>{FOLDER}</Mono> is changed.
      </p>
    </Tabs>
  );
}

export function Table({ head, rows }: { head: string[]; rows: React.ReactNode[][] }) {
  return (
    <div className={cn("overflow-x-auto rounded-[14px]", hair)}>
      <table className="w-full border-collapse text-left text-[14px] leading-5">
        <thead>
          <tr className="border-b-[0.5px] border-foreground/12">
            {head.map((h) => (
              <th key={h} scope="col" className="px-4 py-2.5 text-[12.5px] font-medium text-muted-foreground">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b-[0.5px] border-foreground/8 align-top last:border-0">
              {r.map((c, j) => (
                <td
                  key={j}
                  className={cn(
                    "px-4 py-3 leading-5",
                    j === 0 ? "font-mono text-[12.5px] text-foreground max-sm:min-w-[132px] sm:whitespace-nowrap" : j === 1 && head.length > 2 ? "font-mono text-[12px] text-muted-foreground" : "text-muted-foreground",
                  )}
                >
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ---------- side rails ---------- */

export function Sidebar({ current, className }: { current: string; className?: string }) {
  const link = cn("rounded-lg px-2.5 py-1.5 text-[13.5px] text-muted-foreground quiet hover:text-foreground", focus);
  const rail = useRef<HTMLElement>(null);
  const [edge, setEdge] = useState({ top: false, bottom: false });
  // the current part must be visible in its own list: if it falls outside the
  // rail's 20 px inner margins, scroll only the rail so it sits a third down
  useLayoutEffect(() => {
    const el = rail.current;
    if (!el || el.scrollHeight <= el.clientHeight) return;
    const link = el.querySelector<HTMLElement>('[aria-current="page"]');
    if (!link) return;
    const r = link.getBoundingClientRect();
    const b = el.getBoundingClientRect();
    if (r.top < b.top + 20 || r.bottom > b.bottom - 20) el.scrollTop += r.top - b.top - el.clientHeight / 3;
  }, [current]);
  // a 16 px fade at an end only while there is more list past it
  useEffect(() => {
    const el = rail.current;
    if (!el) return;
    const read = () =>
      setEdge({ top: el.scrollTop > 1, bottom: el.scrollTop + el.clientHeight < el.scrollHeight - 1 });
    read();
    el.addEventListener("scroll", read, { passive: true });
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", read);
      ro.disconnect();
    };
  }, []);
  const mask = `linear-gradient(to bottom, ${edge.top ? "transparent, black 16px" : "black, black"}, ${edge.bottom ? "black calc(100% - 16px), transparent" : "black"})`;
  return (
    <nav
      ref={rail}
      aria-label="Components"
      style={{ maskImage: mask }}
      // no fade over a focused link, and the native scrollbar back where the system asks for one
      className={cn(
        "hidden [scrollbar-width:none] has-[:focus-visible]:[mask-image:none]! forced-colors:[mask-image:none]! forced-colors:[scrollbar-width:auto] lg:sticky lg:top-20 lg:block lg:max-h-[calc(100dvh-6rem)] lg:self-start lg:overflow-y-auto lg:px-1 lg:pt-1 lg:pb-10",
        className,
      )}
    >
      <div className="flex flex-col gap-7">
        <div className="flex flex-col gap-0.5">
          <p className="px-2.5 pb-1.5 text-[12px] font-medium text-muted-foreground">Getting started</p>
          {[
            ["Installation", "/installation"],
            ["Theming", "/theming"],
            ["All components", "/components"],
            ["For agents", "/agents"],
          ].map(([l, h]) => (
            <a key={l} href={h} aria-current={h === `/${current}` ? "page" : undefined} className={cn(link, "aria-[current=page]:bg-foreground/[0.05] aria-[current=page]:font-medium aria-[current=page]:text-foreground")}>
              {l}
            </a>
          ))}
        </div>
        {groups.map((g) => (
          <div key={g.id} className="flex flex-col gap-0.5">
            <p className="px-2.5 pb-1.5 text-[12px] font-medium text-muted-foreground">{g.title}</p>
            {g.demos.map((d) => (
              <a
                key={d.part.id}
                href={`/components/${d.part.id}`}
                aria-current={d.part.id === current ? "page" : undefined}
                className={cn(link, "aria-[current=page]:bg-foreground/[0.05] aria-[current=page]:font-medium aria-[current=page]:text-foreground")}
              >
                {d.part.name}
              </a>
            ))}
          </div>
        ))}
      </div>
    </nav>
  );
}

/** Where a heading counts as being read: headings land at 96, plus a little slack. */
const READ_LINE = 104;

/**
 * The outline. The current section is the last heading whose top has passed
 * the read line, so it is right in both directions and for headings that sit
 * close together. Offsets are cached and rebuilt only when the page changes
 * size (fonts, preview width, Code, expanded source); a scroll costs one
 * lookup per frame. A followed link wins at once; the next manual scroll hands
 * the choice back to geometry.
 */
export function OnThisPage({ items, className }: { items: [id: string, label: string, sub?: boolean][]; className?: string }) {
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    let offsets: [string, number][] = [];
    const measure = () => {
      offsets = [];
      for (const [id] of items) {
        const el = document.getElementById(id);
        if (el) offsets.push([id, el.getBoundingClientRect().top + window.scrollY]);
      }
    };
    let held = false;
    let raf = 0;
    const pick = () => {
      raf = 0;
      if (held) return;
      const y = window.scrollY;
      let current: string | null = null;
      for (const [id, top] of offsets) if (top - y <= READ_LINE) current = id;
      // at the very end the last section may never reach the line: the last heading on screen wins
      if (y + window.innerHeight >= document.documentElement.scrollHeight - 2) {
        for (const [id, top] of offsets) if (top - y < window.innerHeight) current = id;
      }
      setActive(current);
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(pick);
    };
    const follow = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      if (!offsets.some(([i]) => i === id)) return;
      held = true;
      setActive(id);
    };
    const release = () => {
      held = false;
    };
    measure();
    if (location.hash) follow();
    else pick();
    const ro = new ResizeObserver(() => {
      measure();
      schedule();
    });
    ro.observe(document.body);
    document.fonts?.ready.then(() => {
      measure();
      schedule();
    });
    const manual = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("hashchange", follow);
    for (const ev of manual) window.addEventListener(ev, release, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("hashchange", follow);
      for (const ev of manual) window.removeEventListener(ev, release);
    };
  }, [items]);
  return (
    <nav
      aria-label="On this page"
      className={cn("hidden overscroll-contain [scrollbar-width:thin] xl:sticky xl:top-24 xl:block xl:max-h-[calc(100dvh-112px)] xl:self-start xl:overflow-y-auto xl:px-1 xl:pb-4", className)}
    >
      <p className="mb-3 text-[12px] font-medium text-muted-foreground">On this page</p>
      <ul className="flex flex-col gap-0.5">
        {items.map(([id, label, sub]) => (
          <li key={id}>
            <a
              href={`#${id}`}
              aria-current={active === id ? "location" : undefined}
              className={cn(
                "group/toc relative block rounded-[6px] py-1 pl-5 text-[13px] leading-5 text-muted-foreground quiet hover:text-foreground aria-[current=location]:text-foreground",
                sub && "pl-8",
                focus,
              )}
            >
              {/* the same short ink rule the index uses to mark where you are */}
              <span aria-hidden className={cn("absolute top-[13px] h-[2px] w-[14px] rounded-full bg-foreground opacity-0 group-aria-[current=location]/toc:opacity-100", sub ? "left-3" : "left-0")} />
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** The package manager the reader uses, remembered from page to page. */
export function usePm() {
  const [pm, setPm] = useState<PM>("pnpm");
  useEffect(() => {
    const saved = localStorage.getItem("pm") as PM | null;
    if (saved && (PMS as readonly string[]).includes(saved)) setPm(saved);
  }, []);
  const choose = (p: PM) => {
    setPm(p);
    localStorage.setItem("pm", p);
  };
  return [pm, choose] as const;
}

/* ---------- the page ---------- */

export function PartPage({ id, files }: { id: string; files: PartFile[] }) {
  const demo = demos[id];
  const i = demoList.indexOf(demo);
  const part = { ...demo.part, no: i + 1 } as Part;
  const usage = demo.part.usage;
  const prev = demoList[i - 1];
  const next = demoList[i + 1];
  const examples = part.states.slice(1);
  const [pm, choosePm] = usePm();

  const toc = useMemo(() => {
    const t: [string, string, boolean?][] = [["installation", "Installation"]];
    if (usage) t.push(["usage", "Usage"]);
    if (demo.part.rules.length) t.push(["when", "When and how to use it"]);
    const ex = demo.part.states.slice(1);
    if (ex.length) {
      t.push(["examples", "Examples"]);
      ex.forEach((e) => t.push([`example-${e.id}`, e.label, true]));
    }
    if (demo.part.props.length) t.push(["api", "API reference"]);
    if (demo.part.keys.length) t.push(["accessibility", "Accessibility"]);
    if (demo.part.motion.length) t.push(["motion", "Motion"]);
    return t;
  }, [demo, usage]);

  const group = groups.find((g) => g.demos.includes(demo));
  const note = TRY[id];
  const [width, setWidth] = useState<Width>("wide");
  // broad specimens, and the 768 px frame, borrow the margin on a wide screen
  const spread = fitOf(id) === "broad" || width === "tablet";

  const arrow = cn(
    "flex size-8 items-center justify-center rounded-[10px] text-muted-foreground shadow-[inset_0_0_0_0.5px_rgb(from_var(--foreground)_r_g_b/0.18)] quiet hover:text-foreground active:scale-[0.96]",
    focus,
  );

  return (
    // 196 nav · 32 · 808 work · 28 · 176 margin, at 1440
    <div className="mx-auto grid max-w-[1320px] grid-cols-1 px-4 pt-3 pb-24 sm:px-10 sm:pt-8 lg:grid-cols-[196px_32px_minmax(0,1fr)] xl:grid-cols-[196px_32px_minmax(0,808px)_28px_176px] xl:justify-center">
      <Sidebar current={id} className="lg:col-start-1 lg:row-span-2 lg:row-start-1" />

      {/* the specimen first: title, the object at its own size, and how to take it */}
      <section aria-labelledby="part-title" className="grid min-w-0 grid-cols-1 lg:col-start-3 lg:row-start-1 xl:col-end-6 xl:grid-cols-[minmax(0,808px)_28px_176px]">
        <header className="min-w-0 xl:col-start-1 xl:row-start-1">
          <div className="flex h-6 items-center justify-between gap-3 text-[14px] leading-5 text-muted-foreground sm:h-8">
            <p className="min-w-0 truncate tabular">
              {group && (
                <a href={`/components?group=${group.id}`} className={cn("rounded-[4px] quiet hover:text-foreground", focus)}>
                  {group.title}
                </a>
              )}
              <span aria-hidden> / </span>
              <span className="sr-only">, part </span>
              {String(i + 1).padStart(2, "0")} of {demoList.length}
            </p>
            <div className="flex shrink-0 items-center gap-1.5">
              {/* the hurried reader's way straight to the command */}
              <a
                href="#installation"
                className={cn("-my-1.5 flex items-center gap-1 rounded-[8px] px-2 py-1.5 text-foreground underline decoration-foreground/40 decoration-1 underline-offset-[3px] quiet hover:decoration-foreground", focus)}
              >
                Installation
                <ArrowDown aria-hidden className="size-3.5" />
              </a>
              {prev && (
                <a href={`/components/${prev.part.id}`} aria-label={`Previous: ${prev.part.name}`} className={cn(arrow, "hidden sm:flex")}>
                  <ArrowLeft className="size-3.5" />
                </a>
              )}
              {next && (
                <a href={`/components/${next.part.id}`} aria-label={`Next: ${next.part.name}`} className={cn(arrow, "hidden sm:flex")}>
                  <ArrowRight className="size-3.5" />
                </a>
              )}
            </div>
          </div>
          <h1 id="part-title" className="mt-0.5 text-[36px] leading-[40px] font-semibold tracking-[-0.03em] text-balance">
            {part.name}
          </h1>
          <p className="mt-1.5 max-w-[600px] text-[16px] leading-[25px] text-muted-foreground text-pretty sm:mt-2">{part.purpose}</p>
        </header>

        {note && (
          <MarginNote tick={!spread} className={cn("hidden xl:col-start-3 xl:block", spread ? "xl:row-start-1 xl:self-end xl:pb-1" : "xl:row-start-2 xl:pt-[62px]")}>
            {note}
          </MarginNote>
        )}

        <PreviewCode
          part={part}
          usage={usage}
          width={width}
          setWidth={setWidth}
          note={note}
          className={cn("mt-3 sm:mt-7 xl:col-start-1 xl:row-start-2", spread && "xl:col-end-4")}
        />

        <TakeIt part={part} pm={pm} className="mt-4 xl:col-start-1 xl:row-start-3" />
      </section>

      <article className="min-w-0 lg:col-start-3 lg:row-start-2">
        <Heading id="installation">Installation</Heading>
        <Installation part={part} files={files} pm={pm} setPm={choosePm} />

        {usage && (
          <>
            <Heading id="usage">Usage</Heading>
            <div className="flex flex-col gap-3">
              <CodeBlock code={usage.imports} label="Copy imports" />
              <CodeBlock code={usage.code} label="Copy usage" />
            </div>
          </>
        )}

        {part.rules.length > 0 && (
          <>
            <Heading id="when">When and how to use it</Heading>
            <ul className="flex max-w-[680px] flex-col gap-2.5">
              {part.rules.map((r) => (
                <li key={r} className="relative pl-5 text-[15px] leading-[24px] text-pretty text-muted-foreground before:absolute before:top-[11px] before:left-0.5 before:size-[5px] before:rounded-full before:bg-foreground/55">
                  {r}
                </li>
              ))}
            </ul>
          </>
        )}

        {examples.length > 0 && (
          <>
            <Heading id="examples">Examples</Heading>
            {examples.map((e) => (
              <div key={e.id}>
                <Heading id={`example-${e.id}`} level={3}>
                  {e.label}
                </Heading>
                <Frame part={part} state={e.id} />
              </div>
            ))}
          </>
        )}

        {part.props.length > 0 && (
          <>
            <Heading id="api">API reference</Heading>
            <Table head={["Prop", "Type", "Description"]} rows={part.props.map(([n, t, d]) => [n, t, d])} />
          </>
        )}

        {part.keys.length > 0 && (
          <>
            <Heading id="accessibility">Accessibility</Heading>
            <Table head={["Key", "Action"]} rows={part.keys.map(([k, a]) => [k, a])} />
          </>
        )}

        {part.motion.length > 0 && (
          <>
            <Heading id="motion">Motion</Heading>
            <Table head={["Moment", "Values"]} rows={part.motion.map(([m, v]) => [m, v])} />
          </>
        )}

        <nav aria-label="Next and previous" className="mt-16 grid grid-cols-2 gap-3 border-t-[0.5px] border-foreground/12 pt-6">
          {prev ? (
            <a href={`/components/${prev.part.id}`} className={cn("flex flex-col gap-1 rounded-[14px] p-3 quiet hover:bg-foreground/[0.03]", focus)}>
              <span className="flex items-center gap-1 text-[12.5px] text-muted-foreground">
                <ArrowLeft className="size-3" aria-hidden /> Previous
              </span>
              <span className="text-[14.5px] font-medium">{prev.part.name}</span>
            </a>
          ) : (
            <span />
          )}
          {next && (
            <a href={`/components/${next.part.id}`} className={cn("flex flex-col items-end gap-1 rounded-[14px] p-3 text-right quiet hover:bg-foreground/[0.03]", focus)}>
              <span className="flex items-center gap-1 text-[12.5px] text-muted-foreground">
                Next <ArrowRight className="size-3" aria-hidden />
              </span>
              <span className="text-[14.5px] font-medium">{next.part.name}</span>
            </a>
          )}
        </nav>
      </article>

      <OnThisPage items={toc} className="xl:col-start-5 xl:row-start-2 xl:mt-14" />
    </div>
  );
}

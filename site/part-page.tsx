"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ChevronDown, Monitor, RotateCcw, Smartphone, Tablet } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import { CopyButton } from "@/registry/moonlit/copy-button";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/registry/moonlit/tabs";
import { Code } from "@/site/code";
import { demos } from "@/site/demos";
import { CodeBlock, Command, focus, hair, Heading, OnThisPage, Sidebar, Table, usePm } from "@/site/docs";
import { A } from "@/site/letter";
import { lightGroups, lightParts } from "@/site/light";
import { agentPrompt, installCommand, FOLDER, type PM } from "@/site/prompt";
import type { PartFile } from "@/site/registry";
import { SOURCE_URL, tellUs } from "@/site/config";
import type { Part } from "@/site/parts/types";
import { useTheme } from "@/registry/moonlit/use-theme";
import { fitArea, fitOf, type Fit } from "@/site/preview-stage";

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

const stageSurface =
  // on ink the stage sits a step below the sheets, so a card in the demo reads as a sheet
  "relative flex flex-col overflow-hidden rounded-[18px] bg-card text-foreground transition-colors duration-[120ms] ease-[cubic-bezier(.2,0,0,1)] motion-reduce:transition-none dark:bg-background";

/** The stage's top line: what the frame measures, and Replay. */
function StageRow({ label, onReplay }: { label?: React.ReactNode; onReplay: () => void }) {
  return (
    <div className="relative z-10 flex items-start gap-3 py-1.5 pr-1.5 pl-4 sm:pl-5">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 pt-1.5">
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
function MeasuredFrame({ part, state, width, stock }: { part: Part; state: string; width: Width; stock: Stock }) {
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
      <StageRow label={label} onReplay={() => (setH(null), setReplay((r) => r + 1))} />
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
            src={`/preview/${part.id}/${encodeURIComponent(state)}`}
            style={{ width: avail > 0 ? px : "100%", height, transform: scale < 1 ? `scale(${scale})` : undefined, transformOrigin: "0 0" }}
            className={cn("block border-0 bg-card transition-opacity duration-(--tempo-swap) ease-(--ease-quiet) motion-reduce:transition-none", h ? "opacity-100" : "opacity-0")}
          />
        </div>
      </div>
    </div>
  );
}

/** One specimen on its stage, sized to its job, with a replay control; the same stage serves the main preview and every example. */
function Frame({ part, state, stock }: { part: Part; state: string; stock?: Stock }) {
  const demo = demos[part.id];
  const reduce = useReducedMotion();
  const [replay, setReplay] = useState(0);
  return (
    <div className={cn(stageSurface, hair, stockClass(stock))}>
      <div aria-hidden className="dot-ground pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_center,black,transparent_72%)]" />
      <StageRow onReplay={() => setReplay((r) => r + 1)} />
      <div className={cn("relative flex justify-center", fitArea[fitOf(part.id)])}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div
          key={replay}
          className="relative w-full min-w-0"
          // an example's links lead nowhere: pressing one must not throw the reader to the top of the page
          onClickCapture={(e) => (e.target as Element).closest("a")?.getAttribute("href") === "#" && e.preventDefault()}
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
  width,
  setWidth,
  className,
}: {
  part: Part;
  width: Width;
  setWidth: (w: Width) => void;
  className?: string;
}) {
  const [tab, setTab] = useState("preview");
  // the first narrow width moves the specimen into a measured frame; it stays
  // there, at every width, so later switches keep what the reader did
  const [framed, setFramed] = useState(false);
  // the preview's own stock; until chosen it follows the site theme
  const { resolvedTheme } = useTheme();
  const [own, setOwn] = useState<Stock | null>(null);
  const stock: Stock = own ?? (resolvedTheme === "dark" ? "ink" : "paper");
  const state = part.states[0].id;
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
            <div role="radiogroup" aria-label="Preview in" className="flex h-8 items-center gap-0.5 rounded-[10px] p-0.5 shadow-[inset_0_0_0_0.5px_rgb(from_var(--foreground)_r_g_b/0.18)]">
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
                  <span aria-hidden className={cn("size-2.5 rounded-full shadow-[inset_0_0_0_0.5px_rgb(from_var(--foreground)_r_g_b/0.4)]", k === "paper" ? "bg-[#fafafb]" : "bg-[#0a0b0e]")} />
                  {k === "paper" ? "Light" : "Dark"}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
      {/* kept mounted, so a look at the code does not undo what was done in the preview */}
      <TabsPanel value="preview" keepMounted>
        {framed ? (
          <MeasuredFrame part={part} state={state} width={width} stock={stock} />
        ) : (
          <Frame part={part} state={state} stock={own ?? undefined} />
        )}
        <p className="mt-3 max-w-[640px] px-1 text-[14px] leading-5 text-muted-foreground text-pretty">
          {part.behaviour}
          {" "}
          <a href="#motion" className="whitespace-nowrap text-foreground underline decoration-foreground/40 decoration-1 underline-offset-[3px] quiet hover:decoration-foreground">
            Timings
          </a>
        </p>
      </TabsPanel>
      <TabsPanel value="code">
        <CodeBlock code={`${part.usage.imports}\n\n${part.usage.code}`} />
      </TabsPanel>
    </Tabs>
  );
}

/**
 * Taking it home, directly under the object: the install command and the
 * agent prompt, side by side. The full installation (CLI and manual) is one
 * jump away, linked from the top of the page.
 */
function TakeIt({ part, pm, className }: { part: Part; pm: PM; className?: string }) {
  const install = installCommand(part.id, pm);
  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      {/* the install command, beside the thing it installs */}
      <div data-copy-surface className="flex h-8 max-w-full min-w-0 items-center gap-1 rounded-[10px] pr-0.5 pl-3 font-mono sm:max-w-[520px] text-[12px] text-muted-foreground shadow-[inset_0_0_0_0.5px_rgb(from_var(--foreground)_r_g_b/0.18)]">
        <span aria-hidden>$</span>
        <span className="truncate" title={install}>
          {install}
        </span>
        <CopyButton value={install} label={`Copy: ${install}`} />
      </div>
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
    <div data-copy-surface className={cn("overflow-clip rounded-[14px] bg-muted/60 [--copy-surface-border:0px]", hair)}>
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
    <Tabs variant="underline" defaultValue="cli" className="flex flex-col gap-3">
      <TabsList aria-label="Installation method">
        <TabsTab value="cli">CLI</TabsTab>
        <TabsTab value="manual">Manual</TabsTab>
      </TabsList>
      <TabsPanel value="cli">
        <div className="flex flex-col gap-3">
          <Command cmd={installCommand(part.id, pm)} pm={pm} setPm={setPm} />
          {part.setup && (
            <>
              <p className="mt-2 text-[14px] font-medium">{part.setup.say}</p>
              <CodeBlock code={part.setup.code} label="Copy setup" />
            </>
          )}
        </div>
      </TabsPanel>
      <TabsPanel value="manual">
        <ol className="ml-2.5 flex flex-col gap-7 border-l-[0.5px] border-foreground/15 pl-6">
          {part.deps.length > 0 && (
            <li className="relative">
              <StepDot n={++n} />
              <p className="mb-3 text-[14px] font-medium">Install the dependencies</p>
              <Command cmd={`${pm} ${pm === "npm" ? "install" : "add"} ${part.deps.join(" ")}`} pm={pm} setPm={setPm} />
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
        <A href="/installation">Tailwind CSS 4 and shadcn set up</A>
        . The colours come from{" "}
        <A href="/theming">your own theme</A>
        , and nothing outside <Mono>{FOLDER}</Mono> is changed.
      </p>
    </Tabs>
  );
}

export function PartPage({ part, files, called, goes }: {
  part: Part;
  files: PartFile[];
  /** What else it is known as. */
  called?: string;
  /** What to put beside it. */
  goes: { id: string; name: string; purpose: string }[];
}) {
  const id = part.id;
  const i = lightParts.findIndex((p) => p.id === id);
  const prev = lightParts[i - 1];
  const next = lightParts[i + 1];
  const examples = useMemo(() => part.states.slice(1), [part]);
  const [pm, choosePm] = usePm();

  const toc = useMemo(
    (): [string, string, boolean?][] => [
      ["installation", "Installation"],
      ["usage", "Usage"],
      ["when", "When and how to use it"],
      ...(examples.length ? [["examples", "Examples"] as const, ...examples.map((e) => [`example-${e.id}`, e.label, true] as const)] : []),
      ["api", "API reference"],
      ...(part.keys.length ? [["accessibility", "Accessibility"] as const] : []),
      ["motion", "Motion"],
      ["goes-with", "Goes well with"],
    ] as [string, string, boolean?][],
    [part, examples],
  );

  const group = lightGroups.find((g) => g.parts.includes(lightParts[i]))!;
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
            <p className="min-w-0 truncate">
              <a href="/components" className={cn("rounded-[4px] quiet hover:text-foreground", focus)}>
                Components
              </a>
              <span aria-hidden className="mx-1.5 opacity-50">/</span>
              <a href={`/components/${group.id}`} className={cn("rounded-[4px] quiet hover:text-foreground", focus)}>
                {group.title}
              </a>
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
                <a href={`/components/${prev.id}`} aria-label={`Previous: ${prev.name}`} className={cn(arrow, "hidden sm:flex")}>
                  <ArrowLeft className="size-3.5" />
                </a>
              )}
              {next && (
                <a href={`/components/${next.id}`} aria-label={`Next: ${next.name}`} className={cn(arrow, "hidden sm:flex")}>
                  <ArrowRight className="size-3.5" />
                </a>
              )}
            </div>
          </div>
          <h1 id="part-title" className="mt-0.5 text-[36px] leading-[40px] font-semibold tracking-[-0.03em] text-balance">
            {part.name}
          </h1>
          <p className="mt-1.5 max-w-[600px] text-[16px] leading-[25px] text-muted-foreground text-pretty sm:mt-2">{part.purpose}</p>
          {called && <p className="mt-1 text-[13.5px] leading-[21px] text-(--subtle-foreground)">Also called: {called}</p>}
        </header>

        <PreviewCode
          part={part}
          width={width}
          setWidth={setWidth}
          className={cn("mt-3 sm:mt-7 xl:col-start-1 xl:row-start-2", spread && "xl:col-end-4")}
        />

        <TakeIt part={part} pm={pm} className="mt-4 xl:col-start-1 xl:row-start-3" />
      </section>

      <article className="min-w-0 lg:col-start-3 lg:row-start-2">
        <Heading id="installation">Installation</Heading>
        <Installation part={part} files={files} pm={pm} setPm={choosePm} />

        <Heading id="usage">Usage</Heading>
        <div className="flex flex-col gap-3">
          <CodeBlock code={part.usage.imports} label="Copy imports" />
          <CodeBlock code={part.usage.code} label="Copy usage" />
        </div>

        <Heading id="when">When and how to use it</Heading>
        <ul className="flex max-w-[680px] flex-col gap-2.5">
          {part.rules.map((r) => (
            <li key={r} className="relative pl-5 text-[15px] leading-[24px] text-pretty text-muted-foreground before:absolute before:top-[11px] before:left-0.5 before:size-[5px] before:rounded-full before:bg-foreground/55">
              {r}
            </li>
          ))}
        </ul>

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

        <Heading id="api">API reference</Heading>
        <Table head={["Prop", "Type", "Description"]} rows={part.props} />

        {part.keys.length > 0 && (
          <>
            <Heading id="accessibility">Accessibility</Heading>
            <Table head={["Key", "Action"]} rows={part.keys} />
          </>
        )}

        <Heading id="motion">Motion</Heading>
        <Table head={["Moment", "Values"]} rows={part.motion} />

        <Heading id="goes-with">Goes well with</Heading>
        <ul className="-mx-3">
          {goes.map((g) => (
            <li key={g.id}>
              <a href={`/components/${g.id}`} className={cn("group/goes grid grid-cols-1 gap-x-6 rounded-[12px] px-3 py-2.5 text-[15px] leading-[23px] quiet hover:bg-foreground/[0.04] sm:grid-cols-[180px_minmax(0,1fr)]", focus)}>
                <span className="font-medium">{g.name}</span>
                <span className="text-muted-foreground text-pretty">{g.purpose}</span>
              </a>
            </li>
          ))}
        </ul>

        <p className="mt-16 flex flex-wrap gap-x-6 gap-y-1 text-[14px] leading-[22px] text-muted-foreground">
          {[
            ["See its code on GitHub", `${SOURCE_URL}/blob/main/${part.file}`],
            ["Something wrong with it?", tellUs(`${part.name}: `, `What happened, and what I expected:\n\n\nBrowser and device:\n`)],
          ].map(([say, href]) => (
            <a key={say} href={href} className={cn("rounded-[4px] py-1 underline decoration-foreground/30 underline-offset-[3px] quiet hover:text-foreground hover:decoration-foreground", focus)}>
              {say}
            </a>
          ))}
        </p>

        <nav aria-label="Next and previous" className="mt-6 grid grid-cols-2 gap-3 border-t-[0.5px] border-foreground/12 pt-6">
          {prev ? (
            <a href={`/components/${prev.id}`} className={cn("flex flex-col gap-1 rounded-[14px] p-3 quiet hover:bg-foreground/[0.03]", focus)}>
              <span className="flex items-center gap-1 text-[12.5px] text-muted-foreground">
                <ArrowLeft className="size-3" aria-hidden /> Previous
              </span>
              <span className="text-[14.5px] font-medium">{prev.name}</span>
            </a>
          ) : (
            <span />
          )}
          {next && (
            <a href={`/components/${next.id}`} className={cn("flex flex-col items-end gap-1 rounded-[14px] p-3 text-right quiet hover:bg-foreground/[0.03]", focus)}>
              <span className="flex items-center gap-1 text-[12.5px] text-muted-foreground">
                Next <ArrowRight className="size-3" aria-hidden />
              </span>
              <span className="text-[14.5px] font-medium">{next.name}</span>
            </a>
          )}
        </nav>
      </article>

      <OnThisPage items={toc} className="xl:col-start-5 xl:row-start-2 xl:mt-14" />
    </div>
  );
}

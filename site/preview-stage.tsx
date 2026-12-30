"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { demos } from "@/site/demos";

/**
 * How much room a specimen's job needs. The docs stage and the measured frame
 * both size from this, so a part opens at its own scale rather than in one box.
 * - compact: a control on its own; the stage hugs it.
 * - sheet: a small document or form, at its natural height.
 * - drop: something that opens a list or panel below; the object sits high,
 *   with room reserved underneath so the popup never spills over the caption.
 * - broad: imagery and data that read better wide; may borrow the margin.
 */
export type Fit = "compact" | "sheet" | "drop" | "broad";

const FITS: Record<string, Fit> = {
  button: "compact",
  copy: "compact",
  "theme-toggle": "compact",
  progress: "compact",
  meter: "compact",
  switch: "compact",
  checkbox: "compact",
  radio: "compact",
  stepper: "compact",
  slider: "compact",
  dial: "compact",
  otp: "compact",
  rating: "compact",
  tabs: "compact",
  pagination: "compact",
  tooltip: "compact",
  kbd: "compact",
  avatar: "compact",
  "split-button": "drop",
  combobox: "drop",
  select: "drop",
  date: "drop",
  dropdown: "drop",
  "context-menu": "drop",
  popover: "drop",
  hovercard: "drop",
  command: "drop",
  breadcrumb: "drop",
  tags: "drop",
  heatmap: "broad",
  prints: "broad",
  witness: "broad",
  measure: "broad",
  hours: "broad",
  folio: "broad",
  score: "broad",
  lightbox: "broad",
  filters: "broad",
  chart: "broad",
  table: "broad",
  compare: "broad",
  drawer: "broad",
  resizable: "broad",
  carousel: "broad",
  dialog: "broad",
  approval: "sheet",
  run: "broad",
  answer: "broad",
  inbox: "broad",
  dashboard: "broad",
  "sign-in": "broad",
  "notification-settings": "broad",
  "hero-live": "broad",
  changelog: "broad",
  footer: "broad",
  pricing: "broad",
  sidebar: "broad",
  prompt: "broad",
  colour: "sheet",
  time: "sheet",
  curve: "sheet",
  password: "sheet",
  range: "sheet",
  seats: "broad",
  shortcut: "broad",
  crop: "broad",
  "bar-chart": "sheet",
  kanban: "broad",
  donut: "sheet",
  uptime: "sheet",
  flow: "broad",
  gantt: "broad",
  surface: "sheet",
  "log-viewer": "broad",
  turntable: "sheet",
  highlighter: "sheet",
  fitted: "broad",
  picture: "sheet",
  weather: "sheet",
  loupe: "sheet",
  "music-box": "sheet",
  globe: "sheet",
  dock: "sheet",
  "live-pill": "compact",
  "bottom-sheet": "broad",
  notifications: "sheet",
  contents: "broad",
  tour: "broad",
  "radial-menu": "broad",
  thinking: "broad",
  "tool-call": "broad",
  "code-stream": "broad",
  context: "sheet",
  branches: "broad",
  voice: "broad",
  "team-members": "broad",
  "calendar-app": "broad",
  questions: "broad",
  "call-to-action": "broad",
  onboarding: "broad",
  features: "broad",
  "not-found": "broad",
  "chat-app": "broad",
  suggestions: "broad",
  "search-results": "broad",
  quotes: "broad",
  checkout: "broad",
  "order-tracking": "broad",
  invoice: "broad",
  billing: "broad",
  "file-library": "broad",
  booking: "broad",
  nights: "broad",
  replies: "broad",
  spending: "broad",
  subscriptions: "broad",
  "keep-in-touch": "broad",
  meetings: "broad",
  "home-energy": "broad",
  bookshelf: "broad",
  consent: "broad",
  "workspace-switcher": "broad",
  "action-sheet": "sheet",
  "swipe-list": "sheet",
  "tab-strip": "broad",
  "mega-menu": "broad",
  window: "broad",
  "floating-toolbar": "sheet",
  gradient: "sheet",
  wheel: "sheet",
  phone: "sheet",
  swipe: "sheet",
  money: "sheet",
  size: "sheet",
  reactions: "sheet",
  transfer: "sheet",
  clock: "sheet",
  "gift-card": "sheet",
  woodblock: "sheet",
  reword: "broad",
  "loop-disc": "sheet",
  "running-total": "compact",
  ensemble: "sheet",
  "gallery-wall": "broad",
  network: "sheet",
  scatter: "sheet",
  waterfall: "sheet",
  treemap: "sheet",
  "trend-table": "sheet",
  "org-chart": "broad",
  workflow: "broad",
  "event-calendar": "broad",
  artifact: "broad",
  research: "broad",
  "task-queue": "broad",
  rewind: "broad",
  memory: "broad",
  variations: "broad",
  "answer-compare": "broad",
  steer: "broad",
  segmented: "sheet",
  search: "sheet",
  mention: "sheet",
  emoji: "sheet",
  pad: "sheet",
  address: "sheet",
  swatches: "sheet",
  quantity: "sheet",
  sampler: "sheet",
  rubbing: "sheet",
  countdown: "sheet",
  brass: "sheet",
  plate: "broad",
  proof: "broad",
  skim: "broad",
  album: "broad",
  "pull-to-refresh": "sheet",
  "swipe-cards": "sheet",
  shortcuts: "broad",
  canvas: "broad",
  "bottom-bar": "sheet",
  "share-sheet": "sheet",
  "account-menu": "sheet",
  "announcement-bar": "broad",
  "find-in-page": "broad",
  explain: "broad",
  "nested-menu": "sheet",
  "scroll-area": "sheet",
  "undo-bar": "sheet",
  "side-form": "broad",
  overview: "broad",
  "side-by-side": "broad",
  article: "broad",
  newsletter: "broad",
  numbers: "broad",
  "logo-row": "broad",
  photographs: "broad",
  owed: "broad",
  "shop-week": "broad",
  "time-off": "broad",
  comparison: "broad",
  roadmap: "broad",
  "status-page": "broad",
  contact: "broad",
  product: "broad",
  "api-keys": "broad",
  trip: "broad",
  availability: "broad",
  "data-grid": "broad",
  cohort: "sheet",
  funnel: "sheet",
  "small-multiples": "broad",
  beeswarm: "sheet",
  radar: "sheet",
  pivot: "broad",
  "json-viewer": "sheet",
  repeat: "sheet",
  dates: "sheet",
  duration: "sheet",
  split: "sheet",
  "text-size": "sheet",
  opening: "sheet",
  currency: "sheet",
  tables: "sheet",
  "agent-screen": "broad",
  "fill-in": "broad",
  correction: "broad",
  "what-it-read": "broad",
  "usage-line": "broad",
  "model-picker": "broad",
  "data-answer": "broad",
  thread: "broad",
};
export const fitOf = (id: string): Fit => FITS[id] ?? "sheet";

/** The object area's padding and reserved height, per fit (the replay row sits above it on the docs stage). */
export const fitArea: Record<Fit, string> = {
  compact: "items-center px-4 pt-2 pb-10 min-h-[176px] sm:px-8 sm:pb-12",
  sheet: "items-center px-3 pt-1 pb-6 sm:px-8 sm:pb-12",
  drop: "items-start px-3 pt-2 pb-6 min-h-[440px] sm:px-8 sm:min-h-[480px]",
  broad: "items-center px-0 pt-0 pb-4 sm:px-4 sm:pb-6",
};

/**
 * The part alone on the card stock, for the measured preview frame, so the
 * part's own breakpoints apply. It reports its height to the docs page, which
 * sizes the frame to it; the frame never scrolls, so the document's width is
 * exactly the frame's width. It follows the parent page's theme when that
 * changes (the storage event reaches same-origin frames); the docs page sets
 * an explicit stock on the root when the reader picks one.
 */
export function PreviewStage({ id, state }: { id: string; state?: string }) {
  const demo = demos[id];
  const main = useRef<HTMLElement>(null);
  useEffect(() => {
    // no scrollbar may eat into the measured width
    document.documentElement.style.overflow = "hidden";
    const onStorage = (e: StorageEvent) => {
      if (e.key !== "theme" || document.documentElement.dataset.stock) return;
      const t = e.newValue === "light" || e.newValue === "dark" ? e.newValue : matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
      document.documentElement.classList.toggle("dark", t === "dark");
      document.documentElement.classList.toggle("light", t === "light");
    };
    window.addEventListener("storage", onStorage);
    // tell the docs page how tall the specimen is; it sizes the frame to match
    const el = main.current;
    let last = 0;
    const report = () => {
      const h = Math.ceil(el?.getBoundingClientRect().height ?? 0);
      if (!h || h === last || window.parent === window) return;
      last = h;
      window.parent.postMessage({ type: "preview:height", id, h }, location.origin);
    };
    const ro = new ResizeObserver(report);
    if (el) ro.observe(el);
    report();
    return () => {
      window.removeEventListener("storage", onStorage);
      ro.disconnect();
    };
  }, [id]);
  if (!demo) return null;
  const fit = fitOf(id);
  return (
    <main ref={main} className={cn("relative flex justify-center bg-card", fitArea[fit], fit === "broad" ? "px-3 py-6 sm:px-4" : "pt-10")}>
      <div aria-hidden className="dot-ground pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_center,black,transparent_72%)]" />
      <div className="relative w-full min-w-0">
        <demo.Proof state={state ?? demo.part.states[0]?.id ?? "default"} />
      </div>
    </main>
  );
}

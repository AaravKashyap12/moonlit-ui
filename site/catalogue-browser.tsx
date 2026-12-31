"use client";

import { lightById } from "@/site/light";
import { finds, wordsOf } from "@/site/search";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, LayoutGrid, List, Search, X } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import { demoList, groups, newParts } from "@/site/demos";
import { Catalogue, dressAll, Dressed } from "@/site/demos/lazy-demo";
import { ISSUES_URL, tellUs } from "@/site/config";
import { sheet } from "@/site/moon";
import type { Demo } from "@/site/demos/types";
import { tileFit } from "@/site/tile-fit";

type View = "grid" | "list";
export type CatalogueState = { q: string; group: string; view: View };

/** The room the bar at the top takes while it is there. It steps aside as the reader goes down, and says so in --nav-room. */
const NAV_BOTTOM = 64;
const navRoom = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--nav-room") || `${NAV_BOTTOM}`);

/** Remembered on the way into a docs page, so Back can return to the same card at the same height. */
type Departure = { id: string; top: number };

/**
 * The catalogue: find a part by task. Search and one filter row sit above the
 * entries; a grid of live tiles or a compact name list below. The state lives
 * in the URL (/components/charts, or ?q=&group=&view=) so a filtered view can be shared and Back works;
 * the server reads it too, so the first frame already has the right layout.
 * Filtering is instant: people do it many times in a row. Changing the
 * question keeps the answer in sight: the first match lands just under the
 * controls, never under them or below the fold.
 */
export function CatalogueBrowser({ initial, says }: { initial: CatalogueState; /** A sentence for each group. */ says: Record<string, string> }) {
  const [q, setQ] = useState(initial.q);
  const [group, setGroup] = useState(initial.group);
  const [view, setView] = useState<View>(initial.view);
  const input = useRef<HTMLInputElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const sentinel = useRef<HTMLDivElement>(null);
  const results = useRef<HTMLDivElement>(null);

  // write the state back to the URL on every change, without a history entry
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    // a group by itself has an address of its own, and is a page one can be sent to
    if (!q && view === "grid") return history.replaceState(history.state, "", group === "all" ? "/components" : `/components/${group}`);
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (group !== "all") p.set("group", group);
    if (view !== "grid") p.set("view", view);
    history.replaceState(history.state, "", `/components?${p}`);
  }, [q, group, view]);

  // where a plain copy of the site is served, nobody has read the question in the address before the page (tools/copy-site.mjs)
  useEffect(() => {
    const p = new URLSearchParams(location.search), asked = (p.get("q") ?? "").slice(0, 80), of = p.get("group");
    if (asked && asked !== initial.q) setQ(asked);
    if (of && of !== initial.group && groups.some((g) => g.id === of)) setGroup(of);
    if (p.get("view") === "list" && initial.view !== "list") setView("list");
  }, [initial]);

  // "/" belongs to this search on this page. The listener runs in the capture
  // phase and stops the event, so the global command menu never sees it;
  // ⌘K / Ctrl+K stays global.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey || e.repeat || e.isComposing || e.defaultPrevented) return;
      if (e.target instanceof Element && e.target.closest("input, textarea, select, [contenteditable], [role=dialog]")) return;
      e.preventDefault();
      e.stopPropagation();
      input.current?.focus({ preventScroll: true });
      input.current?.select();
    };
    window.addEventListener("keydown", onKey, { capture: true });
    return () => window.removeEventListener("keydown", onKey, { capture: true });
  }, []);

  // pinned: the controls have reached the nav and stick there
  const [pinned, setPinned] = useState(false);
  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setPinned(!e.isIntersecting && e.boundingClientRect.top < NAV_BOTTOM + 1), {
      rootMargin: `-${NAV_BOTTOM + 1}px 0px 0px 0px`,
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // safe insets for keyboard focus. The page itself keeps only the nav clear
  // (64 px), so focusing the pinned search never scrolls the page; each card
  // and row carries a scroll margin of the controls' measured height, so a
  // card tabbed to under them lands clear. Measured, so zoom and wrapping count.
  const section = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = bar.current;
    const host = section.current;
    if (!el || !host) return;
    const root = document.documentElement;
    root.style.scrollPaddingBlockStart = `${NAV_BOTTOM}px`;
    const ro = new ResizeObserver(() => host.style.setProperty("--controls-inset", `${el.offsetHeight + 8}px`));
    ro.observe(el);
    return () => {
      ro.disconnect();
      root.style.scrollPaddingBlockStart = "";
    };
  }, []);

  // Back from a docs page: focus the card the visitor came from, if it is still
  // in the results; otherwise the search field. The layout is already right
  // (server-rendered from the URL) and the browser restores the scroll; if the
  // card still ends up more than 2 px from where it was, correct that once,
  // unless the visitor has already moved.
  useEffect(() => {
    let saved: Departure | null = null;
    try {
      saved = JSON.parse(sessionStorage.getItem("catalogue-from") ?? "null");
    } catch {}
    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    if (!saved?.id || nav?.type !== "back_forward") {
      sessionStorage.removeItem("catalogue-from");
      return;
    }
    let moved = false;
    const move = () => (moved = true);
    const events = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
    for (const ev of events) window.addEventListener(ev, move, { passive: true, once: true });
    let raf = 0;
    const settle = () => {
      raf = requestAnimationFrame(() => {
        // consumed only once it has been used, so a re-run effect still finds it
        sessionStorage.removeItem("catalogue-from");
        const card = document.querySelector<HTMLElement>(`[data-part-link="${CSS.escape(saved.id)}"]`);
        (card ?? input.current)?.focus({ preventScroll: true });
        if (!card || moved) return;
        const off = card.getBoundingClientRect().top - saved.top;
        if (Math.abs(off) > 2) window.scrollBy(0, off);
      });
    };
    if (document.readyState === "complete") settle();
    else window.addEventListener("load", settle, { once: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("load", settle);
      for (const ev of events) window.removeEventListener(ev, move);
    };
  }, []);
  const remember = (id: string, el: HTMLElement) =>
    sessionStorage.setItem("catalogue-from", JSON.stringify({ id, top: Math.round(el.getBoundingClientRect().top) } satisfies Departure));

  // A changed question is recorded here and settled after the new results are
  // laid out, in the same frame, before paint.
  const pending = useRef<null | { kind: "query" } | { kind: "view"; id: string; top: number }>(null);
  const ask = (fn: () => void) => {
    pending.current = { kind: "query" };
    fn();
  };
  const switchView = (next: View) => {
    if (next === view) return;
    // keep the first part you could read in view, by identity, across layouts
    const edge = bar.current?.getBoundingClientRect().bottom ?? 0;
    const links = [...document.querySelectorAll<HTMLElement>("[data-part-link]")];
    const firstReadable = links.find((el) => el.getBoundingClientRect().top >= edge - 8) ?? links.find((el) => el.getBoundingClientRect().bottom > edge + 1);
    pending.current = firstReadable
      ? { kind: "view", id: firstReadable.dataset.partLink ?? "", top: firstReadable.getBoundingClientRect().top }
      : null;
    setView(next);
  };

  const needle = q.trim().toLowerCase();
  const matching = useMemo(() => {
    const match = (d: Demo) =>
      !needle || finds(wordsOf(lightById[d.part.id]), needle);
    return groups.map((g) => ({ ...g, demos: g.demos.filter(match) }));
  }, [needle]);
  const sections = matching.filter((g) => (group === "all" || g.id === group) && g.demos.length > 0);
  const count = sections.reduce((n, s) => n + s.demos.length, 0);
  // each chip says what choosing it would show for the current search
  const counts = Object.fromEntries(matching.map((g) => [g.id, g.demos.length]));
  const everywhere = matching.reduce((n, g) => n + g.demos.length, 0);
  const groupTitle = groups.find((g) => g.id === group)?.title;

  useLayoutEffect(() => {
    const p = pending.current;
    pending.current = null;
    const b = bar.current?.getBoundingClientRect();
    if (!p || !b || b.top > navRoom() + 1 || window.scrollY === 0) return;
    if (p.kind === "view") {
      const el = document.querySelector<HTMLElement>(`[data-part-link="${CSS.escape(p.id)}"]`);
      const off = el ? el.getBoundingClientRect().top - p.top : 0;
      if (Math.abs(off) > 1) window.scrollBy(0, off);
      return;
    }
    // the results heading (or the empty message) belongs 16 px under the controls, with room for the bar at the
    // top, which comes back when the page moves up
    const top = results.current?.getBoundingClientRect().top;
    if (top === undefined) return;
    if (top < b.bottom || top > window.innerHeight - 120) window.scrollBy(0, top - (NAV_BOTTOM + b.height + 16));
  }, [needle, group, view]);

  // the polite announcement waits for typing to pause; the visible count does not
  const [spoken, setSpoken] = useState("");
  useEffect(() => {
    const t = window.setTimeout(() => setSpoken(count === 1 ? "1 component" : `${count} components`), 250);
    return () => window.clearTimeout(t);
  }, [count]);

  // the first group comes with its styles; the rest of them follow once the page is there, and their previews with them
  const start = groups.find((g) => g.id === initial.group) ?? groups[0];
  const [early] = useState(() => new Set(start.demos.map((d) => d.part.id)));
  const [dressed, setDressed] = useState(false);
  useEffect(() => {
    let here = true;
    const go = () => void dressAll().then(() => here && setDressed(true));
    if (document.readyState === "complete") go();
    else window.addEventListener("load", go, { once: true });
    return () => {
      here = false;
      window.removeEventListener("load", go);
    };
  }, []);

  const showing = count === demoList.length ? `${count} components` : `${count} of ${demoList.length}`;
  const chips = (where: string) => (
    <>
      <Chip where={where} on={group === "all"} onPick={() => ask(() => setGroup("all"))} label="All" n={everywhere} />
      {groups.map((g) => (
        <Chip where={where} key={g.id} on={group === g.id} onPick={() => ask(() => setGroup(g.id))} label={g.title} n={counts[g.id]} />
      ))}
    </>
  );

  return (
    <Catalogue value>
    <Dressed value={early}>
    <link rel="stylesheet" href={sheet(`group-${start.id}`)} precedence="moon" />
    <noscript>
      <link rel="stylesheet" href={sheet("all")} />
      <style>{"[data-tile]{opacity:1!important}"}</style>
    </noscript>
    <section ref={section} aria-labelledby="catalogue-title" className="mx-auto w-full max-w-[1320px] px-6 pt-16 pb-32 sm:px-10 sm:pt-20">
      <header className="flex flex-col gap-3">
        <h1 id="catalogue-title" className="text-[40px] leading-[1.05] font-semibold tracking-[-0.035em] text-balance sm:text-[48px]">
          {groupTitle ?? "Components"}
        </h1>
        {/* two lines, whichever group it is, so nothing under it moves */}
        <p className="min-h-[48px] max-w-[520px] text-[15px] leading-[24px] text-pretty text-muted-foreground">
          {says[group] ?? "Every part is live. Find one by name or by what it does, try it, then copy it into your app."}
        </p>
      </header>

      {/* every group, to look over before setting off. It stays behind; the row under it comes along. */}
      <ChipRail id="all" selected={group} className="mt-8 md:mt-10 md:flex-wrap md:overflow-visible md:[mask-image:none]!">
        {chips("all")}
      </ChipRail>

      <div ref={sentinel} aria-hidden className="h-px md:mt-2" />
      {/* one row, however long the page is: search, and what is showing. Once it is all that is left of the
          controls, the groups come into it, on one line. Its height never changes, so nothing under it moves. */}
      <div
        ref={bar}
        data-pinned={pinned || undefined}
        className="sticky top-(--nav-room,64px) z-10 -mx-2 flex h-15 items-center gap-2 bg-background/94 px-2 backdrop-blur-[8px] transition-[top,box-shadow] duration-[420ms] ease-(--ease-quiet) supports-[not(backdrop-filter:blur(1px))]:bg-background data-pinned:shadow-[0_0.5px_0_var(--border-strong)] motion-reduce:transition-none md:gap-3 dark:bg-background/92"
      >
        <label className="relative flex h-11 min-w-0 flex-1 items-center rounded-full bg-card shadow-[inset_0_0_0_0.5px_var(--border-strong)] focus-within:shadow-[inset_0_0_0_1px_var(--foreground)] md:h-10 md:w-[240px] md:flex-none">
          <Search aria-hidden className="pointer-events-none absolute left-3.5 size-4 text-muted-foreground" />
          <span className="sr-only">Search components</span>
          <input
            ref={input}
            type="search"
            value={q}
            onChange={(e) => ask(() => setQ(e.target.value))}
            onKeyDown={(e) => e.key === "Escape" && q && (e.preventDefault(), ask(() => setQ("")))}
            placeholder="Search"
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="search"
            className="h-full w-full rounded-full bg-transparent pr-10 pl-10 text-[14px] caret-foreground outline-none placeholder:text-muted-foreground pointer-coarse:text-[16px] [&::-webkit-search-cancel-button]:hidden"
          />
          {q ? (
            <button
              type="button"
              onClick={() => (ask(() => setQ("")), input.current?.focus())}
              aria-label="Clear search"
              className="absolute right-1.5 grid size-8 place-items-center rounded-full text-muted-foreground outline-none hover:text-foreground focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring"
            >
              <X className="size-3.5" />
            </button>
          ) : (
            <kbd aria-hidden className="pointer-events-none absolute right-3 hidden h-5 min-w-5 place-items-center rounded-[5px] px-1 font-mono text-[11px] text-muted-foreground shadow-[inset_0_0_0_0.5px_var(--border-strong)] pointer-fine:grid">
              /
            </kbd>
          )}
        </label>

        {/* a phone has no room for the groups on the row: once they are out of sight they are a menu of the phone's own */}
        <label className={cn("relative flex h-11 max-w-[42%] shrink-0 items-center rounded-full bg-card text-[14px] shadow-[inset_0_0_0_0.5px_var(--border-strong)] focus-within:shadow-[inset_0_0_0_1px_var(--foreground)] md:hidden", !pinned && "hidden")}>
          <span className="sr-only">Group</span>
          <select value={group} onChange={(e) => ask(() => setGroup(e.target.value))} className="h-full w-full appearance-none truncate rounded-full bg-transparent pr-8 pl-4 text-[14px] outline-none pointer-coarse:text-[16px]">
            <option value="all">All</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>{g.title}</option>
            ))}
          </select>
          <ChevronDown aria-hidden className="pointer-events-none absolute right-3 size-3.5 text-muted-foreground" />
        </label>

        {pinned ? (
          <ChipRail id="row" selected={group} className="hidden flex-1 md:flex">
            {chips("row")}
          </ChipRail>
        ) : (
          <div className="hidden min-w-0 flex-1 items-center gap-2 text-[13px] text-muted-foreground md:flex">
            <span aria-hidden className="tabular">{showing}</span>
            {groupTitle && (
              <button
                type="button"
                onClick={() => ask(() => setGroup("all"))}
                aria-label={`Remove the ${groupTitle} filter`}
                className="flex h-7 items-center gap-1 rounded-full pr-1.5 pl-2.5 text-foreground shadow-[inset_0_0_0_0.5px_var(--border-strong)] outline-none quiet hover:shadow-[inset_0_0_0_0.5px_var(--foreground)] focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring active:scale-[0.97]"
              >
                {groupTitle}
                <X aria-hidden className="size-3 text-muted-foreground" />
              </button>
            )}
          </div>
        )}
        <ViewSwitch view={view} onPick={switchView} className={pinned ? "max-md:hidden" : undefined} />
      </div>

      <p role="status" className="sr-only">
        {spoken}
      </p>

      {count === 0 ? (
        <div ref={results} data-results className="flex flex-col items-start gap-3 py-16 sm:py-24">
          <p className="text-[15px] text-foreground">
            {needle ? <>Nothing matches “{q.trim()}”</> : "Nothing here"}
            {groupTitle && <> in {groupTitle}</>}.
          </p>
          <p className="text-[14px] text-muted-foreground">
            Try what the part does, like “date”, “upload” or “menu”.
            {needle && ISSUES_URL && (
              <>
                {" "}Or{" "}
                <a href={tellUs(`Missing: ${q.trim()}`, `I looked for “${q.trim()}” and found nothing. I wanted to:\n\n`)} className="text-foreground underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground">
                  tell us what you were looking for
                </a>
                .
              </>
            )}
          </p>
          <div className="mt-2 flex flex-wrap gap-x-6 gap-y-2">
            {groupTitle && needle && (
              <button type="button" onClick={() => (ask(() => setGroup("all")), input.current?.focus())} className={"text-[14px] font-medium underline decoration-foreground/30 underline-offset-4 outline-none hover:decoration-foreground focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring"}>
                Search every group
              </button>
            )}
            {needle && (
              <button type="button" onClick={() => (ask(() => setQ("")), input.current?.focus())} className={"text-[14px] font-medium underline decoration-foreground/30 underline-offset-4 outline-none hover:decoration-foreground focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring"}>
                Clear the search
              </button>
            )}
          </div>
        </div>
      ) : (
        <div ref={results} data-results className="mt-6 flex flex-col gap-16 sm:mt-8">
          {sections.map((s) => (
            <div key={s.id} className="flex flex-col gap-5">
              <h2 className="flex items-baseline gap-2 border-b-[0.5px] border-foreground/15 pb-3 text-[13px] font-medium text-muted-foreground">
                {s.title}
                <span className="text-subtle-foreground tabular">{s.demos.length}</span>
              </h2>
              {view === "grid" ? (
                <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {s.demos.map((d) => (
                    // what is far off the screen is neither styled nor laid out until it is near
                    <li key={d.part.id} className="[contain-intrinsic-size:auto_332px] [content-visibility:auto]">
                      <TileCard demo={d} seen={dressed || early.has(d.part.id)} onOpen={(el) => remember(d.part.id, el)} />
                    </li>
                  ))}
                </ul>
              ) : (
                <ul className="grid grid-cols-1 gap-x-10 md:grid-cols-2">
                  {s.demos.map((d) => (
                    <li key={d.part.id}>
                      <a
                        href={`/components/${d.part.id}`}
                        data-part-link={d.part.id}
                        style={{ scrollMarginTop: "var(--controls-inset, 120px)" }}
                        onClick={(e) => remember(d.part.id, e.currentTarget)}
                        className="group/row flex items-baseline gap-4 rounded-md border-b-[0.5px] border-foreground/10 py-3 outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring"
                      >
                        <span className="flex w-[160px] shrink-0 items-center gap-2 text-[14.5px] font-medium text-foreground">
                          {d.part.name}
                          {newParts.has(d.part.id) && <NewTag />}
                        </span>
                        <span className="min-w-0 truncate text-[13.5px] text-muted-foreground quiet group-hover/row:text-foreground">
                          {d.part.purpose}
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
    </Dressed>
    </Catalogue>
  );
}

/** One live tile. Pointing at it plays the part's moment once; the whole card opens the part. */
function TileCard({ demo, seen, onOpen }: { demo: Demo; /** It has its styles. */ seen: boolean; onOpen: (el: HTMLElement) => void }) {
  const [run, setRun] = useState(0);
  const { Tile, part } = demo;
  return (
    <a
      href={`/components/${part.id}`}
      data-part-link={part.id}
      style={{ scrollMarginTop: "var(--controls-inset, 120px)" }}
      onClick={(e) => onOpen(e.currentTarget)}
      onPointerEnter={(e) => e.pointerType === "mouse" && setRun((r) => r + 1)}
      onFocus={() => setRun((r) => r + 1)}
      className="group/card flex h-full flex-col overflow-hidden rounded-[20px] bg-card shadow-[inset_0_0_0_0.5px_rgb(from_var(--foreground)_r_g_b/0.12)] outline-none quiet hover:shadow-[inset_0_0_0_0.5px_rgb(from_var(--foreground)_r_g_b/0.3)] focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      {/* one frame for all of them: 20 px of air above and below, 18 at the sides, and nothing larger than what is left */}
      <div aria-hidden inert className="pointer-events-none relative h-[240px] overflow-hidden">
        <div className="dot-ground absolute inset-0 opacity-50 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />
        <div data-tile className={cn("absolute inset-x-[18px] inset-y-5 grid grid-cols-[100%] grid-rows-[100%] place-items-center transition-opacity duration-(--tempo-swap)", !seen && "opacity-0")} style={tileFit[part.id] ? { scale: tileFit[part.id] } : undefined}>
          <Tile run={run} />
        </div>
      </div>
      <div className="flex flex-col gap-0.5 border-t-[0.5px] border-foreground/10 px-5 py-4">
        <span className="flex items-center gap-2 text-[14px] font-medium text-foreground">
          {part.name}
          {newParts.has(part.id) && <NewTag />}
        </span>
        <span className="line-clamp-2 text-[13px] leading-[19px] text-muted-foreground">{part.purpose}</span>
      </div>
    </a>
  );
}

function Chip({ where, on, onPick, label, n }: { where: string; on: boolean; onPick: () => void; label: string; n: number }) {
  const reduce = useReducedMotion();
  return (
    // 44 px tall to the finger on a phone, a 36 px pill to the eye
    <button
      type="button"
      aria-pressed={on}
      onClick={onPick}
      className={cn(
        "group/chip relative flex h-11 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13.5px] whitespace-nowrap outline-none transition-colors duration-240 ease-(--ease-quiet) focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring md:h-9 md:focus-visible:outline-offset-0",
        on ? "text-background" : "text-muted-foreground hover:text-foreground",
      )}
    >
      {on && (
        <motion.span
          aria-hidden
          layoutId={`catalogue-chip-${where}`}
          // measure only when the selection moves, not when a count changes under a keystroke
          layoutDependency={label}
          transition={reduce ? { duration: 0 } : { type: "spring", bounce: 0, visualDuration: 0.44 }}
          className="absolute inset-x-0 inset-y-1 rounded-full bg-foreground md:inset-y-0"
        />
      )}
      <span className="relative">{label}</span>
      <span className={cn("relative text-[11.5px] tabular", on ? "text-background/70" : "text-muted-foreground")}>{n}</span>
    </button>
  );
}

/**
 * The group chips, as one rail you can swipe or Tab along; a 20 px fade at an
 * edge says there is more past it (and lifts while a chip there has focus). The
 * chosen group is scrolled into the rail, never the page. Above the results a
 * wider screen wraps them instead.
 */
function ChipRail({ id, selected, className, children }: { id: string; selected: string; className?: string; children: React.ReactNode }) {
  const rail = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: false, end: false });
  useEffect(() => {
    const el = rail.current;
    if (!el) return;
    const read = () => setEdge({ start: el.scrollLeft > 1, end: el.scrollLeft + el.clientWidth < el.scrollWidth - 1 });
    read();
    el.addEventListener("scroll", read, { passive: true });
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", read);
      ro.disconnect();
    };
  }, []);
  useLayoutEffect(() => {
    const el = rail.current;
    const chip = el?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!el || !chip || el.scrollWidth <= el.clientWidth) return;
    const c = chip.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    if (c.left < r.left + 24) el.scrollLeft -= r.left + 24 - c.left;
    else if (c.right > r.right - 24) el.scrollLeft += c.right - (r.right - 24);
  }, [selected]);
  const mask = `linear-gradient(to right, ${edge.start ? "transparent, black 20px" : "black, black"}, ${edge.end ? "black calc(100% - 20px), transparent" : "black"})`;
  return (
    <div
      ref={rail}
      role="group"
      aria-label="Filter by group"
      data-rail={id}
      style={{ maskImage: mask }}
      className={cn("flex min-w-0 scroll-px-6 gap-1 overflow-x-auto overscroll-x-contain [scrollbar-width:none] has-[:focus-visible]:[mask-image:none]! forced-colors:[mask-image:none]!", className)}
    >
      {children}
    </div>
  );
}

/** Previews, or names only. */
function ViewSwitch({ view, onPick, className }: { view: View; onPick: (v: View) => void; className?: string }) {
  return (
    <div role="group" aria-label="View" className={cn("flex shrink-0 gap-0.5 rounded-full bg-card p-0.5 shadow-[inset_0_0_0_0.5px_var(--border-strong)]", className)}>
      <ViewButton on={view === "grid"} onPick={() => onPick("grid")} label="Previews">
        <LayoutGrid className="size-3.5" />
      </ViewButton>
      <ViewButton on={view === "list"} onPick={() => onPick("list")} label="Names">
        <List className="size-3.5" />
      </ViewButton>
    </div>
  );
}

function ViewButton({ on, onPick, label, children }: { on: boolean; onPick: () => void; label: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={label}
      title={label}
      onClick={onPick}
      className={cn(
        "grid size-10 place-items-center rounded-full outline-none quiet focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring md:size-8",
        on ? "bg-foreground/[0.08] text-foreground" : "text-muted-foreground hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

/** A quiet "New" mark: small caps in ink, not a coloured badge. */
function NewTag() {
  return (
    <span className="rounded-full px-1.5 py-px text-[10.5px] font-medium tracking-[0.02em] text-muted-foreground shadow-[inset_0_0_0_0.5px_var(--border-strong)]">
      New
    </span>
  );
}

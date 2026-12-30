"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { Heart, Search } from "lucide-react";
import { ThemeToggle } from "@/registry/moonlit/theme-toggle";
import { cn } from "@/lib/utils";
import { Mark } from "@/site/logo";
import { openCommandMenu } from "@/site/command-menu";
import { Turn } from "@/registry/moonlit/copy-button";
import { LIBRARY_NAME, SOURCE_URL, SPONSOR_URL } from "@/site/config";

type Current = "home" | "components" | "agents" | "example";

const links: { id: Current; label: string; href: string }[] = [
  { id: "components", label: "Components", href: "/components" },
  { id: "agents", label: "For agents", href: "/agents" },
];

/** GitHub's mark, drawn inline so it takes the ink colour. */
function GitHubMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden className={className} fill="currentColor">
      <path d="M8 0a8 8 0 0 0-2.53 15.59c.4.07.55-.17.55-.38v-1.33c-2.23.48-2.7-1.07-2.7-1.07-.36-.93-.89-1.17-.89-1.17-.73-.5.06-.49.06-.49.8.06 1.23.83 1.23.83.71 1.23 1.87.87 2.33.67.07-.52.28-.87.5-1.07-1.78-.2-3.65-.89-3.65-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.6 7.6 0 0 1 4 0c1.53-1.03 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.28.82 2.15 0 3.07-1.87 3.75-3.66 3.95.29.25.54.73.54 1.48v2.2c0 .21.15.46.55.38A8 8 0 0 0 8 0Z" />
    </svg>
  );
}

const noop = () => () => {};
/** "⌘K" on Apple keyboards, "Ctrl K" elsewhere. The server prints ⌘K; hydration corrects it without a mismatch. */
function useModKey() {
  return useSyncExternalStore(
    noop,
    () => (/Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent) ? "⌘K" : "Ctrl K"),
    () => "⌘K",
  );
}

/** How far the page must leave the top before the capsule is fully there. Opacity follows it directly. */
const RAMP_START = 4;
const RAMP_LENGTH = 76;
/** Depth (scale and shadow) eases after the opacity at this rate, per second, with no overshoot. */
const DEPTH_RATE = 20;
/** A one-frame jump bigger than this (an anchor, a restore) snaps instead of easing. */
const JUMP = 96;

/**
 * A compact, centred navbar that floats. At the top of the page it sits on the
 * paper with no surface; as the page leaves the top a capsule settles in
 * behind it. Opacity is read straight off the scroll position, so the surface
 * is already there when text reaches the letters; only its depth (a hair of
 * scale and the shadow) eases in after it. Nothing moves position: the links'
 * hit boxes stay at y=16 throughout. A faint veil just above the capsule
 * catches text sliding under it. Once settled, scrolling writes no styles.
 */
export function Nav({ current, night = false, wide = false }: { current?: Current; /** The page opens at night: dark until `data-morning` has gone by. */ night?: boolean; /** From the middle of the sheet's first column to the middle of its last (site/sheet), at any width. */ wide?: boolean }) {
  const root = useRef<HTMLElement>(null);
  const pathname = usePathname();
  const mod = useModKey();

  useEffect(() => {
    const el = root.current!;
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    let reduce = mq.matches;
    let o = -1,
      d = 0,
      target = 0,
      frame = 0,
      last = 0,
      lastY = window.scrollY;

    const ramp = (y: number) => {
      const u = Math.min(1, Math.max(0, (y - RAMP_START) / RAMP_LENGTH));
      return u * u * (3 - 2 * u);
    };
    const writeDepth = (v: number) => el.style.setProperty("--d", v.toFixed(4));
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      d += (target - d) * (1 - Math.exp(-DEPTH_RATE * dt));
      if (Math.abs(target - d) < 0.002) d = target;
      writeDepth(d);
      frame = d === target ? 0 : requestAnimationFrame(tick);
    };
    const update = (snap: boolean) => {
      const y = window.scrollY;
      const v = ramp(y);
      const jumped = Math.abs(y - lastY) > JUMP;
      lastY = y;
      if (v !== o) {
        o = v;
        el.style.setProperty("--o", v.toFixed(4));
      }
      if (v === target && d === target) return; // settled: past the ramp, nothing is written
      target = v;
      if (reduce || snap || jumped) {
        cancelAnimationFrame(frame);
        frame = 0;
        d = target;
        writeDepth(d);
        return;
      }
      if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };

    // where the home page has gone dark under it (data-night-edge, home/nightfall.tsx), the nav goes dark too.
    // The edge is moved in the frame after a scroll, so it is read again once it has been
    const edge = document.querySelector<HTMLElement>("[data-night-edge]");
    const morning = document.querySelector<HTMLElement>("[data-morning]");
    let isNight = night;
    let again = 0;
    const turn = () => {
      const now = (!!morning && morning.getBoundingClientRect().top > 40) || (!!edge && edge.getBoundingClientRect().bottom < 118);
      if (now !== isNight) el.classList.toggle("dark", (isNight = now));
    };
    turn();
    // on the home page it steps out of the way of the headlines while the reader goes down, and is back the moment they turn round
    const steps = current === "home";
    let from = window.scrollY;
    const step = () => {
      if (!steps) return;
      const y = window.scrollY;
      if (Math.abs(y - from) < 6) return;
      el.toggleAttribute("data-away", y > from && y > 24);
      from = y;
    };
    const onScroll = () => {
      update(false);
      step();
      turn();
      cancelAnimationFrame(again);
      again = requestAnimationFrame(() => (again = requestAnimationFrame(turn)));
    };
    const onSnap = () => update(true);
    const onPref = () => {
      reduce = mq.matches;
      update(true);
    };
    update(true);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("hashchange", onSnap);
    window.addEventListener("pageshow", onSnap);
    mq.addEventListener("change", onPref);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("hashchange", onSnap);
      window.removeEventListener("pageshow", onSnap);
      mq.removeEventListener("change", onPref);
      cancelAnimationFrame(frame);
      cancelAnimationFrame(again);
    };
  }, [current, night]);

  // the exact route is the page; a part under /components is in that section
  const where = (l: (typeof links)[number]) =>
    pathname === l.href ? ("page" as const) : pathname?.startsWith(`${l.href}/`) || (!pathname && current === l.id) ? ("true" as const) : undefined;

  const quiet = cn(
    "rounded-full text-muted-foreground quiet hover:text-foreground",
    "outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-ring",
  );

  return (
    <header ref={root} className={cn("site-nav text-foreground pointer-events-none fixed inset-x-0 top-0 z-[100] flex justify-center px-2 pt-4 [--d:0] [--o:0] min-[360px]:px-3", night && "dark")}>
      {/* the veil: paper just above the capsule, so a line sliding under it fades once instead of showing a second sliver */}
      <div aria-hidden className="nav-veil" />
      <div className={cn("pointer-events-auto relative flex h-12 w-full max-w-[760px] items-center pr-1 pl-1 sm:pl-2", wide && "max-w-[1208px] min-[1101px]:max-w-[calc(83.34vw+8px)]")}>
        {/* the capsule: only a surface, so the content never re-lays out */}
        <div aria-hidden className="nav-capsule" />
        <a
          href="/"
          className="mark-host flex h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-full px-2 outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-ring sm:mr-1"
        >
          <Mark small className="size-[21px]" />
          <span className="text-[15px] font-semibold tracking-[-0.02em] max-sm:sr-only">{LIBRARY_NAME}</span>
        </a>
        <nav aria-label="Main" className="flex min-w-0 items-center">
          {links.map((l) => (
            <a
              key={l.id}
              href={l.href}
              aria-current={where(l)}
              className={cn(
                quiet,
                // the label turns over while a mouse rests anywhere on the link. Unhurried on purpose: see --tempo-turn
                "moon-turn-host relative flex h-11 items-center px-2 text-[13px] whitespace-nowrap min-[400px]:px-2.5 sm:px-3 sm:text-[13.5px]",
                "aria-[current]:text-foreground",
                // where you are: a short graphite rule under the label, the index's marker
                "after:pointer-events-none after:absolute after:top-[calc(50%+12px)] after:left-1/2 after:h-[2px] after:w-[14px] after:-translate-x-1/2 after:rounded-full after:bg-foreground after:opacity-0 aria-[current]:after:opacity-100",
              )}
            >
              <Turn>{l.label}</Turn>
            </a>
          ))}
        </nav>
        <div className="ml-auto flex shrink-0 items-center">
          <button
            type="button"
            onClick={openCommandMenu}
            aria-haspopup="dialog"
            aria-label="Search components and pages"
            aria-keyshortcuts="Meta+K Control+K /"
            className={cn(
              quiet,
              "moon-turn-host touch-target flex h-11 min-w-11 cursor-pointer items-center justify-center gap-2 text-[13px] md:h-8 md:px-3",
              "hover:bg-foreground/[0.05] active:scale-[0.96] motion-reduce:active:scale-100",
            )}
          >
            <Search className="size-3.5 md:size-3.5" aria-hidden />
            <span aria-hidden className="hidden md:inline-flex">
              <Turn>Search</Turn>
            </span>
            <kbd aria-hidden className="hidden font-sans text-[11.5px] text-muted-foreground md:inline">
              {mod}
            </kbd>
          </button>
          {SOURCE_URL && (
            <a href={SOURCE_URL} aria-label="Source on GitHub" className={cn(quiet, "touch-target flex size-9 items-center justify-center hover:bg-foreground/[0.05]")}>
              <GitHubMark className="size-[15px]" />
            </a>
          )}
          {SPONSOR_URL && (
            <a
              href={SPONSOR_URL}
              className={cn(
                "group/sponsor mx-1 hidden h-8 items-center gap-1.5 rounded-full px-3 text-[13px] text-foreground shadow-[inset_0_0_0_0.5px_rgb(from_var(--foreground)_r_g_b/0.2)] quiet sm:flex",
                "hover:shadow-[inset_0_0_0_0.5px_rgb(from_var(--foreground)_r_g_b/0.4)] active:scale-[0.96]",
                "outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-ring",
              )}
            >
              <Heart aria-hidden className="size-3.5 fill-transparent text-ink-oxblood drift group-hover/sponsor:scale-110 group-hover/sponsor:fill-current motion-reduce:transition-none" />
              Sponsor
            </a>
          )}
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}

"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { Heart, Search, Star } from "lucide-react";
import { ThemeToggle } from "@/registry/moonlit/theme-toggle";
import { Mark } from "@/site/logo";
import { openCommandMenu } from "@/site/command-menu";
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

/**
 * One small bar, floating at the top. It steps out of the way as the reader goes
 * down a page, and is back at the first move up, or for the keyboard. What else
 * sticks to the top of a page reads --nav-room, the height it takes at the moment.
 * The home page opens without it: the sheet has the whole window
 * to itself, and the bar unrolls out of the hare as the reader sets off down
 * the page. It rolls up again at the top. A key press on it brings it out
 * wherever the page is.
 */
export function Nav({ current }: { current?: Current }) {
  const root = useRef<HTMLElement>(null);
  const plate = useRef<HTMLSpanElement>(null);
  const pathname = usePathname();
  const mod = useModKey();
  const waits = current === "home";

  useEffect(() => {
    const el = root.current!;
    // where the page has gone dark under it (data-night-edge), the bar goes dark too. The edge may be moved in the
    // frame after a scroll, so it is read again once it has been
    const edge = document.querySelector<HTMLElement>("[data-night-edge]");
    const page = document.documentElement;
    let again = 0, night = false, out = !waits;
    // where the reader last turned round
    let was = scrollY, turn = scrollY, down = false;
    const look = () => {
      const now = !!edge && edge.getBoundingClientRect().bottom < 118;
      if (now !== night) el.classList.toggle("dark", (night = now));
      const y = Math.max(0, scrollY);
      if (y !== was && y > was !== down) [down, turn] = [y > was, was];
      was = y;
      // the home page opens without it, and it comes out once the first screen is behind the reader
      const start = waits ? innerHeight * (out ? 0.16 : 0.3) : 0;
      const kept = y < (waits ? innerHeight * 0.3 + 420 : 96);
      const on = y >= start && (kept || (down ? out && y - turn < 28 : out || turn - y > 36));
      if (on === out) return;
      el.toggleAttribute("data-away", !(out = on));
      if (!waits) page.style.setProperty("--nav-room", out ? "64px" : "0px");
    };
    look();
    const onScroll = () => {
      look();
      cancelAnimationFrame(again);
      again = requestAnimationFrame(() => (again = requestAnimationFrame(look)));
    };
    addEventListener("scroll", onScroll, { passive: true });
    return () => {
      removeEventListener("scroll", onScroll);
      cancelAnimationFrame(again);
      page.style.removeProperty("--nav-room");
    };
  }, [waits]);

  /** One plate, which goes to whichever link the pointer is on, and stays where it was when it leaves. */
  const lie = (e: React.PointerEvent<HTMLAnchorElement>) => {
    const p = plate.current, a = e.currentTarget;
    if (!p || e.pointerType === "touch") return;
    // the first time it comes up where it is wanted, and doesn't cross the bar to get there
    const first = !p.hasAttribute("data-on");
    if (first) p.style.transition = "none";
    Object.assign(p.style, { width: `${a.offsetWidth}px`, translate: `${a.offsetLeft}px 0` });
    if (first) { void p.offsetWidth; p.style.transition = ""; }
    p.dataset.on = "";
  };

  // the exact route is the page; a part under /components is in that section
  const where = (l: (typeof links)[number]) =>
    pathname === l.href ? ("page" as const) : pathname?.startsWith(`${l.href}/`) || (!pathname && current === l.id) ? ("true" as const) : undefined;

  return (
    <header ref={root} data-away={waits || undefined} className="site-nav text-foreground">
      <div className="nav-bar">
        <a href="/" aria-label={`${LIBRARY_NAME}, home`} className="nav-home mark-host">
          <Mark />
          <span className="max-sm:hidden">{LIBRARY_NAME}</span>
        </a>
        <nav aria-label="Main" className="nav-links" onPointerLeave={() => plate.current?.removeAttribute("data-on")}>
          <span ref={plate} aria-hidden className="nav-plate" />
          {links.map((l) => (
            <a key={l.id} href={l.href} aria-current={where(l)} onPointerEnter={lie} className="nav-link">
              {l.label}
            </a>
          ))}
        </nav>
        <button type="button" onClick={openCommandMenu} aria-haspopup="dialog" aria-label="Search components and pages" aria-keyshortcuts="Meta+K Control+K /" className="nav-search">
          <Search aria-hidden />
          <span aria-hidden>Search</span>
          <kbd aria-hidden>{mod}</kbd>
        </button>
        {SOURCE_URL && (
          // the repository, and what one can do there for a library that costs nothing. A phone has room for the mark only
          <a href={SOURCE_URL} aria-label={`Star ${LIBRARY_NAME} on GitHub`} className="nav-star max-[359px]:hidden">
            <GitHubMark className="size-[17px]" />
            <span className="max-sm:hidden">Star</span>
            <Star aria-hidden className="max-sm:hidden" />
          </a>
        )}
        {SPONSOR_URL && (
          <a href={SPONSOR_URL} aria-label="Sponsor" className="nav-icon max-sm:hidden">
            <Heart aria-hidden />
          </a>
        )}
        <ThemeToggle className="text-inherit hover:bg-(--lit)" />
      </div>
    </header>
  );
}

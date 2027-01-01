"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { CopyButton } from "@/registry/moonlit/copy-button";
import { Code } from "@/site/code";
import { lightGroups } from "@/site/light";
import { PMS, type PM } from "@/site/prompt";

/* What a part's page and the two guides are made of: headings, code to copy, commands, tables, and the rails at both sides. */

export const hair = "shadow-[inset_0_0_0_0.5px_rgb(from_var(--foreground)_r_g_b/0.12)]";
export const focus = "outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-ring";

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
    <div data-copy-surface className={cn("flex min-w-0 overflow-clip rounded-[14px] bg-muted/60 [--copy-surface-border:0px]", hair)}>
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
    <div data-copy-surface className={cn("overflow-clip rounded-[14px] bg-muted/60 [--copy-surface-border:0px]", hair)}>
      <div className="flex items-center justify-between gap-3 border-b-[0.5px] border-foreground/10 py-1.5 pr-2 pl-2.5">
        <PmSwitch pm={pm} setPm={setPm} />
        <CopyButton value={cmd} label="Copy command" />
      </div>
      <pre tabIndex={0} aria-label="Command" className={cn("overflow-x-auto px-4 py-3.5 font-mono text-[12.5px] leading-5 text-foreground focus-visible:-outline-offset-2", focus)}>{cmd}</pre>
    </div>
  );
}

export function Table({ head, rows }: { head: string[]; rows: React.ReactNode[][] }) {
  return (
    <div className={cn("overflow-x-auto rounded-[14px]", hair)}>
      {/* on a phone each row is a small block, its name over what is said of it: three columns there are three slivers */}
      <table className="w-full border-collapse text-left text-[14px] leading-5 max-sm:block">
        <thead className="max-sm:sr-only">
          <tr className="border-b-[0.5px] border-foreground/12">
            {head.map((h) => (
              <th key={h} scope="col" className="px-4 py-2.5 text-[12.5px] font-medium text-muted-foreground">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="max-sm:block">
          {rows.map((r, i) => (
            <tr key={i} className="border-b-[0.5px] border-foreground/8 align-top last:border-0 max-sm:flex max-sm:flex-col max-sm:gap-1 max-sm:px-4 max-sm:py-3">
              {r.map((c, j) => (
                <td
                  key={j}
                  className={cn(
                    "px-4 py-3 leading-5 max-sm:p-0 max-sm:[overflow-wrap:anywhere]",
                    j === 0 ? "font-mono text-[12.5px] text-foreground sm:whitespace-nowrap" : j === 1 && head.length > 2 ? "font-mono text-[12px] text-muted-foreground" : "text-muted-foreground",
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
        "hidden [scrollbar-width:none] has-[:focus-visible]:[mask-image:none]! forced-colors:[mask-image:none]! forced-colors:[scrollbar-width:auto] lg:sticky lg:top-[calc(var(--nav-room,64px)+16px)] lg:transition-[top] lg:duration-[420ms] lg:ease-(--ease-quiet) lg:block lg:max-h-[calc(100dvh-6rem)] lg:self-start lg:overflow-y-auto lg:px-1 lg:pt-1 lg:pb-10",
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
        {lightGroups.map((g) => (
          <div key={g.id} className="flex flex-col gap-0.5">
            <p className="px-2.5 pb-1.5 text-[12px] font-medium text-muted-foreground">{g.title}</p>
            {g.parts.map((p) => (
              <a
                key={p.id}
                href={`/components/${p.id}`}
                aria-current={p.id === current ? "page" : undefined}
                className={cn(link, "aria-[current=page]:bg-foreground/[0.05] aria-[current=page]:font-medium aria-[current=page]:text-foreground")}
              >
                {p.name}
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
      className={cn("hidden overscroll-contain [scrollbar-width:thin] xl:sticky xl:top-[calc(var(--nav-room,64px)+32px)] xl:transition-[top] xl:duration-[420ms] xl:ease-(--ease-quiet) xl:block xl:max-h-[calc(100dvh-112px)] xl:self-start xl:overflow-y-auto xl:px-1 xl:pb-4", className)}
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

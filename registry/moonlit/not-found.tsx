"use client";

import { ArrowLeft, ArrowRight, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { Button, buttonVariants } from "./button";
import { Input, InputAddon, InputGroup } from "./input";
import { lampAt, Pier } from "./pier";
import "./moonlit.css";
import "./block.css";
import "./not-found.css";

/*
 * A page that isn’t there, and how much of the way was.
 *
 * An address is a path, and most wrong ones are right until the last step. So it is drawn as a pier. Each part of
 * the address has a lamp: the parts that exist are lit and can be pressed, and past the end of the boards the rest
 * stand dark in the water. Under it is what is really at the end, with the nearest to what was asked for first.
 */

export type SitePage = { href: string; title: string; note?: string; /** Other words people know it by, the likeliest first. They are looked through, not shown. */ also?: string };
export type NotFoundProps = Omit<React.ComponentProps<"section">, "children" | "title"> & {
  /** The address that was asked for. Defaults to the one in the browser. */
  path?: string;
  /** The pages you do have. A site map is enough. */
  pages?: SitePage[];
  title?: React.ReactNode;
  /** The level of the title. h1, because it is a page of its own; lower inside another page. */
  heading?: "h1" | "h2" | "h3";
  home?: { label: string; href: string };
};

const parts = (path: string) =>
  path
    .split(/[?#]/)[0]
    .split("/")
    .filter(Boolean)
    .map((p) => {
      try {
        return decodeURIComponent(p);
      } catch {
        return p;
      }
    });

/** How many slips there are between one word and another: a letter wrong, missing or over, or two the wrong way round. */
function apart(a: string, b: string) {
  const rows = [Array.from({ length: b.length + 1 }, (_, i) => i)];
  for (let i = 1; i <= a.length; i++) {
    rows[i] = [i];
    for (let j = 1; j <= b.length; j++) {
      rows[i][j] = Math.min(rows[i][j - 1] + 1, rows[i - 1][j] + 1, rows[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
    }
  }
  return rows[a.length][b.length];
}

/** A page for an address that doesn’t lead anywhere, with everything near it. */
export function NotFound({ path: given, pages = SAMPLE, title = "This is as far as it goes", heading: Heading = "h1", home = { label: "Go to the front page", href: "/" }, className, ...props }: NotFoundProps) {
  const [path, setPath] = useState(given ?? "");
  const [query, setQuery] = useState("");
  const [boat, setBoat] = useState<number | null>(null);
  const [canGoBack, setCanGoBack] = useState(false);
  useEffect(() => {
    setPath(given ?? window.location.pathname);
    setCanGoBack(window.history.length > 1);
  }, [given]);

  const { steps, reach, base, missing, near } = useMemo(() => {
    const steps = parts(path);
    const known = pages.map((p) => ({ ...p, steps: parts(p.href) }));
    const starts = (n: number) => known.some((p) => p.steps.length >= n && steps.slice(0, n).every((s, i) => s.toLowerCase() === p.steps[i].toLowerCase()));
    let reach = 0;
    while (reach < steps.length && starts(reach + 1)) reach++;
    const missing = steps[reach] ?? "";
    // what is at the end of the boards, then what is a step back, and so on to the shore
    const near = known
      .filter((p) => p.steps.length)
      .map((p) => {
        let same = 0;
        while (same < reach && p.steps[same]?.toLowerCase() === steps[same].toLowerCase()) same++;
        const next = p.steps[same] ?? "";
        // by its address, by its name (date-picker is the page called Date picker), or by another word for it
        const asked = missing.toLowerCase();
        const called = [next, p.steps.at(-1) ?? "", p.title.trim().replace(/\s+/g, "-")].map((w) => w.toLowerCase());
        // the first of the other words is the one it is known by best
        const known = ` ${p.also ?? ""} `.toLowerCase().indexOf(` ${asked.replace(/[-_]+/g, " ")} `);
        const off = !missing ? 99 : Math.min(...called.map((w) => apart(asked, w)), known < 0 ? 99 : 0.5 + known / 1000);
        return { ...p, same, off, likely: off <= Math.max(1, Math.round(missing.length / 3)) };
      })
      .sort((a, b) => Number(b.likely) - Number(a.likely) || b.same - a.same || a.off - b.off || a.steps.length - b.steps.length);
    return { steps, reach, base: `/${steps.slice(0, reach).join("/")}`, missing, near };
  }, [path, pages]);

  // four lamps are as many as can be read; a longer way is seen from nearer its end
  const cut = Math.max(0, Math.min(steps.length - 4, reach));
  const seen = steps.slice(cut, cut + 4);
  const lit = Math.max(0, reach - cut);
  const lamps = Math.max(1, seen.length);
  const room = lamps > 1 ? lampAt(1, lamps) - lampAt(0, lamps) : 0.4;
  const words = query.trim().toLowerCase();
  const list = (words ? pages.filter((p) => `${p.title} ${p.href} ${p.note ?? ""} ${p.also ?? ""}`.toLowerCase().includes(words)) : near).slice(0, 5);
  const waiting = lit < lamps ? Math.min(0.72, lampAt(lit, lamps) + 0.1) : 0.7;

  return (
    <section data-slot="moon-not-found" className={cn("moon-tray @container min-w-0 [overflow-wrap:anywhere] text-foreground", className)} {...props}>
      <div className="relative h-[250px] overflow-clip rounded-[13px] @[640px]:h-[340px] @[960px]:h-[380px]">
        <Pier lamps={lamps} lit={lit} boat={boat ?? waiting} className="absolute inset-0" />
        <ol aria-label="The address, a step at a time" className="contents">
          {seen.map((s, i) => {
            const place = { "--at": lampAt(i, lamps), "--up": i < lit ? 29 : 33, "--room": room } as React.CSSProperties;
            const href = `/${steps.slice(0, cut + i + 1).join("/")}`;
            return (
              <li key={`${i}-${s}`} className="contents">
                {i < lit ? (
                  <a href={href} className="moon-lost-sign truncate" style={place} onPointerEnter={() => setBoat(lampAt(i, lamps) + 0.05)} onPointerLeave={() => setBoat(null)}>
                    {cut > 0 && i === 0 && "…"}/{s}
                  </a>
                ) : (
                  <span className="moon-lost-sign truncate" data-dark="" style={place}>
                    /{s}
                    <span className="sr-only">, not here</span>
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-7 px-4 pt-7 pb-6 @[640px]:px-6 @[860px]:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] @[860px]:pt-9 @[860px]:pb-8">
        <div>
          <Heading className="text-[clamp(28px,4.6cqw,42px)] leading-[1.08] font-[580] tracking-[-0.04em] text-balance">{title}</Heading>
          <p className="mt-3 max-w-[38em] text-[15px]/[24px] tracking-[-0.01em] text-pretty text-muted-foreground">
            {!steps.length ? (
              "There is no page at this address."
            ) : reach ? (
              <>
                <span className="font-[540] text-foreground">{base}</span> is here, but there is no <span className="font-[540] text-foreground">{missing || "page"}</span> at the end of it.
              </>
            ) : (
              <>
                There is nothing here called <span className="font-[540] text-foreground">{missing}</span>.
              </>
            )}
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <a href={home.href} className={buttonVariants({ className: "h-auto min-h-9 max-w-full shrink py-1.5" })} onPointerEnter={() => setBoat(0.2)} onPointerLeave={() => setBoat(null)}>
              {home.label}
            </a>
            {canGoBack && (
              <Button variant="secondary" register={false} onClick={() => window.history.back()}>
                <ArrowLeft className="rtl:-scale-x-100" />
                Back
              </Button>
            )}
          </div>
        </div>

        <div className="moon-panel self-start px-3.5 pt-3 pb-2">
          <InputGroup className="h-9 text-[14px]">
            <InputAddon>
              <Search className="size-4" aria-hidden />
            </InputAddon>
            <Input
              type="search"
              aria-label="Look for a page"
              placeholder="Look for it by name"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && list[0] && window.location.assign(list[0].href)}
              inputClassName="ps-0 [&::-webkit-search-cancel-button]:hidden"
            />
          </InputGroup>
          <ul className="-mx-1.5 mt-1.5" onPointerLeave={() => setBoat(null)}>
            {list.map((p, i) => {
              const likely = !words && i === 0 && near[0]?.likely;
              return (
                <li key={p.href}>
                  <a href={p.href} onPointerEnter={() => setBoat(0.44 + i * 0.09)} className="group/page flex items-center gap-3 rounded-[9px] px-2 py-2 outline-none hover:bg-foreground/[0.035] focus-visible:outline-2 focus-visible:outline-ring">
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-x-2 text-[14px]/[20px] font-[550] tracking-[-0.01em]">
                        {p.title}
                        {likely && <span className="text-[13px]/[18px] font-[540] text-(--moon-brand-text)">Perhaps this one</span>}
                      </span>
                      <span className="line-clamp-2 text-[13px]/[18px] text-pretty text-muted-foreground">{p.note ?? p.href}</span>
                    </span>
                    <ArrowRight aria-hidden className="size-4 shrink-0 text-(--moon-subtle-foreground) transition-[translate,color] duration-(--moon-tempo-hover) ease-(--moon-ease-quiet) group-hover/page:translate-x-0.5 group-hover/page:text-foreground rtl:-scale-x-100" />
                  </a>
                </li>
              );
            })}
            {!list.length && <li className="px-2 py-5 text-center text-[14px]/[20px] text-muted-foreground">{words ? `Nothing here is called “${query.trim()}”.` : "Look for it by name, above."}</li>}
          </ul>
        </div>
      </div>
    </section>
  );
}

const SAMPLE: SitePage[] = [
  { href: "/guides", title: "Guides", note: "How to do one thing at a time" },
  { href: "/guides/exports", title: "Taking your work with you", note: "Every way out, and what each one keeps" },
  { href: "/guides/exports/csv", title: "Saving as CSV", note: "For a spreadsheet" },
  { href: "/guides/exports/pdf", title: "Saving as PDF", note: "For printing, or for sending" },
  { href: "/guides/exports/pictures", title: "Saving the pictures", note: "All of them, in one folder" },
  { href: "/guides/quiet-hours", title: "Quiet hours", note: "Choosing when nothing is sent" },
  { href: "/changelog", title: "Changelog", note: "What changed, and when" },
  { href: "/pricing", title: "Prices", note: "What it would cost you" },
];

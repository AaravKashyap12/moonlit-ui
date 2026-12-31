"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { Button } from "@/registry/moonlit/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardLink, CardMedia, CardTitle } from "@/registry/moonlit/card";
import type { Demo } from "./types";
import { part } from "@/site/parts/card";

/** The project's cover: a print from the studio's own winter set. */
function Cover({ src, small = false }: { src: string; small?: boolean }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" width={500} height={232} className={small ? "block h-[84px] w-full object-cover" : "block h-[132px] w-full object-cover"} />;
}

function ProjectCard({ title, cover, meta, href }: { title: string; cover: string; meta: string; href: string }) {
  return (
    <Card variant="interactive" className="w-full">
      <CardMedia>
        <Cover src={cover} />
      </CardMedia>
      <CardHeader className="pt-3.5 pb-4">
        <CardTitle className="flex items-center justify-between gap-2">
          <CardLink href={href} onClick={(e) => e.preventDefault()}>
            {title}
          </CardLink>
          <ArrowUpRight
            aria-hidden
            className="size-4 text-(--moon-subtle-foreground) transition-[color,translate] duration-(--moon-tempo-drift) ease-(--moon-ease-quiet) group-hover/card:translate-x-px group-hover/card:-translate-y-px group-hover/card:text-foreground motion-reduce:transition-none"
          />
        </CardTitle>
        <CardDescription>{meta}</CardDescription>
      </CardHeader>
    </Card>
  );
}

function Outstanding() {
  const [fresh, setFresh] = useState(false);
  return (
      <Card className="mx-auto w-full max-w-xs">
        <CardHeader>
          <CardDescription>Outstanding</CardDescription>
          <CardTitle className="text-[34px]/[36px] tracking-[-0.03em] tabular-nums">£18,240</CardTitle>
        </CardHeader>
        <CardContent className="text-[13px]/[18px] text-muted-foreground">12 invoices, 3 overdue</CardContent>
        <CardFooter className="justify-between">
          <span role="status" className="text-[13px]/[18px] text-muted-foreground">{fresh ? "Updated just now" : "Updated 2 min ago"}</span>
          <Button size="sm" variant="secondary" onClick={() => setFresh(true)}>
            Refresh
          </Button>
        </CardFooter>
      </Card>
  );
}

function Proof({ state }: { state: string }) {
  if (state === "stat") return <Outstanding />;
  return (
    <div className="mx-auto grid w-full max-w-[520px] gap-5 sm:grid-cols-2">
      <ProjectCard title="Winter folio" cover="/art/wide-mere.avif" meta="48 files, edited today" href="#winter" />
      <ProjectCard title="Field guide" cover="/art/wide-pines.avif" meta="12 plates, 3 to approve" href="#guide" />
    </div>
  );
}

/** Tile: the card lifts off the stack, the sheet beneath shows, and it settles back. */
function Tile({ run }: { run: number }) {
  const [lifted, setLifted] = useState(false);
  useEffect(() => {
    if (!run) return;
    setLifted(true);
    const t = setTimeout(() => setLifted(false), 1100);
    return () => clearTimeout(t);
  }, [run]);
  return (
    <Card variant="interactive" data-lifted={lifted ? "" : undefined} className="w-[220px]">
      <CardMedia>
        <Cover src="/art/wide-mere.avif" small />
      </CardMedia>
      <CardHeader className="pt-3 pb-4">
        <CardTitle>Winter folio</CardTitle>
        <CardDescription>48 files, edited today</CardDescription>
      </CardHeader>
    </Card>
  );
}

function Default({ state }: { state: string }) {
  if (state === "stat")
    return (
      <div className="mx-auto w-full max-w-xs rounded-lg border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <p className="text-sm text-gray-500">Outstanding</p>
        <p className="mt-1 text-3xl font-bold text-gray-900 dark:text-gray-100">$18,240</p>
        <p className="mt-2 text-sm text-gray-500">12 invoices, 3 overdue</p>
      </div>
    );
  return (
    <div className="mx-auto grid w-full max-w-[520px] gap-5 sm:grid-cols-2">
      {["Northfield rebrand", "Q4 retainer"].map((t) => (
        <a
          key={t}
          href="#"
          className="block overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-md dark:border-gray-800 dark:bg-gray-900"
        >
          <div className="h-24 bg-gray-100 dark:bg-gray-800" />
          <div className="p-4">
            <p className="font-semibold text-gray-900 dark:text-gray-100">{t}</p>
            <p className="text-sm text-gray-500">Updated today</p>
          </div>
        </a>
      ))}
    </div>
  );
}

export const demo: Demo = {
  part,
  Proof,
  Tile,
  Default,
};

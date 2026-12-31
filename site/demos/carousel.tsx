"use client";

import { useEffect, useState } from "react";
import { Carousel, CarouselSlide } from "@/registry/moonlit/carousel";
import { cn } from "@/lib/utils";
import type { Demo } from "./types";
import { part } from "@/site/parts/carousel";

const goods = [
  { id: "lantern", name: "Paper lantern", size: "40 cm", price: "£64.00" },
  { id: "blanket", name: "Star blanket", size: "130 × 180 cm", price: "£185.00" },
  { id: "jug", name: "Jug", size: "1.2 litres", price: "£48.00" },
  { id: "bowl", name: "Mixing bowl", size: "28 cm", price: "£72.00" },
  { id: "candle", name: "Candlestick", size: "Turned ash", price: "£38.00" },
];

/** One thing from the winter catalogue: its engraving, in the ink that suits the theme, over its name and price. */
function Plate({ p, size = "lg" }: { p: (typeof goods)[number]; size?: "lg" | "sm" }) {
  const sm = size === "sm";
  const src = (night: boolean) => `/art/shop-${p.id}${night ? "-night" : ""}${sm ? "-small" : ""}.avif`;
  return (
    <div className={cn("overflow-hidden bg-card shadow-[inset_0_0_0_1px_var(--moon-border-strong)]", sm ? "rounded-[10px]" : "rounded-[14px]")}>
      <div className="relative aspect-[8/5] bg-foreground/[0.035]">
        {[false, true].map((night) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={String(night)} src={src(night)} alt="" loading="lazy" draggable={false} className={cn("absolute inset-0 size-full object-cover", night ? "hidden dark:block" : "dark:hidden")} />
        ))}
      </div>
      {sm ? (
        <p className="truncate px-2.5 py-1.5 text-[12px] leading-4 text-foreground">{p.name}</p>
      ) : (
        <div className="flex items-baseline gap-3 px-5 py-4">
          <span className="text-[15px] font-medium tracking-[-0.01em] text-foreground">{p.name}</span>
          <span className="truncate text-[13px]/[18px] text-muted-foreground">{p.size}</span>
          <span className="ml-auto text-[15px] text-foreground tabular-nums">{p.price}</span>
        </div>
      )}
    </div>
  );
}

function Proof({ state }: { state: string }) {
  const peek = state !== "single";
  return (
    <div className="mx-auto w-full max-w-[560px]">
      <p className="mb-3 text-sm font-medium text-foreground">For the winter table</p>
      <Carousel key={state} aria-label="Winter goods" slideSize={peek ? 0.84 : 1} gap={peek ? 12 : 16}>
        {goods.map((p) => (
          <CarouselSlide key={p.name} label={p.name}>
            <Plate p={p} />
          </CarouselSlide>
        ))}
      </Carousel>
    </div>
  );
}

/** Tile: the strip glides to the next plate and the hairline follows; from the last it returns to the first. */
function Tile({ run }: { run: number }) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (run) setIndex((i) => (i + 1) % 4);
  }, [run]);
  return (
    <div className="w-[230px]">
      <Carousel aria-label="Winter goods" index={index} onIndexChange={setIndex} slideSize={0.74} gap={8} controls={false} className="gap-3">
        {goods.slice(0, 4).map((p) => (
          <CarouselSlide key={p.name} label={p.name}>
            <Plate p={p} size="sm" />
          </CarouselSlide>
        ))}
      </Carousel>
    </div>
  );
}

function Default() {
  return (
    <div className="mx-auto w-full max-w-[480px]">
      <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2">
        {goods.map((p) => (
          <div
            key={p.name}
            className="flex aspect-[16/10] w-full shrink-0 snap-start items-center justify-center rounded-lg border border-gray-200 bg-white text-6xl text-gray-800 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-200"
          >
            {p.name}
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center justify-center gap-2">
        <button type="button" className="rounded-full bg-gray-200 px-3 py-1 text-sm text-gray-700 dark:bg-gray-800 dark:text-gray-300">
          ‹
        </button>
        {goods.map((p, i) => (
          <span key={p.name} className={i === 0 ? "size-2 rounded-full bg-blue-600" : "size-2 rounded-full bg-gray-300 dark:bg-gray-700"} />
        ))}
        <button type="button" className="rounded-full bg-gray-200 px-3 py-1 text-sm text-gray-700 dark:bg-gray-800 dark:text-gray-300">
          ›
        </button>
      </div>
    </div>
  );
}

export const demo: Demo = {
  part,
  Proof,
  Tile,
  Default,
};

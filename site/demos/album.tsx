"use client";

import { useState } from "react";
import { Album, type AlbumPicture } from "@/registry/moonlit/album";
import type { Demo } from "./types";
import { part } from "@/site/parts/album";

/* Made for these examples: drawn, path traced or cut for the library. */
const own = {
  house: new URL("../art/house.avif", import.meta.url).href, lemons: new URL("../art/lemons.avif", import.meta.url).href, lemon: new URL("../art/lemon.avif", import.meta.url).href,
  quay: new URL("../art/quay.avif", import.meta.url).href, boat: new URL("../art/boat.avif", import.meta.url).href, water: new URL("../art/water.avif", import.meta.url).href, windows: new URL("../art/windows.avif", import.meta.url).href,
  balloon: new URL("../art/balloon.avif", import.meta.url).href, aloft: new URL("../art/aloft.avif", import.meta.url).href, basket: new URL("../art/basket.avif", import.meta.url).href,
};
const p = (date: string, src: string, width: number, height: number, alt: string): AlbumPicture => ({ date, src, width, height, alt });
const year: AlbumPicture[] = [
  p("2027-01-16", "/art/sheet-gate.avif", 960, 640, "A field gate in the snow"),
  p("2027-01-16", "/art/sheet-pines.avif", 768, 960, "Pine trunks in the snow"),
  p("2027-01-16", "/art/print-house.avif", 620, 620, "A cottage by the water at night, smoke from its chimney"),
  p("2027-01-17", "/art/sheet-fog.avif", 768, 960, "Telegraph poles going off into fog"),
  p("2027-03-02", own.lemons, 1800, 1200, "Lemons in a blue and white bowl on a striped cloth"),
  p("2027-03-02", own.lemon, 1000, 1000, "Half a lemon, close to"),
  p("2027-05-08", own.quay, 1800, 1200, "A row of tall houses on a quay at dusk"),
  p("2027-05-08", own.boat, 720, 562, "A small red boat tied up in front of a baker’s"),
  p("2027-05-08", own.windows, 452, 722, "Two tall houses with cats in the windows"),
  p("2027-05-08", own.water, 720, 278, "The houses upside down in the water"),
  p("2027-05-08", own.house, 840, 1190, "Three houses above their shops"),
  p("2027-05-09", "/art/sheet-mere.avif", 960, 640, "The moon over a lake, and a boat"),
  p("2027-06-21", own.balloon, 1500, 1000, "A striped balloon over a valley, and two more far away"),
  p("2027-06-21", own.aloft, 532, 722, "The striped balloon"),
  p("2027-06-21", own.basket, 720, 534, "Three people in the basket, one of them waving"),
  p("2027-08-30", "/art/sheet-lantern.avif", 592, 740, "A paper lantern, lit"),
  p("2027-08-30", "/art/plate-clean.avif", 960, 768, "The cottage again, with its lamp lit"),
];

function Proof({ state }: { state: string }) {
  if (state === "plain") return <Album key="plain" label="Ten pictures" pictures={year.slice(4, 14).map(({ date: _, ...x }) => x)} controls={false} defaultSize={2} className="mx-auto max-w-[720px]" />;
  return <Album key="year" label="This year" pictures={year} locale="en-GB" className="mx-auto max-w-[940px]" />;
}

/** Tile: smaller, and larger again. */
function Tile({ run }: { run: number }) {
  const [few] = useState(() => year.slice(4, 13));
  return (
    <div inert className="w-[256px]">
      <Album label="This year" pictures={few} locale="en-GB" size={run % 2 ? 2 : 1} gap={4} controls={false} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };

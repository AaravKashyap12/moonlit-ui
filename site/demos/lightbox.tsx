"use client";

import { useEffect, useRef, useState } from "react";
import { Lightbox, type LightboxImage } from "@/registry/moonlit/lightbox";
import { cn } from "@/lib/utils";
import type { Demo } from "./types";
import { part } from "@/site/parts/lightbox";
import "./demos.css";

/*
 * Prints from the winter list, drawn in code (see tools/art). A print looks
 * the same whatever the page's theme.
 */
const print = (name: string, width: number, height: number, title: string, alt: string, caption: string, src = `/art/sheet-${name}.avif`): LightboxImage => ({
  src,
  thumbSrc: `/art/sheet-${name}-small.avif`,
  width,
  height,
  title,
  alt,
  caption,
});
const images: LightboxImage[] = [
  print("gate", 960, 640, "First snow, 3.40", "A farm gate in falling snow, with tracks running through it.", "The first of six, walked from left to right on one night."),
  print("pines", 768, 960, "Under the pines", "Pine trunks with snow on their weather side, going back into the dark.", "Stippled by hand order: the dots never touch, so the mist stays open."),
  print("house", 960, 768, "Someone\u2019s up", "A snowed-in boathouse at night, one window lit over dark water.", "The only lamp in the set. Everything else is lit by the snow.", "/art/plate-clean.avif"),
  print("mere", 960, 640, "Moon on the mere", "A full moon over black water, a rowing boat pulled up on the bank.", "The moon is bare paper. So is its path across the water."),
  print("hare", 1260, 840, "Hare and moon", "A hare sitting on a hill in front of a full moon, beside a bare tree.", "Cut in lines instead of dots, for the back of the catalogue."),
  print("fog", 768, 960, "Fog, six o\u2019clock", "Telegraph poles fading one after another into fog.", "Three poles, each printed lighter than the last."),
  print("lantern", 592, 740, "Paper lantern", "A round paper lantern glowing in a dark room.", "Every rule bends round the globe, and swells where the paper is in shade."),
  print("morning", 960, 640, "Nobody about", "The sun coming up over ploughed snow, a hare on the ridge.", "The last of the six. The tracks from the first print end here."),
];

function Sheet() {
  return (
    <div className="mx-auto w-full max-w-[720px] rounded-[16px] bg-card p-5 shadow-(--moon-elevation-sheet) sm:p-6">
      <div className="mb-5 flex items-baseline justify-between gap-3">
        <p className="text-sm font-medium text-foreground">Winter prints</p>
        <p className="text-[13px]/[18px] text-muted-foreground">8 prints</p>
      </div>
      <Lightbox images={images} label="Winter prints" />
    </div>
  );
}

function Article() {
  return (
    <article className="mx-auto w-full max-w-[560px]">
      <h3 className="text-[24px]/[28px] tracking-[-0.02em] text-foreground">One night at Ferrow</h3>
      <p className="mt-3 text-sm text-pretty text-muted-foreground">
        Printed in one ink on uncoated paper. The light is the paper itself, left bare. Open a print to look closely.
      </p>
      <Lightbox className="mt-5" images={[images[0], images[1], images[6]]} label="Prints in this note" />
    </article>
  );
}

function Proof({ state }: { state: string }) {
  return state === "inline" ? <Article /> : <Sheet />;
}

/** Tile: a sheet of small prints, and one of them held up to be looked at. It is set down, and the next is held up. */
function Tile({ run }: { run: number }) {
  const [up, setUp] = useState<number | null>(4);
  useEffect(() => {
    if (!run) return;
    setUp(null);
    const t = [window.setTimeout(() => setUp(1), 620), window.setTimeout(() => setUp(null), 2300), window.setTimeout(() => setUp(4), 2900)];
    return () => t.forEach(clearTimeout);
  }, [run]);
  const sheet = [0, 1, 2, 3, 4, 7].map((i) => images[i]);
  return (
    <div className="relative grid w-[252px] grid-cols-3 gap-2 rounded-[14px] bg-card p-3 shadow-(--moon-elevation-sheet)">
      {sheet.map((img, i) => (
        <span
          key={i}
          className={cn(
            "relative block h-[56px] overflow-hidden rounded-[4px] transition-[opacity,scale,translate] duration-(--moon-tempo-sheet) ease-(--moon-ease-quiet) motion-reduce:transition-none",
            up !== null && up !== i && "opacity-30",
            up === i && "z-10 scale-[2.15] rounded-[2px] shadow-[0_2px_8px_rgb(0_0_0/0.18)]",
          )}
          // whichever it is, it is held up in the middle of the sheet
          style={up === i ? { translate: `${(1 - (i % 3)) * 82}px ${i < 3 ? 32 : -32}px` } : undefined}
        >
          <img src={up === i ? img.src : img.thumbSrc} alt="" className="block size-full object-cover" draggable={false} />
        </span>
      ))}
    </div>
  );
}

function Default() {
  return (
    <div className="mx-auto grid w-full max-w-[640px] grid-cols-2 gap-2 sm:grid-cols-4">
      {images.map((img, i) => (
        <img key={i} src={img.src} alt={img.alt} className="aspect-square w-full cursor-pointer rounded border border-gray-200 object-cover hover:opacity-80 dark:border-gray-800" />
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

"use client";

import { useEffect, useRef, useState } from "react";
import { GalleryWall, type GalleryPicture } from "@/registry/moonlit/gallery-wall";
import type { Demo } from "./types";
import { part } from "@/site/parts/gallery-wall";

/* All made for these examples: two path traced, one drawn on a canvas, and the rest cut for the library. */
const pictures: GalleryPicture[] = [
  { src: new URL("../art/house.avif", import.meta.url).href, alt: "Three tall houses above their shops at dusk, one with a hare in the window", width: 840, height: 1190, title: "Flowers, cheese, bread" },
  { src: new URL("../art/lemons.avif", import.meta.url).href, alt: "Lemons in a blue and white bowl on a striped cloth", width: 1800, height: 1200, title: "Lemons", weight: 1.35 },
  { src: "/art/sheet-hare.avif", alt: "A hare on a hill in front of the moon", width: 1260, height: 840, title: "Hare and moon" },
  { src: "/art/sheet-lantern.avif", alt: "A paper lantern, lit", width: 840, height: 1050, title: "Lantern" },
  { src: new URL("../art/lemon.avif", import.meta.url).href, alt: "Half a lemon, close to", width: 1000, height: 1000, title: "Half" },
  { src: "/art/print-gate.avif", alt: "A field gate in the snow", width: 620, height: 620, title: "First snow" },
  { src: "/art/sheet-pines.avif", alt: "Pine trunks in the snow", width: 840, height: 1050, title: "Pines" },
  { src: "/art/print-mere.avif", alt: "The moon over a lake, and a boat", width: 620, height: 620, title: "Moon on the mere", weight: 0.7 },
];

function Looking() {
  return <GalleryWall label="Eight pictures" pictures={pictures} />;
}

function Proof({ state }: { state: string }) {
  if (state === "white") return <GalleryWall key="white" label="Five pictures" pictures={pictures.slice(0, 5)} frames={["black", "blue"]} wall="#dfe3ea" className="mx-auto max-w-[680px]" />;
  return <Looking />;
}

/** Tile: somebody brushes past. */
function Tile({ run }: { run: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [few] = useState(() => pictures.slice(0, 6));
  useEffect(() => {
    if (!run) return;
    const all = [...box.current!.querySelectorAll<HTMLElement>(".moon-wall-frame")];
    const ts = all.map((el, i) => setTimeout(() => {
      // the pointer events a passing hand would make
      for (let k = 0; k < 4; k++) el.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerType: "mouse", movementX: 22 }));
    }, 90 * i));
    return () => ts.forEach(clearTimeout);
  }, [run]);
  // the wall as it is on a page, from the other side of the room
  return (
    <div ref={box} inert className="relative h-[195px] w-[242px]">
      <div className="absolute top-1/2 left-1/2 w-[700px] -translate-x-1/2 -translate-y-1/2 scale-[0.345] [&_.moon-wall]:rounded-[28px]">
        <GalleryWall label="Six pictures" pictures={few} gap={24} />
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };

"use client";

import { DirectionProvider } from "@base-ui/react/direction-provider";
import { useEffect, useRef, useState } from "react";
import { PictureVariations, type PictureVariationsProps, type VariationPicture } from "@/registry/moonlit/picture-variations";
import { Engraving, mixViews, type View } from "./engraving";
import type { Demo } from "./types";
import { part } from "@/site/parts/variations";

/* "A moon over hills", four ways. The next four are drawn from the proportions, so what the cross says is what comes. */
const VIEWS: View[] = [
  { light: 0, x: 0.7, y: 0.3, size: 0.8, hills: 0.3, sharp: 0.1, trees: 0.2, seed: 1 },
  { light: 1, x: 0.25, y: 0.45, size: 0.35, hills: 0.9, sharp: 0.2, trees: 0, seed: 2.6 },
  { light: 0.25, x: 0.35, y: 0.6, size: 0.1, hills: 0.7, sharp: 1, trees: 0, seed: 4 },
  { light: 0.7, x: 0.6, y: 0.75, size: 1, hills: 0.15, sharp: 0, trees: 1, seed: 5.3 },
];
const tell = (v: View) => `${v.light < 0.35 ? "Night" : v.light > 0.7 ? "Morning" : "Dusk"}, a ${v.size > 0.6 ? "large" : "small"} moon over ${v.sharp > 0.5 ? "sharp peaks" : v.hills > 0.5 ? "high hills" : "low hills"}${v.trees > 0.4 ? " with trees" : ""}`;
const draw = (views: View[], turn: number, wide?: boolean) => views.map((v, i): VariationPicture => ({ id: `${turn}-${i}`, alt: tell(v), node: <Engraving of={v} wide={wide} /> })) as PictureVariationsProps["pictures"];

function Four({ ratio, held, words }: { ratio?: number; held?: boolean; words?: PictureVariationsProps["words"] }) {
  const [views, setViews] = useState(VIEWS);
  const [turn, setTurn] = useState(0);
  const [busy, setBusy] = useState(!!held);
  const [used, setUsed] = useState("");
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const pictures = draw(views, turn, !!ratio && ratio > 1.3);
  return (
    <>
      <PictureVariations
        pictures={pictures}
        ratio={ratio}
        busy={busy}
        words={words}
        onUse={(id) => setUsed(pictures.find((p) => p.id === id)!.alt)}
        onMore={(mix) => {
          setBusy(true);
          setUsed("");
          timer.current = window.setTimeout(() => {
            setViews(mixViews(views, mix, 4));
            setTurn((t) => t + 1);
            setBusy(false);
          }, 1300);
        }}
      />
      <p role="status" className="mt-3 min-h-[18px] px-3 text-[12.5px]/[18px] text-muted-foreground">
        {used && `Using: ${used}.`}
      </p>
    </>
  );
}

function State({ state }: { state: string }) {
  switch (state) {
    case "wide":
      return (
        <div className="mx-auto max-w-[620px]">
          <Four ratio={1.7} />
        </div>
      );
    case "busy":
      return <Four held />;
    case "rtl":
      return (
        <DirectionProvider direction="rtl">
          <div dir="rtl" lang="ar">
            <Four words={{ more: "أربع صور أخرى", even: "قليل من كل واحدة", use: "استخدم هذه" }} />
          </div>
        </DirectionProvider>
      );
    default:
      return <Four />;
  }
}
function Proof({ state }: { state: string }) {
  return (
    <div className={state === "wide" ? "mx-auto w-full" : "mx-auto w-full max-w-[420px]"}>
      <State key={state} state={state} />
    </div>
  );
}

const PLACES = [
  [0.5, 0.5],
  [0.72, 0.66],
  [0.3, 0.7],
  [0.68, 0.32],
] as const;
/** Tile: the cross is dragged, and one of the four grows. */
function Tile({ run }: { run: number }) {
  const [x, y] = PLACES[run % PLACES.length]!;
  return (
    <div className="moon-variations size-[178px]">
      <div className="moon-variations-field h-full" style={{ gridTemplateColumns: `${x}fr ${1 - x}fr`, gridTemplateRows: `${y}fr ${1 - y}fr` }}>
        {VIEWS.map((v, i) => (
          <span key={i} className="moon-variations-tile">
            <span className="moon-variations-picture !animate-none">
              <Engraving of={v} />
            </span>
          </span>
        ))}
        <span className="moon-variations-handle !size-7" style={{ insetInlineStart: `${x * 100}%`, top: `${y * 100}%` }} />
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };

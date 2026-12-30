"use client";

import { Move } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "./button";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./picture-variations.css";

/*
 * Picture variations: four to choose between, without having to choose.
 *
 * The cross where the four meet is the handle. Drag it and the one you like
 * grows as the others give way, and the next four are made in just those
 * proportions: mostly this, some of that, none of the last. It says what you
 * can see but would find hard to put into words.
 */

export type VariationPicture = { id: string; alt: string; /** Its address, or draw it yourself with `node`. */ src?: string; node?: React.ReactNode };
/** How much of each, in the order they were given. They come to 1. */
export type VariationMix = [number, number, number, number];

type Words = { mix: string; place: [string, string, string, string]; even: string; mostly: (first: string, rest: string[]) => string; more: string; busy: string; use: string; share: (n: number) => string };
const WORDS: Words = {
  mix: "How much of each",
  place: ["the first", "the second", "the third", "the fourth"],
  even: "A little of all four",
  mostly: (first, rest) => (rest.length ? `Mostly ${first}, some of ${rest.join(" and ")}` : `Almost all ${first}`),
  more: "Four more like this",
  busy: "Making four more",
  use: "Use this one",
  share: (n) => `${n}%`,
};

export type PictureVariationsProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** Four of them: top left, top right, bottom left, bottom right. */
  pictures: [VariationPicture, VariationPicture, VariationPicture, VariationPicture];
  /** Make four more in these proportions. */
  onMore: (mix: VariationMix) => void;
  onUse?: (id: string) => void;
  busy?: boolean;
  /** Width over height. Default 1. */
  ratio?: number;
  words?: Partial<Words>;
};

const LEAST = 0.13;
const within = (n: number) => Math.min(1 - LEAST, Math.max(LEAST, n));

/** Four pictures round a handle. Where it's dragged says how much of each to put in the next four. */
export function PictureVariations({ pictures, onMore, onUse, busy, ratio = 1, words: wordsProp, className, ...props }: PictureVariationsProps) {
  const words = { ...WORDS, ...wordsProp };
  const [at, setAt] = useState<[number, number]>([0.5, 0.5]);
  const [held, setHeld] = useState(false);
  const field = useRef<HTMLDivElement>(null);
  const ids = pictures.map((p) => p.id).join();
  // four new ones start even again
  const was = useRef(ids);
  useEffect(() => {
    if (was.current === ids) return;
    was.current = ids;
    setAt([0.5, 0.5]);
  }, [ids]);

  const [x, y] = at;
  // the ends of its travel mean none at all of what's been pushed aside
  const full = (n: number) => (n - LEAST) / (1 - LEAST * 2);
  const [u, v] = [full(x), full(y)];
  const mix: VariationMix = [u * v, (1 - u) * v, u * (1 - v), (1 - u) * (1 - v)];
  const moved = Math.abs(x - 0.5) > 0.015 || Math.abs(y - 0.5) > 0.015;
  const order = mix.map((m, i) => [m, i] as const).sort((a, b) => b[0] - a[0]);
  const say = order[0]![0] < 0.34 ? words.even : words.mostly(words.place[order[0]![1]]!, order.slice(1).filter(([m]) => m > 0.12).map(([, i]) => words.place[i]!));

  const pull = (e: React.PointerEvent) => {
    const box = field.current!.getBoundingClientRect();
    const rtl = getComputedStyle(field.current!).direction === "rtl";
    const across = (e.clientX - box.left) / box.width;
    setAt([within(rtl ? 1 - across : across), within((e.clientY - box.top) / box.height)]);
  };

  return (
    <div data-slot="moon-variations" data-held={held || undefined} data-busy={busy || undefined} className={cn("moon-variations", className)} {...props}>
      <div ref={field} className="moon-variations-field" style={{ aspectRatio: ratio, gridTemplateColumns: `${x}fr ${1 - x}fr`, gridTemplateRows: `${y}fr ${1 - y}fr` }}>
        {pictures.map((p, i) => (
          <button key={i} type="button" disabled={!onUse || busy} aria-label={onUse ? `${words.use}: ${p.alt}` : p.alt} className="moon-variations-tile" onClick={() => onUse?.(p.id)}>
            <span key={p.id} className="moon-variations-picture" style={{ animationDelay: `${i * 110}ms` }}>
              {p.node ?? <img src={p.src} alt="" draggable={false} />}
            </span>
            {onUse && (
              <span aria-hidden className="moon-variations-use">
                {words.use}
              </span>
            )}
            <span aria-hidden className="moon-variations-share" data-shown={(moved && !busy) || undefined}>
              {words.share(Math.round(mix[i]! * 100))}
            </span>
          </button>
        ))}
        <div
          role="slider"
          tabIndex={busy ? -1 : 0}
          aria-label={words.mix}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(order[0]![0] * 100)}
          aria-valuetext={say}
          aria-disabled={busy || undefined}
          className="moon-variations-handle"
          style={{ insetInlineStart: `${x * 100}%`, top: `${y * 100}%` }}
          onPointerDown={(e) => {
            if (e.button || busy) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            setHeld(true);
          }}
          onPointerMove={(e) => held && pull(e)}
          onPointerUp={() => setHeld(false)}
          onPointerCancel={() => setHeld(false)}
          onDoubleClick={() => setAt([0.5, 0.5])}
          onKeyDown={(e) => {
            if (busy) return;
            const side = getComputedStyle(e.currentTarget).direction === "rtl" ? -1 : 1;
            const step = 0.06;
            const by = { ArrowLeft: [-step * side, 0], ArrowRight: [step * side, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
            if (e.key === "Home" || e.key === "Escape") setAt([0.5, 0.5]);
            else if (by) setAt([within(x + by[0]!), within(y + by[1]!)]);
            else return;
            e.preventDefault();
          }}
        >
          <Move aria-hidden />
        </div>
      </div>
      <div className="moon-variations-foot">
        <span role="status" aria-live={held ? "off" : "polite"}>
          {busy ? words.busy : say}
        </span>
        <Button size="sm" register={false} loading={busy} onClick={() => onMore(mix)}>
          {words.more}
        </Button>
      </div>
    </div>
  );
}

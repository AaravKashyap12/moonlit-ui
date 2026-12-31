"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Contents } from "@/registry/moonlit/contents";
import type { Demo } from "./types";
import { part } from "@/site/parts/contents";

const narrow = "(max-width: 700px)";
const useNarrow = () =>
  useSyncExternalStore(
    (run) => {
      const m = matchMedia(narrow);
      m.addEventListener("change", run);
      return () => m.removeEventListener("change", run);
    },
    () => matchMedia(narrow).matches,
    () => false,
  );

const text: { id: string; head: string; sub?: boolean; body: string[] }[] = [
  { id: "paper", head: "Choose the paper first", body: ["Everything after this depends on it. A smooth sheet holds a fine line and shows every fingerprint. A rough one drinks the ink and forgives you.", "Hold two sheets to a window. If you can read this page through one of them, use it for proofs and keep the other for the print.", "Cut a few more than you need. The first ten are for learning what the day is like: how warm the room is, how wet the ink, how patient you are."] },
  { id: "ink", head: "Less ink than you think", body: ["Put a little on the slab and roll it out until it sounds like rain on a tent. If it sounds like frying, there is too much.", "Two thin passes beat one thick one. The letters stay open, and the page dries before supper."] },
  { id: "colour", head: "Mixing a colour", sub: true, body: ["Start with the lightest and add the dark to it with the corner of a knife. A dot of black is a great deal of black.", "Dab some on the real paper, wait for it to dry, and look again by daylight. It will have moved."] },
  { id: "proof", head: "The first proof", body: ["The first one is never right, and it isn’t meant to be. It tells you which corner is low and which letter is upside down.", "Mark it with a pencil. Every fault has one cause, so change one thing, print again, and compare the two side by side.", "When three sheets in a row look the same, stop changing things."] },
  { id: "wrong", head: "When it goes wrong", body: ["Pale in the middle: the packing is thin. Put one sheet of tissue under it.", "Doubled edges: the paper moved. Check the pins, then check your thumbs.", "Grey all over: the ink is tired. Wash the slab, have a cup of tea, and start with a clean one."] },
  { id: "drying", head: "Drying and folding", body: ["Lay the sheets out one by one, not in a pile. They need a night, or two if it is raining.", "Fold with the grain, press the fold with the back of a spoon, and sign the ones you like."] },
];

function Moon() {
  return (
    <svg viewBox="0 0 560 210" aria-hidden className="mt-6 block w-full rounded-[10px]">
      <rect width="560" height="210" fill="#131c3a" />
      <circle cx="392" cy="92" r="52" fill="#f1ecdd" />
      {Array.from({ length: 25 }, (_, i) => <path key={i} d={`M${120 + ((i * 53) % 90)} ${22 + i * 5.4}H${548 - ((i * 37) % 70)}`} stroke={i % 3 ? "#22305c" : "#2c3d72"} strokeWidth="1.500" opacity={i > 3 && i < 23 ? 0.9 : 0.5} />)}
      <circle cx="392" cy="92" r="52" fill="#f1ecdd" />
      {Array.from({ length: 18 }, (_, i) => { const y = 46 + i * 5.4, w = Math.sqrt(Math.max(0, 52 ** 2 - (y - 92) ** 2)) * (0.55 + ((i * 7) % 5) * 0.09); return <path key={i} d={`M${392 - w} ${y}h${w * (0.9 + ((i * 3) % 4) * 0.25)}`} stroke="#c9c2ab" strokeWidth="1.200" />; })}
      <path d="M0 168c70-34 128-30 196-6 60 21 118 18 180-4 64-22 124-20 184 2v50H0Z" fill="#0a1024" />
      <path d="M96 150c-2-14 1-24 9-31-4-9-5-17-2-23 5 3 8 10 9 19 3-8 7-13 12-14 1 8-2 16-8 23 6 8 7 18 3 27Z" fill="#0a1024" />
    </svg>
  );
}

function Page({ start = 0 }: { start?: number }) {
  const article = useRef<HTMLElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const phone = useNarrow();
  // part of the way down, at the head of a section, clear of the bar on a phone
  useEffect(() => {
    const [box, head] = [scroller.current, article.current?.querySelectorAll("h3, h4")[start]];
    if (box && head && start) box.scrollTop += head.getBoundingClientRect().top - box.getBoundingClientRect().top - (phone ? 84 : 28);
  }, [start, phone]);
  const list = <Contents article={article} headings="h3, h4" layout={phone ? "bar" : "list"} hash={false} offset={phone ? 72 : 28} />;
  return (
    <div className="mx-auto w-full max-w-[840px] rounded-[18px] bg-muted p-1.5 shadow-[inset_0_0_0_1px_var(--border)]">
      <div ref={scroller} tabIndex={0} role="region" aria-label="Article" className="h-[540px] overflow-y-auto overscroll-contain rounded-[13px] bg-card text-foreground shadow-(--moon-elevation-sheet) outline-none [scrollbar-width:thin] focus-visible:outline-2 focus-visible:outline-ring">
        {phone && <div className="sticky top-0 z-10 border-b">{list}</div>}
        <div className="flex justify-center gap-14 px-9 max-[700px]:px-5">
          <article ref={article} className="w-full max-w-[470px] min-w-0 pb-14 pt-10 text-[15px]/[25px]">
            <p className="text-[13px] font-medium text-(--moon-brand)">From the workshop</p>
            {/* an h2: this stands on a page that has an h1 of its own */}
            <h2 className="mt-2 text-[31px]/[36px] font-[570] tracking-[-0.03em] text-balance">How to print a page, slowly</h2>
            <Moon />
            {text.map((s) => (
              <section key={s.id}>
                {s.sub ? <h4 id={s.id} className="mt-7 text-[16px]/[24px] font-[580] tracking-[-0.01em] outline-none">{s.head}</h4> : <h3 id={s.id} className="mt-10 text-[20px]/[27px] font-[570] tracking-[-0.02em] outline-none">{s.head}</h3>}
                {s.body.map((p) => <p key={p} className="mt-3 text-[color-mix(in_srgb,var(--foreground)_82%,var(--card))] text-pretty">{p}</p>)}
              </section>
            ))}
          </article>
          {!phone && <div className="sticky top-0 w-[204px] shrink-0 self-start pt-11">{list}</div>}
        </div>
      </div>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return <Page key={state} start={state === "middle" ? 2 : 0} />;
}

/** Tile: the page moves on, and ink soaks in beside what was read. */
function Tile({ run }: { run: number }) {
  const article = useRef<HTMLElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const [round, setRound] = useState(0);
  useEffect(() => {
    if (!run) return;
    const go = (ms: number, top: number) => window.setTimeout(() => scroller.current?.scrollTo({ top, behavior: "smooth" }), ms);
    const t = [go(0, 0), go(1500, 150), go(3000, 560), window.setTimeout(() => (scroller.current?.scrollTo({ top: 0 }), setRound((r) => r + 1)), 6400)];
    return () => t.forEach(clearTimeout);
  }, [run]);
  return (
    <div className="relative w-[210px]">
      <div ref={scroller} aria-hidden className="absolute inset-y-0 -end-3 w-px overflow-hidden opacity-0">
        <article ref={article} className="w-[300px]">
          {["Choose the paper first", "Less ink than you think", "The first proof", "When it goes wrong"].map((h, i) => (
            <section key={h} style={{ height: [170, 240, 190, 260][i] }}><h2 id={`tile-${i}`}>{h}</h2>{"word ".repeat(230)}</section>
          ))}
        </article>
      </div>
      <Contents key={round} article={article} hash={false} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };

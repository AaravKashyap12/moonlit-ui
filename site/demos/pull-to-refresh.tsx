"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PullToRefresh } from "@/registry/moonlit/pull-to-refresh";
import type { Demo } from "./types";
import { Tip } from "./tip";
import { part } from "@/site/parts/pull-to-refresh";

type Word = { id: number; who: string; tone: string; when: string; text: string };
const tones = { Priya: "#c92c6c", Tom: "#12805a", Kofi: "#a35c00", Ada: "#2f5bff", Harbour: "#26407f" };
const word = (id: number, who: keyof typeof tones, when: string, text: string): Word => ({ id, who, tone: tones[who], when, text });
const seen = [
  word(1, "Harbour", "08:40", "The slip is wet. Go round by the steps."),
  word(2, "Tom", "08:12", "First sheet of the day is upside down. A good sign."),
  word(3, "Priya", "07:55", "Frost on the lower path as far as the bench."),
  word(4, "Kofi", "Tue", "Somebody has mended the bell."),
  word(5, "Ada", "Tue", "The rough paper has come. It smells of rain."),
  word(6, "Harbour", "Tue", "Low water at four. Mind the weed."),
];
/** What is waiting each time, then nothing. */
const waves = [
  [word(11, "Priya", "09:31", "The moon is still up, over the pier."), word(12, "Kofi", "09:26", "Two seals, by the green door."), word(13, "Tom", "09:14", "Dark blue is on. It wants an hour.")],
  [word(21, "Ada", "09:58", "Tea is made.")],
  [],
];

const Row = ({ of }: { of: Word }) => (
  <li className="flex gap-3 border-b px-4 py-3">
    <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full text-[12px] font-semibold text-white" style={{ background: of.tone }}>{of.who[0]}</span>
    <span className="min-w-0 flex-1 text-[13.5px]/[19px]"><span className="flex items-baseline justify-between"><b className="font-[560]">{of.who}</b><span className="text-[12px] text-muted-foreground tabular-nums">{of.when}</span></span><span className="text-pretty">{of.text}</span></span>
  </li>
);
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function Feed({ none, pulled }: { none?: boolean; pulled?: boolean }) {
  const [list, setList] = useState(pulled ? [...waves[0], ...seen] : seen);
  const wave = useRef(none ? 2 : pulled ? 1 : 0);
  const check = useCallback(async () => (await wait(180), waves[Math.min(wave.current, 2)].length), []);
  const refresh = useCallback(async () => {
    await wait(900);
    const more = waves[Math.min(wave.current++, 2)];
    setList((l) => [...more, ...l]);
  }, []);
  return (
    <div className="mx-auto w-full max-w-[372px]">
      <div className="h-[540px] rounded-[38px] bg-[#0c0d10] p-[7px] shadow-[0_0_0_1px_rgb(0_0_0/0.4),inset_0_0_0_1.5px_rgb(255_255_255/0.14)] dark:bg-black dark:shadow-[0_0_0_1px_rgb(255_255_255/0.2)]">
        <div className="flex h-full flex-col overflow-clip rounded-[31px] bg-card text-foreground">
          <h2 className="border-b px-5 pb-3 pt-6 text-[20px]/[26px] font-[580] tracking-[-0.022em]">The coast road</h2>
          <PullToRefresh check={check} onRefresh={refresh} words={["new word", "new words"]} unread={pulled ? 3 : 0} aria-label="The coast road" role="region" className="min-h-0 flex-1">
            <ul>{list.map((w) => <Row key={w.id} of={w} />)}</ul>
          </PullToRefresh>
        </div>
      </div>
      <p className="px-3 pt-3 text-center text-[13px]/[18px] text-muted-foreground"><Tip touch="Pull the list down, and look before you let go.">Pull the list down with the mouse, and look before you let go.</Tip></p>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return <Feed key={state} none={state === "none"} pulled={state === "pulled"} />;
}

/** Tile: pulled, three are counted, and the line is left. */
function Tile({ run }: { run: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [list, setList] = useState(seen.slice(0, 4));
  useEffect(() => {
    if (!run || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setList(seen.slice(0, 4));
    const el = box.current?.querySelector<HTMLElement>("[data-slot='moon-pull']");
    if (!el) return;
    const r = el.getBoundingClientRect();
    const send = (type: string, dy: number, to: EventTarget = window) => to.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: r.left + 80, clientY: r.top + 20 + dy, pointerType: "mouse", button: 0 }));
    let frame = 0;
    const t: number[] = [];
    t.push(
      window.setTimeout(() => {
        send("pointerdown", 0, el);
        const t0 = performance.now();
        const step = (now: number) => {
          const k = Math.min(1, (now - t0) / 1100);
          send("pointermove", 170 * (1 - (1 - k) ** 2));
          if (k < 1) frame = requestAnimationFrame(step);
          else t.push(window.setTimeout(() => send("pointerup", 170), 350));
        };
        frame = requestAnimationFrame(step);
      }, 60),
    );
    return () => (cancelAnimationFrame(frame), t.forEach(clearTimeout), void send("pointerup", 0));
  }, [run]);
  return (
    <div ref={box} className="-mx-5 h-[232px] w-[286px] scale-[0.86] overflow-clip rounded-[15px] bg-card text-foreground shadow-(--moon-elevation-float)">
      <PullToRefresh check={() => 3} onRefresh={async () => (await wait(500), setList((l) => [...waves[0], ...l]))} words={["new word", "new words"]} className="h-full">
        <ul>{list.map((w) => <Row key={w.id} of={w} />)}</ul>
      </PullToRefresh>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };

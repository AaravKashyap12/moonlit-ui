"use client";

import { useEffect, useRef, useState } from "react";
import { LogViewer, type LogLine } from "@/registry/moonlit/log-viewer";
import { part } from "@/site/parts/log-viewer";
import { Tray } from "./data-tray";
import type { Demo } from "./types";

/** The same log every time, so server and client write the same lines. */
function writer(seed: number) {
  let t = seed;
  const r = () => (t = (t * 9301 + 49297) % 233280) / 233280;
  let at = Date.UTC(2026, 11, 30, 14, 2, 11);
  let n = 0;
  return (): LogLine => {
    n++;
    at += 300 + r() * 2600;
    const bad = n > 118 && n < 160;
    const k = r();
    const line = (level: LogLine["level"], text: string): LogLine => ({ id: `l${n}`, at, level, text });
    if (n === 117) return line("warn", "Certificate for api.fieldnotes.example expires in 0 days");
    if (bad && k < 0.42) return line("error", `Payment ${Math.floor(4000 + r() * 900)} failed: could not reach the bank after ${Math.floor(3 + r() * 3)} tries`);
    if (bad && k < 0.6) return line("warn", `Queue is ${Math.floor(20 + r() * 400)} items behind`);
    if (k < 0.52) return line("info", `GET /orders/${Math.floor(1000 + r() * 8000)} 200 in ${Math.floor(14 + r() * 180)}ms`);
    if (k < 0.72) return line("info", `Sent receipt to customer ${Math.floor(100 + r() * 900)}`);
    if (k < 0.84) return line("debug", `Cache kept ${Math.floor(60 + r() * 39)}% of 512 pages`);
    if (k < 0.95) return line("info", `Saved "${["autumn", "prints", "studio", "letters"][Math.floor(r() * 4)]}" as draft ${Math.floor(1 + r() * 40)}`);
    return line("warn", `Slow answer from search: ${Math.floor(900 + r() * 2200)}ms`);
  };
}
const past = (many: number) => {
  const next = writer(11);
  return Array.from({ length: many }, next);
};
const start = past(186);

/** Lines keep arriving while it is on the screen. */
function useLive(on: boolean) {
  const [lines, setLines] = useState(start);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!on || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const next = writer(11);
    for (let i = 0; i < start.length; i++) next();
    let id = 0;
    const watch = new IntersectionObserver(([e]) => {
      window.clearInterval(id);
      if (e?.isIntersecting) id = window.setInterval(() => setLines((l) => (l.length > 900 ? l : [...l, next()])), 1400);
    });
    if (ref.current) watch.observe(ref.current);
    return () => {
      watch.disconnect();
      window.clearInterval(id);
    };
  }, [on]);
  return [ref, lines] as const;
}

function Proof({ state }: { state: string }) {
  const [ref, lines] = useLive(state === "live");
  return (
    <div ref={ref}>
      <Tray title="Orders service" note="30 December, times in UTC" wide>
        <LogViewer label="Orders service log" lines={state === "empty" ? [] : lines} defaultFolded={state === "folded"} />
      </Tray>
    </div>
  );
}

const few = start.slice(104, 146);
/** Tile: the lines slide together into a handful of sentences, and apart again. */
function Tile({ run }: { run: number }) {
  const [folded, setFolded] = useState(false);
  useEffect(() => {
    if (run) setFolded((f) => !f);
  }, [run]);
  return (
    <div className="w-[262px] [&_.moon-log-bar]:hidden! [&_.moon-log-frame]:mt-0! [&_.moon-log-span]:hidden!">
      <LogViewer label="Log" lines={few} height={150} folded={folded} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };

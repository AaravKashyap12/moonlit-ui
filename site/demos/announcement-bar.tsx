"use client";

import { useEffect, useState } from "react";
import { AnnouncementBar } from "@/registry/moonlit/announcement-bar";
import { Slider } from "@/registry/moonlit/slider";
import { Ware, wares } from "./snaps";
import type { Demo } from "./types";
import { part } from "@/site/parts/announcement-bar";

const day = (h: number, m = 0) => new Date(2026, 5, 18, h, m).getTime();
const from = day(22), until = day(25), since = day(18);
const words = {
  before: "We are moving the shop tonight. You can’t order while we do.",
  during: "We are moving the shop. Orders wait until it is over.",
  after: "The shop is open again.",
};
/** The ruler goes by five minutes. */
const STEP = 5 * 60_000;
const clock = (t: number) => new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" }).format(t);

function Shop({ at, away }: { at: number; away?: boolean }) {
  const [now, setNow] = useState(at);
  const [why, setWhy] = useState(false);
  return (
    <div className="mx-auto w-full max-w-[860px]">
      <div className="h-[430px] overflow-clip rounded-[18px] max-sm:h-[372px] bg-background text-foreground shadow-(--moon-elevation-float)">
        <AnnouncementBar {...words} from={from} until={until} since={since} now={now} defaultOpen={!away} linger={600} action={<button type="button" aria-expanded={why} onClick={() => setWhy(!why)} className="rounded-[4px] text-(--moon-brand-text) outline-none moon-target hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">Why</button>} />
        <div className="flex items-center gap-6 px-6 pt-5 text-[14px] max-sm:px-4"><span className="font-[580]">Low Tide Press</span><span className="ms-auto text-muted-foreground">Prints</span><span className="text-muted-foreground">Books</span></div>
        {why && <p className="px-6 pt-4 text-[13.5px]/[20px] text-pretty text-muted-foreground max-sm:px-4">The new shop has room for a second press. The van is free tonight, and most of you are asleep.</p>}
        <div className="grid grid-cols-3 gap-5 px-6 pt-6 max-sm:grid-cols-2 max-sm:gap-3 max-sm:px-4">
          {wares.map((w, i) => (
            <div key={w.id} className={i === 2 ? "max-sm:hidden" : undefined}>
              <Ware of={w.id} className="block w-full rounded-[12px]" />
              <p className="mt-2.5 text-[14px]/[20px] font-medium">{w.name}</p><p className="text-[13px]/[18px] text-muted-foreground tabular-nums">£{w.price}</p>
            </div>
          ))}
        </div>
      </div>
      {/* the evening as a ruler, an hour to a mark */}
      <Slider label="Move the clock" className="mx-auto mt-6 max-w-[440px]" print={(v) => clock(since + v * STEP)} min={0} max={(day(26, 30) - since) / STEP} largeStep={12} ticks={{ minor: 3, major: 12 }} value={(now - since) / STEP} onValueChange={(v) => setNow(since + v * STEP)} />
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return <Shop key={state} at={state === "during" ? day(23, 50) : state === "after" ? day(25, 25) : day(18, 40)} away={state === "away"} />;
}

/** Tile: an evening goes by in four seconds, and the words follow it. */
function Tile({ run }: { run: number }) {
  const [now, setNow] = useState(day(18, 40));
  useEffect(() => {
    if (!run) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return setNow(day(23, 50));
    let frame = 0;
    const t0 = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / 4200);
      setNow(Math.round((day(18, 40) + (day(25, 30) - day(18, 40)) * k) / 300_000) * 300_000);
      if (k < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [run]);
  return (
    <div onClick={(e) => e.preventDefault()} className="-mx-9 h-[210px] w-[350px] scale-[0.8] overflow-clip rounded-[18px] bg-background text-foreground shadow-(--moon-elevation-float)">
      <AnnouncementBar {...words} from={from} until={until} since={since} now={now} linger={600} className="[&_.moon-announce-words]:h-[72px]" />
      <div className="grid grid-cols-3 gap-3 p-4">{wares.map((w) => <Ware key={w.id} of={w.id} className="block w-full rounded-[9px]" />)}</div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };

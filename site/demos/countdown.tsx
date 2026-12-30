"use client";

import { useEffect, useState } from "react";
import { Countdown } from "@/registry/moonlit/countdown";
import type { Demo } from "./types";
import { part } from "@/site/parts/countdown";

/* Made for these examples, in code. */
const balloon = { src: new URL("../art/balloon.avif", import.meta.url).href, alt: "A striped hot-air balloon over a valley, three people waving from the basket", width: 1500, height: 1000 };
const DAY = 864e5;

function Days() {
  const [now] = useState(() => Date.now());
  return <Countdown {...balloon} label="Until we fly" from={now - 19.1 * DAY} to={now + 11.36 * DAY} />;
}
function Last() {
  const [now] = useState(() => Date.now());
  return <Countdown {...balloon} label="Until we fly" from={now - 100e3} to={now + 16e3} done="Up she goes." />;
}

function Proof({ state }: { state: string }) {
  if (state === "last") return <Last />;
  if (state === "over") return <Countdown {...balloon} from="2026-01-01" to="2026-02-01" done="Up she goes." />;
  return <Days />;
}

/** Tile: a week goes by. */
function Tile({ run }: { run: number }) {
  const [at, setAt] = useState(19.4 * DAY);
  useEffect(() => {
    if (!run) return;
    const [a, b] = [(run - 1) % 3, run % 3].map((k) => (k ? 19.4 + k * 5 : 19.4) * DAY);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return setAt(b);
    let raf = 0;
    const t0 = performance.now();
    const go = (t: number) => {
      const k = Math.min(1, (t - t0) / 1700);
      setAt(a + (b - a) * k * k * (3 - 2 * k));
      if (k < 1) raf = requestAnimationFrame(go);
    };
    raf = requestAnimationFrame(go);
    return () => cancelAnimationFrame(raf);
  }, [run]);
  return (
    <div inert className="w-[258px] [&_.moon-countdown-foot]:hidden">
      <Countdown {...balloon} from={0} to={30 * DAY} at={at} lines={44} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };

"use client";

import { useEffect, useRef } from "react";
import { SwipeConfirm } from "@/registry/moonlit/swipe-confirm";
import type { Demo } from "@/site/demos/types";
import { part } from "@/site/parts/swipe";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const pay = [
  { label: "To", value: "Ines Moreau" },
  { label: "Leaves you", value: "£2,570.40" },
  { label: "Undo", value: "Not possible", warn: true },
];

function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto w-full max-w-[420px]">
      {state === "delete" ? (
        <SwipeConfirm
          key={state}
          tone="danger"
          facts={[
            { label: "Also gone from", value: "3 devices" },
            { label: "Shared with", value: "6 people" },
            { label: "Kept for", value: "30 days" },
          ]}
          letGo="Let go to delete them"
          done="48 photographs deleted"
          onConfirm={() => wait(900)}
          onReset={() => {}}
        >
          Slide to delete 48 photographs
        </SwipeConfirm>
      ) : (
        <SwipeConfirm
          key={state}
          facts={pay}
          letGo="Let go to pay"
          done="Paid, just now"
          failed="The bank said no. Nothing has left your account"
          onConfirm={async () => {
            await wait(900);
            if (state === "fails") throw new Error("declined");
          }}
          onReset={() => {}}
        >
          Slide to pay £1,250
        </SwipeConfirm>
      )}
    </div>
  );
}

/** Two facts are out and the door stands just before the third. */
const REST = 0.655;
/** Tile: the door stands open on two facts. It shuts, slides all the way, and comes back to there. */
function Tile({ run }: { run: number }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const track = box.current?.querySelector<HTMLElement>(".moon-swipe-track");
    if (!track) return;
    const put = (open: number) => {
      track.style.setProperty("--at", open.toFixed(4));
      track.querySelectorAll(".moon-swipe-facts > div").forEach((el, i) => el.toggleAttribute("data-seen", open * 3 > i + 0.7));
    };
    if (!run) return put(REST);
    const quiet = (k: number) => 1 - (1 - Math.min(1, Math.max(0, k))) ** 3;
    const t0 = performance.now();
    let f = requestAnimationFrame(function tick(t) {
      const ms = t - t0;
      put(REST * (1 - quiet(ms / 380)) + 0.96 * quiet((ms - 480) / 1000) - (0.96 - REST) * quiet((ms - 2100) / 600));
      if (ms < 2700) f = requestAnimationFrame(tick);
    });
    return () => {
      cancelAnimationFrame(f);
      put(REST);
    };
  }, [run]);
  return (
    <div ref={box} className="w-[356px] [&_.moon-swipe-words]:opacity-[calc(1-var(--at)*1.7)]" style={{ zoom: 0.74 }}>
      <SwipeConfirm facts={pay} onConfirm={() => {}}>
        Slide to pay £1,250
      </SwipeConfirm>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };

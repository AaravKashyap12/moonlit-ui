"use client";

import { useEffect, useRef, useState } from "react";
import { EmojiPicker } from "@/registry/moonlit/emoji-picker";
import type { Demo } from "@/site/demos/types";
import { part } from "@/site/parts/emoji";

function Proof() {
  const [text, setText] = useState("The proofs are in ");
  return (
    <div className="mx-auto flex w-full max-w-[380px] flex-col gap-3">
      <p className="ms-auto min-h-[42px] max-w-full rounded-[17px] rounded-ee-[5px] bg-[#2f5bff] px-4 py-[9px] text-[16px]/[24px] text-white [overflow-wrap:anywhere]" aria-live="polite" aria-label="Your message">
        {text}
      </p>
      <EmojiPicker onPick={(e) => setText((t) => t + e)} />
    </div>
  );
}

/** Tile: a hand passes over the faces, from quiet to glad. */
function Tile({ run }: { run: number }) {
  const box = useRef<HTMLDivElement>(null);
  const last = useRef(0);
  useEffect(() => {
    const map = box.current?.querySelector<HTMLElement>("[role=listbox]");
    if (!map) return;
    const go = (x: number, y: number) => {
      const r = map.getBoundingClientRect();
      map.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerType: "mouse", clientX: r.left + r.width * x, clientY: r.top + r.height * y }));
    };
    if (run === last.current) return;
    last.current = run;
    const t0 = performance.now();
    let f = requestAnimationFrame(function step(t) {
      const k = Math.min(1, (t - t0) / 2300);
      const e = k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) ** 2;
      go(0.18 + 0.66 * e, 0.75 - 0.42 * Math.sin(e * Math.PI * 0.62));
      if (k < 1) f = requestAnimationFrame(step);
      else map.dispatchEvent(new PointerEvent("pointerout", { bubbles: true, pointerType: "mouse", relatedTarget: document.body }));
    });
    return () => cancelAnimationFrame(f);
  }, [run]);
  return (
    <div ref={box} className="w-[380px]" style={{ zoom: 0.58 }}>
      <EmojiPicker />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };

"use client";

import { useEffect, useRef, useState } from "react";
import { GiftCard } from "@/registry/moonlit/gift-card";
import type { Demo } from "./types";
import { engrave, sitting, toneOf } from "./hare";
import { part } from "@/site/parts/gift-card";

/** The hare in front of the moon, cut in level lines, as an address. Made once, in the browser. */
let made: string | undefined;
function portrait() {
  if (made) return made;
  const size = 840;
  const hare = toneOf(size, (g) => {
    g.translate(size * 0.5, size * 0.83);
    g.scale(size * 0.62, size * 0.62);
    sitting(g);
  });
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  engrave(g, size, size, 12, (x, y) => {
    const [u, v] = [x / size - 0.5, y / size - 0.5];
    if (hare(x, y) > 0.5) {
      // the light is behind it, up to the right: its back is lighter than its chest
      const lit = hare(x + 20, y - 20) < 0.5 ? 0.42 : 0;
      return 0.98 - lit;
    }
    const hill = 0.33 - 0.09 * Math.cos(u * 5.4);
    if (v > hill) return 0.56 - (v - hill) * 0.9;
    const moon = Math.hypot(u - 0.13, v + 0.12);
    if (moon < 0.215) return 0;
    return 0.2 + Math.min(0.44, (moon - 0.215) * 1.15);
  });
  return (made = c.toDataURL());
}
function usePortrait() {
  const [src, setSrc] = useState<string>();
  useEffect(() => setSrc(portrait()), []);
  return src;
}

const more = [
  { amount: "£25", code: "7730 1184 0265", from: "Ferrow & Co.", to: "For Ada", inks: ["#b4235a", "#d9822b", "#1b7f8c"] },
  { amount: "£100", code: "0912 6650 3371", from: "Ferrow & Co.", to: "For Kofi", inks: ["#0a6b4f", "#2b62d9", "#101c4f"] },
] as const;

function Proof({ state }: { state: string }) {
  const emblem = usePortrait();
  if (state === "pair")
    return (
      <div className="mx-auto grid w-full max-w-[820px] grid-cols-2 gap-7 max-sm:grid-cols-1">
        {more.map((c) => <GiftCard key={c.code} {...c} emblem={emblem} hint={false} />)}
      </div>
    );
  return <GiftCard amount="£50" code="4821 7730 0516" from="Northfield Studio" to="For Wren, with thanks" emblem={emblem} className="max-w-[540px]" />;
}

/** Tile: it is tilted, and the amount shows. */
function Tile({ run }: { run: number }) {
  const emblem = usePortrait();
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!run) return;
    const stage = box.current?.querySelector("[role=group]");
    const key = (type: string) => stage?.dispatchEvent(new KeyboardEvent(type, { key: "ArrowDown", bubbles: true }));
    key("keydown");
    const t = setTimeout(() => key("keyup"), 1250);
    return () => clearTimeout(t);
  }, [run]);
  return (
    <div ref={box} inert className="w-[238px]">
      <GiftCard amount="£50" code="4821 7730 0516" from="Northfield Studio" to="For Wren" emblem={emblem} hint={false} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };

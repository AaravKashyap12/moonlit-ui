"use client";

import { useEffect, useRef } from "react";
import { Rubbing, type RubbingRef } from "@/registry/moonlit/rubbing";
import type { Demo } from "./types";
import { part } from "@/site/parts/rubbing";

const ship = new URL("../art/coin-ship.svg", import.meta.url).href;

function Proof({ state }: { state: string }) {
  if (state === "coin") return <Rubbing key="coin" shape="coin" says="1 of 12" small="Found on the beach at low water" picture={ship} copy={false} reward={<>A ship. <b>Eleven more to find.</b></>} className="max-w-[420px]" />;
  if (state === "answer") return <Rubbing key="answer" says="A candle" invitation="Tall when I am young, short when I am old. What am I?" copy={false} reward={<>That&rsquo;s it: <b>a candle.</b></>} />;
  return <Rubbing key="code" says="SPRING20" small="20% off until June" />;
}

/** Tile: the pencil goes over it. */
function Tile({ run }: { run: number }) {
  const it = useRef<RubbingRef>(null);
  useEffect(() => {
    if (run) it.current?.rub();
  }, [run]);
  return (
    <div inert className="w-[250px] [&_.moon-rubbing-foot]:hidden">
      <Rubbing key={run} ref={it} says="SPRING20" small="20% off until June" hint={!run} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };

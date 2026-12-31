"use client";

import { useEffect, useState } from "react";
import { NotFound } from "@/registry/moonlit/not-found";
import { Pier } from "@/registry/moonlit/pier";
import type { Demo } from "./types";
import { part } from "@/site/parts/not-found";

function Proof({ state }: { state: string }) {
  return (
    // the pages it points to are made up, so here its links are only looked at: they would lead off this page to nothing
    <div onClickCapture={(e) => (e.target as Element).closest('a[href^="/"]') && e.preventDefault()}>
      <NotFound key={state} path={state === "start" ? "/prcing" : "/guides/exports/cvs"} heading="h2" className="mx-auto max-w-[1080px]" />
    </div>
  );
}

/** Tile: the boat comes out from the shore. */
function Tile({ run }: { run: number }) {
  const [boat, setBoat] = useState(0.72);
  useEffect(() => {
    if (!run) return;
    setBoat(0.3);
    const t = setTimeout(() => setBoat(0.72), 700);
    return () => clearTimeout(t);
  }, [run]);
  return <Pier lamps={3} lit={2} boat={boat} className="h-[164px] w-[256px] rounded-[13px]" />;
}

export const demo: Demo = { part, Proof, Tile };

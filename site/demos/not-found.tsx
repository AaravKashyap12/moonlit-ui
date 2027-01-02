"use client";

import { NotFound } from "@/registry/moonlit/not-found";
import { Pier } from "@/registry/moonlit/pier";
import { usePressed } from "./tile";
import type { Demo } from "./types";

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
  const boat = usePressed(run, 700) ? 0.3 : 0.72;
  return <Pier lamps={3} lit={2} boat={boat} className="h-[164px] w-[256px] rounded-[13px]" />;
}

export const demo: Demo = { Proof, Tile };

"use client";

import { useEffect, useRef } from "react";
import { Globe, type GlobeHandle, type GlobePlace } from "@/registry/moonlit/globe";
import type { Demo } from "./types";
import { part } from "@/site/parts/globe";

const team: GlobePlace[] = [
  { name: "Lisbon", lat: 38.7, lon: -9.1, timeZone: "Europe/Lisbon" },
  { name: "Nairobi", lat: -1.3, lon: 36.8, timeZone: "Africa/Nairobi" },
  { name: "Bengaluru", lat: 13, lon: 77.6, timeZone: "Asia/Kolkata" },
  { name: "Osaka", lat: 34.7, lon: 135.5, timeZone: "Asia/Tokyo" },
  { name: "Montréal", lat: 45.5, lon: -73.6, timeZone: "America/Toronto" },
  { name: "São Paulo", lat: -23.5, lon: -46.6, timeZone: "America/Sao_Paulo" },
];
const links = [[0, 1], [0, 4], [1, 2], [2, 3], [4, 5], [0, 5]] as const;
/** An evening in Lisbon in June, for the state that has to look the same every day. */
const JUNE = Date.UTC(2027, 5, 21, 18, 30);

function Proof({ state }: { state: string }) {
  if (state === "dusk") return <Globe key="dusk" label="Our team, one evening in June" places={team} links={links} at={JUNE} defaultView={{ lat: 26, lon: 22 }} locale="en-GB" />;
  if (state === "bare") return <Globe key="bare" label="The Earth now" time={false} defaultView={{ lat: 18, lon: 78 }} className="max-w-[440px]" />;
  return <Globe key="team" label="Where our team is" places={team} links={links} defaultView={{ lat: 20, lon: 14 }} locale="en-GB" />;
}

/** Tile: it turns to the other side of the world. */
function Tile({ run }: { run: number }) {
  const globe = useRef<GlobeHandle>(null);
  useEffect(() => {
    if (run) globe.current?.turnTo([{ lat: 20, lon: 100 }, { lat: 10, lon: -70 }, { lat: 24, lon: 20 }][run % 3]);
  }, [run]);
  return (
    <div inert className="w-[204px] [&_.moon-globe]:bg-transparent [&_.moon-globe]:p-0 [&_.moon-globe]:shadow-none [&_.moon-globe-view]:bg-transparent [&_.moon-globe-view]:shadow-none">
      <Globe ref={globe} label="The Earth" time={false} at={JUNE} defaultView={{ lat: 24, lon: 30 }} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };

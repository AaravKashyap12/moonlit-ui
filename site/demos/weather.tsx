"use client";

import { useEffect, useRef, useState } from "react";
import { Weather, type WeatherHour } from "@/registry/moonlit/weather";
import type { Demo } from "./types";
import { part } from "@/site/parts/weather";

/** An hour of a made-up March, in a made-up place. [degrees, cloud, rain in mm, wind in km/h, snow] */
type Row = [number, number, number, number, boolean?];
const from = (first: number, rows: Row[]): WeatherHour[] => rows.map(([temp, cloud, rain, wind, snow], i) => ({ at: Date.UTC(2027, 2, 19, first + i), temp, cloud, rain, wind, snow }));
const sun = { sunrise: Date.UTC(2027, 2, 19, 6, 12), sunset: Date.UTC(2027, 2, 19, 18, 16) };

const turning = from(13, [
  [9, 0.2, 0, 12], [9, 0.28, 0, 14], [9, 0.36, 0, 15], [8, 0.45, 0, 16], [7, 0.5, 0, 15], [5, 0.42, 0, 11], [4, 0.3, 0, 8], [3, 0.26, 0, 8], [3, 0.62, 0, 18],
  [3, 0.95, 1.2, 31], [2, 1, 3.6, 44], [1, 1, 2.8, 38], [0, 0.95, 1.6, 22, true], [-1, 0.9, 2.4, 16, true], [-1, 0.85, 1.4, 12, true],
  [-2, 0.55, 0, 9], [-3, 0.28, 0, 7], [-3, 0.16, 0, 6], [-1, 0.12, 0, 6], [1, 0.12, 0, 7], [2, 0.16, 0, 8], [4, 0.2, 0, 9], [5, 0.24, 0, 10], [6, 0.26, 0, 10],
]);
const wetDay = from(9, [
  [7, 1, 0.6, 34], [7, 1, 2.2, 42], [8, 1, 4.6, 52], [8, 1, 5.4, 56], [9, 1, 3.1, 48], [9, 0.9, 0.8, 40], [9, 0.7, 0, 34], [8, 0.55, 0, 28], [7, 0.4, 0, 22], [5, 0.35, 0, 16], [4, 0.3, 0, 12], [4, 0.24, 0, 10],
]);
const night = from(20, [[3, 0.18, 0, 6], [2, 0.16, 0, 6], [1, 0.14, 0, 5], [0, 0.12, 0, 5], [-1, 0.1, 0, 5], [-2, 0.12, 0, 5], [-2, 0.16, 0, 6], [-3, 0.2, 0, 6], [-3, 0.24, 0, 6], [-3, 0.2, 0, 6], [-2, 0.18, 0, 7], [0, 0.16, 0, 8]]);

function Proof({ state }: { state: string }) {
  const hours = state === "wet" ? wetDay : state === "night" ? night : turning;
  return <Weather key={state} place="Ferrow" hours={hours} {...sun} lying={state === "night" ? 0.8 : 0} locale="en-GB" timeZone="UTC" />;
}

/** Tile: the day goes past, from the afternoon into the snow. */
function Tile({ run }: { run: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [night_, setNight] = useState(false);
  useEffect(() => {
    if (run) setNight((n) => !n);
  }, [run]);
  return (
    <div ref={box} inert className="w-[232px] [&_.moon-weather]:rounded-[14px] [&_.moon-weather]:p-[3px] [&_.moon-weather-foot]:hidden [&_.moon-weather-hours]:hidden [&_.moon-weather-kind]:hidden [&_.moon-weather-temp]:text-[34px]/[36px] [&_.moon-weather-temp_sup]:align-[13px] [&_.moon-weather-temp_sup]:text-[10px] [&_.moon-weather-view]:rounded-[12px] [&_.moon-weather-words]:start-3 [&_.moon-weather-words]:top-2">
      <Weather place="Ferrow" hours={night_ ? night : turning} {...sun} lying={night_ ? 0.8 : 0} locale="en-GB" timeZone="UTC" />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };

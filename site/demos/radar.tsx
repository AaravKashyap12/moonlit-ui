"use client";

import { useEffect, useState } from "react";
import { Radar, type RadarAxis, type RadarItem } from "@/registry/moonlit/radar";
import { part } from "@/site/parts/radar";
import { Tray } from "./data-tray";
import type { Demo } from "./types";

const bagAxes: RadarAxis[] = [
  { key: "price", label: "Price", want: "at most", format: { style: "currency", currency: "GBP", maximumFractionDigits: 0 }, miss: "dearer" },
  { key: "room", label: "Room", want: "at least", format: { style: "unit", unit: "liter", unitDisplay: "long", maximumFractionDigits: 0 }, miss: "smaller" },
  { key: "weight", label: "Weight", want: "at most", format: { style: "unit", unit: "gram", maximumFractionDigits: 0 }, miss: "heavier" },
  { key: "rain", label: "In the rain", want: "at least", format: { style: "unit", unit: "hour", maximumFractionDigits: 1 }, miss: "less dry" },
  { key: "pockets", label: "Pockets", want: "at least", format: { maximumFractionDigits: 0 }, miss: "fewer pockets" },
];
const bag = (label: string, price: number, room: number, weight: number, rain: number, pockets: number): RadarItem => ({ id: label, label, values: { price, room, weight, rain, pockets } });
const bags = [bag("Ash", 48, 18, 520, 1, 4), bag("Birch", 74, 22, 610, 3, 6), bag("Cedar", 128, 34, 980, 8, 9), bag("Elm", 62, 26, 840, 2, 7), bag("Hazel", 96, 20, 380, 5, 3), bag("Maple", 110, 28, 640, 6, 5), bag("Rowan", 84, 25, 700, 4, 8), bag("Willow", 142, 24, 460, 9, 5)];
const tasteAxes: RadarAxis[] = ["Sweet", "Sharp", "Fruit", "Body", "Bitter", "Smoke"].map((label) => ({ key: label, label, min: 0, max: 10, want: "about", format: { maximumFractionDigits: 0 } }));
const cup = (label: string, ...v: number[]): RadarItem => ({ id: label, label, values: Object.fromEntries(tasteAxes.map((a, i) => [a.key, v[i]!])) });
const cups = [cup("Harbour blend", 5, 3, 2, 8, 6, 4), cup("Hillside", 6, 8, 9, 3, 2, 0), cup("Night train", 2, 2, 1, 9, 9, 7), cup("Orchard", 8, 6, 7, 5, 2, 1), cup("Slow Sunday", 7, 3, 4, 6, 3, 1)];

function Proof({ state }: { state: string }) {
  if (state === "coffee")
    return (
      <Tray title="How do you like it?" note="Coffee, from 0 to 10">
        <Radar label="Coffees by taste" axes={tasteAxes} items={cups} defaultWish={{ Sweet: 7, Sharp: 5, Fruit: 6, Body: 5, Bitter: 3, Smoke: 1 }} />
      </Tray>
    );
  if (state === "hard")
    return (
      <Tray title="A bag for every day" note="Asking for the lot">
        <Radar label="Bags" axes={bagAxes} items={bags} defaultWish={{ price: 70, room: 30, weight: 500, rain: 6, pockets: 7 }} />
      </Tray>
    );
  if (state === "empty")
    return (
      <Tray title="A bag for every day" note="The shelves are bare">
        <Radar label="Bags" axes={bagAxes.map((a) => ({ ...a, min: 0, max: 100 }))} items={[]} />
      </Tray>
    );
  return (
    <Tray title="A bag for every day" note="Pull the corners to what you want">
      <Radar label="Bags" axes={bagAxes} items={bags} defaultWish={{ price: 100, room: 22, weight: 700, rain: 4, pockets: 5 }} />
    </Tray>
  );
}

const wishes = [
  { price: 100, room: 22, weight: 700, rain: 4, pockets: 5 },
  { price: 100, room: 20, weight: 420, rain: 5, pockets: 3 },
  { price: 140, room: 32, weight: 1000, rain: 7, pockets: 8 },
];
/** Tile: what is wanted changes, and something else comes closest. */
function Tile({ run }: { run: number }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (run) setStep(run % 3);
  }, [run]);
  return (
    <div className="w-[260px] scale-[0.86] [&_.moon-radar-words]:text-center">
      <Radar label="Bags" axes={bagAxes} items={bags} wish={wishes[step]} hideList />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };

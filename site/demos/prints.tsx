"use client";

import { useEffect, useRef, useState } from "react";
import { Prints, type Print, type PrintPlace, type PrintsArrangement } from "@/registry/moonlit/prints";
import type { Demo } from "./types";
import { part } from "@/site/parts/prints";

/* Drawn in code by tools/art, and filed as pictures so they are on the page with it. */
type View = "gate" | "pines" | "mere" | "house" | "fog" | "morning";
type Head = "ines" | "kofi" | "mei" | "ravi" | "sara" | "ada";
type Picture = View | Head;
const VIEWS: View[] = ["gate", "pines", "mere", "house", "fog", "morning"];
const HEADS: Head[] = ["ines", "kofi", "mei", "ravi", "sara", "ada"];

/* One night at Ferrow, looking for somewhere to photograph the winter catalogue. */
const NIGHT: Record<View, Omit<Print, "id" | "src">> = {
  gate: { caption: "First snow, 3.40", alt: "A field gate standing ajar in new snow, a wire fence running off to the right.", back: <Back day="Thursday 3 December, 3.40 pm">Somebody had left it open, so I left it open.</Back> },
  pines: { caption: "Under the pines", alt: "Pine trunks at dusk, snow driven on to one side of each.", back: <Back day="Twenty past four">No wind in here at all. Snow coming down off the branches a cupful at a time.</Back> },
  mere: { caption: "Moon on the mere", alt: "The moon over black water, a rowing boat full of snow, reeds.", back: <Back day="Seven, or just after">Nobody has brought the boat in. For the spread with the blanket, if the thaw holds off.</Back> },
  house: { caption: "Someone's up", alt: "A boathouse under thick snow with one window lit, its light lying on the water.", back: <Back day="Ten to two">There was a jug on the sill. I think it was one of ours.</Back> },
  fog: { caption: "Fog, six o'clock", alt: "Telegraph poles going away into fog.", back: <Back day="Friday 4 December, 6 am">Could hear the wires. Couldn&rsquo;t see the third pole until I had my hand on it.</Back> },
  morning: { caption: "Nobody about", alt: "The sun coming up behind a rise of wind-ribbed snow. A line of small tracks climbs it, and at the top sits a hare.", back: <Back day="Ten past eight">Walked the whole way back in the tracks I&rsquo;d been following. Not mine.</Back> },
};

function Back({ day, children }: { day: string; children: React.ReactNode }) {
  return (
    <span className="flex h-full flex-col justify-between">
      <span className="block max-w-[92%] text-[1.28em] leading-[1.26]">{children}</span>
      <span className="flex items-baseline justify-between text-[0.86em]">
        <span>{day}</span>
        <span>I. Duarte</span>
      </span>
    </span>
  );
}

/* Northfield Studio. Nobody would face the camera. */
const STUDIO: Record<Head, Omit<Print, "id" | "src">> = {
  ines: { caption: "Ines Duarte", alt: "From behind: a long dark plait over a scarf, snow on her shoulders.", back: <Role job="Photographs, and anything out of doors">Took the night at Ferrow. Only just back when this was done.</Role> },
  kofi: { caption: "Kofi Mensah", alt: "From behind: close-cropped hair and a cable jumper.", back: <Role job="Press">Runs the big Heidelberg. Can hear a sheet going in crooked from the stairs.</Role> },
  mei: { caption: "Mei Tanaka", alt: "From behind: a black bob cut dead straight, a dark work jacket.", back: <Role job="Type">Ask her before you track anything. Then don&rsquo;t.</Role> },
  ravi: { caption: "Ravi Iyer", alt: "From behind: a ribbed woollen hat with a bobble, a coat with a hood.", back: <Role job="Paper and delivery">The radiator by his desk does work. He says it&rsquo;s the principle.</Role> },
  sara: { caption: "Sara Lind", alt: "From behind: fair hair pinned up with a pencil, a linen shirt.", back: <Role job="Runs the studio">If you&rsquo;ve lost a pencil, look here first.</Role> },
  ada: { caption: "Ada Okafor", alt: "From behind: a great deal of curly hair, hoop earrings, a striped jersey.", back: <Role job="Drawing and film">Wrote the piano for the winter film as well, since nobody stopped her.</Role> },
};

function Role({ job, children }: { job: string; children: React.ReactNode }) {
  return (
    <span className="flex h-full flex-col justify-between">
      <span className="block max-w-[94%] text-[1.28em] leading-[1.26]">{children}</span>
      <span className="text-[0.9em]">{job}</span>
    </span>
  );
}

const ALL: Record<Picture, Omit<Print, "id" | "src">> = { ...NIGHT, ...STUDIO };

const setOf = (which: readonly Picture[]): Print[] => which.map((name) => ({ id: name, src: `/art/print-${name}.avif`, ...ALL[name] }));
const NIGHT_SET = setOf(VIEWS);
const TEAM_SET = setOf(HEADS);

/** `width` is the widest a print gets on the table. */
export function NightAtFerrow({ width, className }: { width?: number; className?: string }) {
  return <Prints label="One night at Ferrow" prints={NIGHT_SET} printWidth={width} className={className} />;
}

function Night() {
  return <NightAtFerrow className="mx-auto max-w-[760px]" />;
}

function Team() {
  return <Prints label="Northfield Studio, from behind" prints={TEAM_SET} className="mx-auto max-w-[760px]" />;
}

/** The same six, small, sent as a pile. */
function Message() {
  return (
    <div className="mx-auto w-full max-w-[520px] rounded-xl bg-card p-4 pb-2 shadow-(--moon-elevation-sheet) sm:p-6 sm:pb-3">
      <p className="flex items-baseline justify-between gap-4 text-sm">
        <span className="font-medium">Ines Duarte</span>
        <span className="text-[13px]/[18px] text-muted-foreground">Fri 4 Dec, 9.12</span>
      </p>
      <p className="mt-2 max-w-[46ch] text-sm text-pretty">Six from last night, for the winter catalogue. I&rsquo;d open with the boat. Lay them out in order before you decide.</p>
      <Prints label="Six prints from Ferrow" prints={NIGHT_SET} defaultArrangement="pile" printWidth={132} columns={[3, 3]} className="mt-1" style={{ "--prints-least": "0px" } as React.CSSProperties} />
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return state === "team" ? <Team /> : state === "message" ? <Message /> : <Night />;
}

/** The tile's four, put down by hand so they fill a small table. */
const FEW: readonly Picture[] = ["gate", "house", "morning", "mere"];
const PUT: PrintPlace[] = [
  { x: -0.97, y: -0.05, turn: -5.5 },
  { x: -0.31, y: 0.08, turn: 3.2 },
  { x: 0.98, y: 0.03, turn: 5.4 },
  { x: 0.36, y: -0.03, turn: -2.8 },
];
const FEW_SET = setOf(FEW).map((p, i) => ({ ...p, ...PUT[i], caption: undefined, back: undefined }));
/** Tile: gathered, squared up, knocked down on the table, and laid back where they were. */
function Tile({ run }: { run: number }) {
  const [arrangement, setArrangement] = useState<PrintsArrangement>("table");
  const done = useRef(0);
  useEffect(() => {
    if (!run || run === done.current) return;
    done.current = run;
    setArrangement("pile");
    const t = window.setTimeout(() => setArrangement("table"), 1800);
    return () => window.clearTimeout(t);
  }, [run]);
  const oneRow = { "--rows-narrow": 1, "--rows-wide": 1, "--prints-least": "150px" } as React.CSSProperties;
  return (
    <div className="w-[268px]">
      <Prints label="Prints" prints={FEW_SET} arrangement={arrangement} controls={false} printWidth={88} columns={[2, 2]} style={oneRow} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };

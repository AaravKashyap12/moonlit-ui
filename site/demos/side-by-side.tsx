"use client";

import { useEffect, useRef } from "react";
import { SideBySide, type SidePiece } from "@/registry/moonlit/side-by-side";
import type { Demo } from "./types";
import { part } from "@/site/parts/side-by-side";

/** A small room is rented for a year, and then for another. */
const signed: SidePiece[] = [
  { id: "room", heading: "The room", text: "The room over the boathouse, with the use of the stairs, the yard and the tap." },
  { id: "rent", heading: "Rent", text: "The rent is 640 a month, paid on the first. If it is late we will ask, and ask again, before we charge anything." },
  { id: "deposit", heading: "Deposit", text: "One month, given back within ten days of leaving." },
  { id: "bike", heading: "Bicycle", text: "You may keep one bicycle in the lower store, by the door, at your own risk." },
  { id: "repairs", heading: "Repairs", text: "We mend the roof, the pipes and the windows. You mend what you break. Tell us in the week you notice it." },
  { id: "noise", heading: "Noise", text: "Quiet after ten and before seven. The bell is not a toy." },
  { id: "work", heading: "Work", text: "You may work in the room, if the work is quiet and does not smell. Ink is allowed. Fish is not." },
  { id: "guests", heading: "Guests", text: "Anybody may stay for up to three weeks. After that, tell us who they are." },
  { id: "visits", heading: "Visits", text: "We will come in only when you have said yes, except for fire and water." },
  { id: "leaving", heading: "Leaving", text: "Either of us can end this with two months’ notice, in writing." },
  { id: "keys", heading: "Keys", text: "Two keys. If one is lost, tell us the same day." },
];
const sent: SidePiece[] = [
  { id: "room", heading: "The room", text: "The room over the boathouse, with the use of the stairs, the yard and the tap." },
  { id: "rent", heading: "Rent", text: "The rent is 695 a month, paid on the first. If it is more than five days late we charge 25. This is so for each month it is late, and it is added to the next one." },
  { id: "deposit", heading: "Deposit", text: "One month, given back within thirty days of leaving, less anything we have had to clean, mend or replace." },
  { id: "repairs", heading: "Repairs", text: "We mend the roof, the pipes and the windows. You mend what you break. Tell us in the week you notice it." },
  { id: "energy", heading: "Heat and light", text: "Heat and light are no longer in the rent. The meter is read on the last day of each month, and the cost is added to the rent for the next. You can read the meter yourself at any time. It is under the stairs, behind the oars." },
  { id: "noise", heading: "Noise", text: "Quiet after ten and before seven. The bell is not a toy." },
  { id: "work", heading: "Work", text: "You may work in the room, if the work is quiet and does not smell. Ink is allowed. Fish is not." },
  { id: "guests", heading: "Guests", text: "Anybody may stay for up to one week. After that, ask us first." },
  { id: "visits", heading: "Visits", text: "We will come in only when you have said yes, except for fire and water." },
  { id: "leaving", heading: "Leaving", text: "Either of us can end this with two months’ notice, in writing." },
  { id: "keys", heading: "Keys", text: "Two keys. If one is lost, tell us the same day." },
];
const english: SidePiece[] = [
  { id: "1", heading: "The house by the slip", text: "Read this once with your coat on, and once with the kettle on." },
  { id: "2", heading: "Getting in", text: "The key is under the third flowerpot. Turn it to the left and lift the door as you push. If it has rained for a week it sticks, and a shoulder does no harm." },
  { id: "3", heading: "Water", text: "The water is turned on under the sink. Turn the red tap a quarter, no more, and wait until the pipes have finished talking." },
  { id: "4", heading: "Fire", text: "Logs are in the lean-to. Open the flue before you light anything." },
  { id: "5", heading: "The boat", text: "You may take the small one if two of you can swim. Tell somebody when you mean to be back, and be back." },
  { id: "6", heading: "When you leave", text: "Turn the water off, leave a window open by the width of a finger, and write in the book what you saw." },
];
const german: SidePiece[] = [
  { id: "1", heading: "Das Haus am Anleger", text: "Einmal im Mantel lesen und einmal, während das Teewasser kocht." },
  { id: "2", heading: "Hineinkommen", text: "Der Schlüssel liegt unter dem dritten Blumentopf. Nach links drehen und die Tür beim Drücken etwas anheben. Wenn es eine Woche lang geregnet hat, klemmt sie, und dann schadet es nicht, mit der Schulter nachzuhelfen." },
  { id: "3", heading: "Wasser", text: "Das Wasser wird unter der Spüle aufgedreht. Den roten Hahn eine Vierteldrehung öffnen, nicht mehr, und dann warten, bis die Leitungen sich ausgesprochen haben." },
  { id: "4", heading: "Feuer", text: "Das Holz liegt im Anbau. Vor dem Anzünden immer erst die Ofenklappe öffnen." },
  { id: "5", heading: "Das Boot", text: "Das kleine Boot dürft ihr nehmen, wenn zwei von euch schwimmen können. Sagt jemandem, wann ihr zurück sein wollt, und seid dann auch zurück." },
  { id: "6", heading: "Bei der Abreise", text: "Das Wasser abdrehen, ein Fenster einen Fingerbreit offen lassen und ins Buch schreiben, was ihr gesehen habt." },
];

function Proof({ state }: { state: string }) {
  const two = state === "languages";
  return (
    <div className="mx-auto w-full max-w-[860px] overflow-clip rounded-[18px] shadow-(--moon-elevation-float)">
      <SideBySide key={state} className="h-[560px]" words={!two} noun={["change", "changes"]} left={two ? { label: "English", pieces: english } : { label: "What you signed", pieces: signed }} right={two ? { label: "Deutsch", pieces: german } : { label: "What they sent", pieces: sent }} />
    </div>
  );
}

/** Tile: one side is scrolled, and the other keeps level. */
function Tile({ run }: { run: number }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!run) return;
    const el = box.current?.querySelectorAll<HTMLElement>("[role=region]")[1];
    if (!el) return;
    el.dispatchEvent(new WheelEvent("wheel"));
    let frame = 0;
    const t0 = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / 4200);
      el.scrollTop = 520 * Math.sin(Math.PI * k) ** 1.4;
      if (k < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [run]);
  return (
    <div ref={box} inert className="-mx-[172px] -my-[104px] w-[620px] scale-[0.45] overflow-clip rounded-[34px] shadow-(--moon-elevation-float)">
      <SideBySide className="h-[450px] [&_.moon-pair-head]:hidden" left={{ label: "What you signed", pieces: signed }} right={{ label: "What they sent", pieces: sent }} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };

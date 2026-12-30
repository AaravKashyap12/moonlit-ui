"use client";

import { useEffect, useRef, useState } from "react";
import { MentionField, type Mentionable } from "@/registry/moonlit/mention-field";
import type { Demo } from "@/site/demos/types";
import { part } from "@/site/parts/mention";

const people: Mentionable[] = [
  { id: "ines", name: "Ines Moreau", detail: "Design", zone: "Europe/Paris" },
  { id: "jun", name: "Jun Okada", detail: "Printing", zone: "Asia/Tokyo" },
  { id: "kofi", name: "Kofi Mensah", detail: "Owner", zone: "Africa/Accra" },
  { id: "lena", name: "Lena Voss", detail: "Paper", zone: "Europe/Berlin", away: "Monday" },
  { id: "priya", name: "Priya Nair", detail: "Design", zone: "Asia/Kolkata" },
  { id: "sara", name: "Sara Lindqvist", detail: "Binding", zone: "Europe/Stockholm" },
  { id: "theo", name: "Theo Lambert", detail: "Words", zone: "America/New_York" },
  { id: "wren", name: "Wren Achebe", detail: "Freelance", zone: "Europe/London", blocked: "can’t open this page" },
  { id: "studio", name: "studio", detail: "Everyone", members: ["ines", "jun", "kofi", "lena", "priya", "sara", "theo"] },
];
// a Wednesday afternoon in London
const now = new Date("2027-01-13T15:20:00Z");
const said: Record<string, string> = {
  reach: "The cover is ready. @Ines Moreau could you look at the hare, and @Jun Okada at the blue? @Wren Achebe drew it.",
  group: "@studio we print on Friday. @Theo Lambert has the last words.",
  empty: "",
};

function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto w-full max-w-[440px]">
      <MentionField key={state} people={people} defaultValue={said[state] ?? ""} now={now} onSend={() => {}} onLetIn={() => new Promise((r) => setTimeout(r, 450))} />
    </div>
  );
}

const whole = "@Ines Moreau the hare, @Jun Okada the blue?";
/** Tile: a second person is named, and it says when they will see it. */
function Tile({ run }: { run: number }) {
  const [v, setV] = useState(whole);
  const last = useRef(0);
  useEffect(() => {
    if (run === last.current) return;
    last.current = run;
    let i = 0;
    setV("");
    let t = window.setTimeout(function more() {
      i += 1;
      setV(whole.slice(0, i));
      if (i < whole.length) t = window.setTimeout(more, 44);
    }, 350);
    return () => {
      clearTimeout(t);
      setV(whole);
    };
  }, [run]);
  return (
    <div className="w-[380px]" style={{ zoom: 0.71 }}>
      <MentionField people={people} value={v} now={now} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };

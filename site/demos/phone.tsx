"use client";

import { useEffect, useRef, useState } from "react";
import { PhoneField } from "@/registry/moonlit/phone-field";
import type { Demo } from "@/site/demos/types";
import { part } from "@/site/parts/phone";

// a Thursday morning in London
const now = new Date("2027-01-14T10:20:00Z");
const shown: Record<string, { value: string; country: string }> = {
  typing: { value: "+91982012", country: "IN" },
  night: { value: "+12125550123", country: "US" },
  wide: { value: "+5511", country: "BR" },
  empty: { value: "", country: "GB" },
};

function Proof({ state }: { state: string }) {
  const s = shown[state] ?? shown.typing;
  return (
    <div className="mx-auto w-full max-w-[380px]">
      <PhoneField key={state} defaultValue={state === "night" ? "+819012345678" : state === "wide" ? shown.night.value : s.value} defaultCountry={s.country} now={now} />
    </div>
  );
}

const whole = "+819012345678";
/** Tile: a number is typed, and the sky goes round to Tokyo. */
function Tile({ run }: { run: number }) {
  const [v, setV] = useState(whole);
  const last = useRef(0);
  useEffect(() => {
    if (run === last.current) return;
    last.current = run;
    setV("+447400");
    let i = 3;
    let t = window.setTimeout(function more() {
      setV(whole.slice(0, i++));
      if (i <= whole.length) t = window.setTimeout(more, 85);
    }, 620);
    return () => clearTimeout(t);
  }, [run]);
  return (
    <div className="w-[350px]" style={{ zoom: 0.76 }}>
      <PhoneField value={v} now={now} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };

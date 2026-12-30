"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AddressField, readAddress } from "@/registry/moonlit/address-field";
import type { Demo } from "@/site/demos/types";
import { part } from "@/site/parts/address";

const said: Record<string, string> = {
  gap: "14 hill street bristol bs1 4dj",
  abroad: "Ines Moreau, 12 rue Oberkampf, 75011 Paris",
  empty: "",
};

function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto w-full max-w-[440px]">
      <AddressField key={state} defaultText={said[state] ?? ""} />
    </div>
  );
}

const whole = "Ines Moreau, 12 rue Oberkampf, 75011 Paris";
/** Tile: it is written, and turns out to be going abroad. */
function Tile({ run }: { run: number }) {
  const [n, setN] = useState(whole.length);
  const last = useRef(0);
  useEffect(() => {
    if (run === last.current) return;
    last.current = run;
    let i = 0;
    setN(0);
    let t = window.setTimeout(function more() {
      i += 1;
      setN(i);
      if (i < whole.length) t = window.setTimeout(more, 46);
    }, 300);
    return () => {
      clearTimeout(t);
      setN(whole.length);
    };
  }, [run]);
  const value = useMemo(() => readAddress(whole.slice(0, n), "GB"), [n]);
  return (
    <div className="h-[262px] w-[410px] overflow-clip" style={{ zoom: 0.69 }}>
      <AddressField value={value} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };

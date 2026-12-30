"use client";

import { useEffect, useState } from "react";
import { Night } from "@/registry/moonlit/night";
import { SignIn } from "@/registry/moonlit/sign-in";
import { Tip } from "./tip";
import type { Demo } from "./types";
import { part } from "@/site/parts/sign-in";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

function Proof({ state }: { state: string }) {
  const [round, setRound] = useState(0);
  return (
    <div className="mx-auto max-w-[1040px]">
      <SignIn
        key={`${state}-${round}`}
        lastWay={state === "password" ? undefined : "passkey"}
        onEmail={async () => (await wait(500), state === "password" ? "password" : "code")}
        onCode={async (_, code) => {
          await wait(600);
          if (code !== "246810") throw new Error("That code didn’t match. Try 246810.");
        }}
        onPassword={async (_, password) => {
          await wait(600);
          if (password.length < 4) throw new Error("That password didn’t match. Any four letters will do here.");
        }}
        onWay={() => wait(900)}
        onDone={() => setTimeout(() => setRound((r) => r + 1), 2600)}
      />
      <p className="mt-4 text-center text-[13px]/[18px] text-muted-foreground">
        <Tip touch="Any address will do. The code is 246810.">{state === "password" ? "Any address and any four letters will do." : "Any address will do. The code is 246810."}</Tip>
      </p>
    </div>
  );
}

/** Tile: each digit brings the morning nearer. */
const CODE = "246810";
function Tile({ run }: { run: number }) {
  const [n, setN] = useState(2);
  useEffect(() => {
    if (!run) return;
    setN(0);
    const ts = [...Array(6).keys()].map((i) => setTimeout(() => setN(i + 1), 420 + i * 260));
    ts.push(setTimeout(() => setN(2), 4200));
    return () => ts.forEach(clearTimeout);
  }, [run]);
  return (
    <div className="moon-tray w-[256px]">
      <Night time={n === 6 ? 1 : 0.1 + n * 0.12} duration={n === 6 ? 1500 : 700} className="h-[118px] rounded-[13px]" />
      <div className="flex justify-between px-2 pt-2.5 pb-1.5">
        {[...CODE].map((d, i) => (
          <span key={i} className="grid h-8 w-[31px] place-items-center rounded-[7px] bg-card text-[15px] font-[560] tabular-nums shadow-[0_0_0_1px_var(--border)]">
            {i < n && <span className={run ? "moon-arrive" : undefined}>{d}</span>}
          </span>
        ))}
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };

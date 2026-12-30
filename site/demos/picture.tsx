"use client";

import { RotateCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/registry/moonlit/button";
import { Picture } from "@/registry/moonlit/picture";
import type { Demo } from "./types";
import { part } from "@/site/parts/picture";

/* Both made for these examples: a path-traced still life, and a quay drawn on a canvas. */
const lemons = {
  src: new URL("../art/lemons.avif", import.meta.url).href,
  alt: "Four lemons in a blue and white bowl, another beside it and half of one, on a striped cloth",
  width: 1800,
  height: 1200,
  tiny: "GBAsOmFeYFo3ToZcaotOZJZldJhUc61whayqlzPPtyXczUKIi4OkoXa9uXqGlrSqtMREM1NFVURVVDNVQzM1VVVbVVV1VVVVVURXd3fNi3dVV3VUVVV3fu+qmL7nZnd3VETu7tqqmIzu7uZGV3d+/dqZmZgbdnzMdCL++qmZqpgbd8mYF+7v/amJqYi7IYmIFUTu//zMzMuxO4iBAiP//+7u57EbzMgRI1XmZn7lMAALzMy7dUJ+///3IAALzMsyIiT//udmZX67y7ECJO52Znfv///mRERn7/5m7///52ZEZu7//ufv///mZGfu///3d0I=",
};
const quay = {
  src: new URL("../art/quay.avif", import.meta.url).href,
  alt: "A row of tall coloured houses with lit windows, upside down in the water of a harbour at dusk",
  width: 1800,
  height: 1200,
  tiny: "GBAULlwfPG9DT2tVVmclS4VAX4tpWWhubnRudoeAeHqae3SOjoKnlYCYmpfBnXvHspsAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAARERERERERERERERFEREREREREREREREQzVVVVJlVVVVVVVVWqqo287ouYZ6mqiFeq7v+77tyaqovP/dzq7v+JztzMqozv/bvuzv+97ty+yt/v/93s7v/d7tzP+t/+//0yM5cyMzkzMzdzMzKXd4iHl3d4lnd5mIepmt2Iqombl4u824h2l5k3mnd3MzeZiHczMyUjNiIiIiIzVSIRERERERERERERERE=",
};
const mere = { src: "/art/print-mere.avif", alt: "The moon over a lake, and a boat", width: 620, height: 620, tiny: "GBg1Lyw8NzNCPTlKRkFTT0pdWlRlYlxtaWR3c22CfniQjIacl5Kmopyzr6i/vLTRzsYzIiIiEhI0REMyEQAyIiIxIhI0RURDIREzIyIRIjVWZ2VEMiEzMzIjM1V4iIhkQyJEM0M0NFZ577dUQzJEREREQ0Vp/+dUQyJFRERERVV23/ZkQzJlRERERVaIm6mHVENmVVVVVWeJq7mHVEN3ZmZlZniJioh2VDR3ZmVVVWeIiIhlVVR4ZmZFVFVniIhmVUR2VGZlVVVmZmZVVEQRICNDNEREREMyMREhISEhEyMjNyIhIREAABAQIRIie1IQAAAzMzIzMzM0nIQyIxIkravKkyIkzpMhIiEQABMgARIlzqQQEQEyEAAAESI4ztUhAADNy7qYh3ir7/uEVleZq7zt7u7t3e64mGuYdWiby9zNzc3cuXp4YyRnmqu8y8u7qXg=" };
const gate = { src: "/art/print-gate.avif", alt: "A field gate in the snow", width: 620, height: 620, tiny: "GBhOSkViXlh4dXCFgXyQjYedmpSkoZutqqO3ta3AvbbHxb3Py8TW08ve29Tm4tvu6+OZiId2ZVVURVRERESZiYh3dmZVZVVWVlWJmZmId3dmZmZmZVaZmZiIiHd4dmZmVlWYiIiIiId3Z3d3ZmWaqZiZd3hnd3d3d2eqqpmoiIl4d4eHd4e7uqqpmZiHeIeIeIe7u7qamaiJiIiYiYjMu8u7qpmoiYiZmZnNxpy7uqq8urqqqZnM0mzrdlUxABaXdlaakQealFlmQRMjQjNDMAMyNCNDMAMSMSGIggIziYzN0yhFk4Xu8xc6zGm5g0x51Nn/8xWXZ0d4oxx55ez/4322VVfe4x2s7e3P177u6at2k43v3e6aeszu2N/rq/7s3Krcvv/sys//yt3ciXfK3tze6r7u257u3KrMyt3v6Z3v/7r+3M3d7///6c///tm+7cw=" };

/** Gives out addresses late, the way a slow connection would. */
function useSlow(count: number, first: number, apart: number) {
  const [round, setRound] = useState(0);
  const [here, setHere] = useState(0);
  useEffect(() => {
    setHere(0);
    const all = Array.from({ length: count }, (_, i) => setTimeout(() => setHere((n) => Math.max(n, i + 1)), first + i * apart));
    return () => all.forEach(clearTimeout);
  }, [round, count, first, apart]);
  return { round, here, again: useCallback(() => setRound((r) => r + 1), []) };
}

function One() {
  const { round, here, again } = useSlow(1, 1500, 0);
  return (
    <div className="mx-auto w-full max-w-[620px] rounded-[20px] bg-muted p-[5px] shadow-[inset_0_0_0_1px_var(--border)]">
      <Picture key={round} {...lemons} src={here ? lemons.src : undefined} loading="eager" className="rounded-[15px] bg-card" />
      <div className="flex items-center justify-between gap-4 py-2.5 ps-3 pe-2">
        <p className="min-w-0 text-[13px]/[18px] text-muted-foreground"><span className="font-[520] text-foreground">Lemons, on a slow connection.</span> The first dots weigh 330 letters.</p>
        <Button variant="secondary" size="sm" onClick={again}><RotateCw />Again</Button>
      </div>
    </div>
  );
}

const wall = [quay, mere, gate, lemons];
function Wall() {
  const { round, here, again } = useSlow(wall.length, 700, 420);
  return (
    <div className="mx-auto w-full max-w-[720px]">
      <div className="grid grid-cols-3 gap-2 max-sm:grid-cols-2">
        {wall.map((p, i) => (
          <Picture key={`${round}${i}`} {...p} src={here > i ? p.src : undefined} loading="eager" className={i % 3 === 0 ? "col-span-2 rounded-[12px]" : "rounded-[12px]"} style={{ aspectRatio: i % 3 === 0 ? "2.022" : "1" }} />
        ))}
      </div>
      <div className="mt-3 flex justify-end"><Button variant="secondary" size="sm" onClick={again}><RotateCw />Again</Button></div>
    </div>
  );
}

function Broken() {
  return (
    <div className="mx-auto w-full max-w-[460px]">
      <Picture {...quay} src="data:image/png;base64,broken" className="rounded-[15px] shadow-[0_0_0_1px_var(--border)]" />
    </div>
  );
}

function Proof({ state }: { state: string }) {
  if (state === "wall") return <Wall />;
  if (state === "failed") return <Broken />;
  return <One />;
}

/** Tile: the lemons arrive again. */
function Tile({ run }: { run: number }) {
  const [ready, setReady] = useState(true);
  useEffect(() => {
    if (!run) return;
    setReady(false);
    const t = setTimeout(() => setReady(true), 420);
    return () => clearTimeout(t);
  }, [run]);
  return (
    <div inert className="w-[226px]">
      <Picture key={run} {...lemons} src={ready ? lemons.src : undefined} loading="eager" className="rounded-[12px] shadow-[0_0_0_1px_var(--border)]" />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };

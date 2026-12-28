"use client";

import { useId, useMemo, useState } from "react";
import { Button } from "@/registry/moonlit/button";
import { SignaturePad, strokeOutline, type SignaturePoint, type SignatureValue } from "@/registry/moonlit/signature-pad";
import type { Demo } from "./types";
import { part } from "@/site/parts/signature";
import "./demos.css";

function Approve({ typed }: { typed: boolean }) {
  const [signature, setSignature] = useState<SignatureValue | null>(null);
  const [approved, setApproved] = useState<SignatureValue | null>(null);
  return (
    <div className="mx-auto w-full max-w-[440px] rounded-[14px] bg-card p-6 shadow-(--moon-elevation-sheet)">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="text-base font-medium tracking-[-0.01em] text-foreground">Approve for payment</p>
        <p className="text-[13px]/[18px] text-muted-foreground tabular-nums">Due 14 Dec</p>
      </div>
      <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-border pb-4">
        <p className="min-w-0 flex-[1_1_8rem] text-sm text-foreground">
          <span className="inline-block max-w-full font-medium">INV-2041</span> <span className="ml-1 text-muted-foreground">Northfield Studio</span>
        </p>
        <p className="shrink-0 text-sm font-medium whitespace-nowrap text-foreground tabular-nums">£4,800.00</p>
      </div>
      <div className="mt-5">
        <SignaturePad
          key={typed ? "typed" : "drawn"}
          consequence={
            <>
              Signing approves <span className="inline-block max-w-full">INV-2041</span> for <span className="inline-block max-w-full">£4,800.00</span>
            </>
          }
          defaultMode={typed ? "type" : "draw"}
          onChange={(v) => {
            setSignature(v);
            setApproved(null);
          }}
        />
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-t border-border pt-4">
        <p aria-live="polite" className="flex min-w-0 items-center gap-3 text-[13px]/[18px] text-muted-foreground">
          {approved ? (
            <>
              {/* the exported data URL, filed */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={approved.dataUrl} alt="" className="h-7 w-auto max-w-[96px] object-contain dark:invert" />
              <span>Approved and filed</span>
            </>
          ) : (
            <span>{signature ? "Ready to approve" : typed ? "Type your name to approve" : "Sign to approve"}</span>
          )}
        </p>
        <Button
          size="sm"
          disabled={!signature}
          onClick={() => setApproved(signature)}
        >
          Approve invoice
        </Button>
      </div>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return <Approve typed={state === "typed"} />;
}

/** A made-up signature for the tile: one looping hand, then an underline flourish. */
function useTileSignature() {
  return useMemo(() => {
    const line: [number, number][] = [];
    // the initial: up, over and down
    for (let t = 0; t <= 1; t += 0.04) {
      const a = Math.PI * (0.15 + 1.6 * t);
      line.push([30 + 10 * Math.cos(a) + 18 * t, 46 - 26 * Math.sin(a) * (1 - 0.25 * t) + 14 * t]);
    }
    // the running hand: looped, slowly shrinking
    const x0 = line[line.length - 1][0];
    for (let t = 0; t <= Math.PI * 9; t += 0.22) {
      const r = 9.5 - t * 0.17;
      line.push([x0 + 4.1 * t - r * 0.55 * Math.sin(t), 58 - r * (1 - Math.cos(t)) * 0.95]);
    }
    // the flourish: down, back under, and away to the right
    const [lx, ly] = line[line.length - 1];
    for (let t = 0.05; t <= 1; t += 0.04) {
      const u = 1 - t;
      line.push([
        u * u * u * lx + 3 * u * u * t * (lx + 16) + 3 * u * t * t * 34 + t * t * t * 196,
        u * u * u * ly + 3 * u * u * t * (ly + 30) + 3 * u * t * t * 92 + t * t * t * 74,
      ]);
    }
    // a nib: thinner where the hand moves fast
    const pts: SignaturePoint[] = line.map(([x, y], i) => {
      const [px, py] = line[Math.max(0, i - 1)];
      const step = Math.hypot(x - px, y - py);
      return { x, y, w: 2.1 * (1.12 - 0.26 * Math.min(1, step / 9)) };
    });
    return { outline: strokeOutline(pts), center: "M" + line.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") };
  }, []);
}

/** Tile: the signature is written along the line. */
function Tile({ run }: { run: number }) {
  const sig = useTileSignature();
  const mask = `${useId().replace(/:/g, "")}-sig`;
  return (
    <div className="relative h-[110px] w-[220px] text-foreground">
      <svg viewBox="0 0 220 110" className="absolute inset-0 size-full overflow-visible" aria-hidden>
        <mask id={mask} maskUnits="userSpaceOnUse" x="-10" y="-10" width="240" height="130">
          <path key={run} d={sig.center} pathLength={1} className="demo-signature-tile-pen" data-run={run > 0 || undefined} />
        </mask>
        <path d={sig.outline} fill="currentColor" mask={`url(#${mask})`} />
      </svg>
      <span aria-hidden className="absolute bottom-[22px] left-0 text-[16px] leading-4 text-muted-foreground">
        ×
      </span>
      <span aria-hidden className="absolute inset-x-0 bottom-[18px] h-px bg-foreground/40" />
      <span className="absolute bottom-0 left-0 text-[11px] leading-[14px] text-muted-foreground">Signing approves INV-2041</span>
    </div>
  );
}

function Default() {
  return (
    <div className="mx-auto w-full max-w-[400px]">
      <p className="mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">Signature</p>
      <div className="h-36 rounded-md border-2 border-dashed border-gray-300 bg-white dark:border-gray-700 dark:bg-gray-900" />
      <div className="mt-2 flex justify-end">
        <button type="button" className="rounded-md bg-gray-100 px-3 py-1.5 text-sm text-gray-700 dark:bg-gray-800 dark:text-gray-300">
          Clear
        </button>
      </div>
    </div>
  );
}

export const demo: Demo = {
  part,
  Proof,
  Tile,
  Default,
};

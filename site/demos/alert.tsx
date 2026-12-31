"use client";

import { useEffect, useRef, useState } from "react";
import { CircleAlert, Info, TriangleAlert, X } from "lucide-react";
import { Alert } from "@/registry/moonlit/alert";
import { Button } from "@/registry/moonlit/button";
import type { Demo } from "./types";
import { part } from "@/site/parts/alert";

function JobHeader() {
  return (
    <div className="mb-6">
      <h3 className="text-[24px]/[28px] tracking-[-0.02em] text-foreground">Spring list, 12 pages</h3>
      <p className="mt-1 text-sm text-muted-foreground">For Halden &amp; Co.</p>
    </div>
  );
}

/** Each thing it asks for can be done, and then it says so in its place. */
function Kinds() {
  const [card, setCard] = useState(false);
  const [plate, setPlate] = useState(false);
  return (
    <div className="mx-auto w-full max-w-[600px] rounded-[16px] bg-card px-6 py-6 shadow-(--moon-elevation-sheet) sm:px-8">
      <JobHeader />
      <div className="grid gap-6">
        <Alert
          variant={card ? "success" : "error"}
          urgent={!card}
          title={card ? "The new card works" : "The card for this job was declined"}
          action={
            <Button size="sm" variant="secondary" onClick={() => setCard(!card)}>
              {card ? "Undo" : "Update card"}
            </Button>
          }
        >
          {card ? "It ends in 4417. Printing has started again." : "Printing is paused until payment goes through."}
        </Alert>
        <Alert
          variant={plate ? "success" : "warning"}
          title={plate ? "Plate 3 is now 340 ppi" : "Plate 3 is below 300 ppi"}
          action={
            <Button size="sm" variant="secondary" onClick={() => setPlate(!plate)}>
              {plate ? "Undo" : "Replace image"}
            </Button>
          }
        >
          {plate ? "The photograph will print sharp." : "At 220 ppi the photograph will print soft. Replace it, or approve the proof as it is."}
        </Alert>
        <Alert variant="success" title="Paper reserved">
          Munken Pure 120 gsm, 400 sheets, held at the press until 19 December.
        </Alert>
        <Alert variant="info" title="Proofs are kept for 14 days">
          After that, ask the studio to pull a new set.
        </Alert>
      </div>
    </div>
  );
}

function Dismissible() {
  const [shown, setShown] = useState(true);
  const [round, setRound] = useState(0);
  const [dates, setDates] = useState(false);
  const [approved, setApproved] = useState(false);
  return (
    <div className="mx-auto w-full max-w-[560px] rounded-[16px] bg-card px-6 py-6 shadow-(--moon-elevation-sheet) sm:px-8">
      <JobHeader />
      {shown && (
        <Alert
          key={round}
          className="mb-6"
          variant="info"
          title="The studio is closed from 24 December to 2 January"
          action={
            <Button size="sm" variant="secondary" aria-expanded={dates} onClick={() => setDates(!dates)}>
              {dates ? "Hide dates" : "See dates"}
            </Button>
          }
          onDismiss={() => setShown(false)}
        >
          Jobs approved before 19 December still ship this year.
          {dates && " The last day is Wednesday 23 December. We open again on Monday 4 January, at nine."}
        </Alert>
      )}
      <p className="text-sm text-muted-foreground">
        Six new titles, each set by hand in the studio and printed in runs of three hundred. {approved ? "Approved, and on its way to press." : "Approve the proof to send the job to press."}
      </p>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Button size="sm" variant={approved ? "secondary" : "primary"} onClick={() => setApproved(!approved)}>
          {approved ? "Take back approval" : "Approve proof"}
        </Button>
        {!shown && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setRound((r) => r + 1);
              setShown(true);
            }}
          >
            Show the notice again
          </Button>
        )}
      </div>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return state === "dismiss" ? <Dismissible /> : <Kinds />;
}

/** Tile: the notice is dismissed and the line below closes up; it is back a moment later. */
function Tile({ run }: { run: number }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!run || !el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const h = el.offsetHeight;
    const quiet = "cubic-bezier(0.2, 0.8, 0.12, 1)";
    const glide = getComputedStyle(el).getPropertyValue("--moon-ease-glide").trim() || quiet;
    const out = reduced
      ? el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: "forwards" })
      : el.animate(
          [
            { height: `${h}px`, marginBottom: "12px" },
            { height: "0px", marginBottom: "0px" },
          ],
          { duration: 560, easing: glide, fill: "forwards" },
        );
    const fade = reduced ? null : el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: quiet, fill: "forwards" });
    let back: Animation | null = null;
    let ink: Animation | null = null;
    const t = window.setTimeout(() => {
      out.cancel();
      fade?.cancel();
      // back again: the space opens, and the notice comes up in it once there is room
      back = reduced
        ? el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120 })
        : el.animate(
            [
              { height: "0px", marginBottom: "0px" },
              { height: `${h}px`, marginBottom: "12px" },
            ],
            { duration: 700, easing: glide },
          );
      if (!reduced) ink = el.animate([{ opacity: 0 }, { opacity: 1 }], { delay: 120, duration: 400, easing: quiet, fill: "backwards" });
    }, 1200);
    return () => {
      window.clearTimeout(t);
      out.cancel();
      fade?.cancel();
      back?.cancel();
      ink?.cancel();
    };
  }, [run]);
  return (
    <div className="w-[220px]">
      <div ref={box} className="moon-alert mb-3 overflow-hidden" data-variant="warning">
        <div className="moon-alert-grid gap-x-2.5">
          <span className="moon-alert-mark">
            <TriangleAlert strokeWidth={1.75} />
          </span>
          <div className="moon-alert-body ps-3">
            <p className="moon-alert-title text-[13px]/[18px]">Plate 3 is below 300 ppi</p>
          </div>
          <span className="flex size-6 items-center justify-center pt-0.5 text-muted-foreground">
            <X className="size-3.5" strokeWidth={1.75} />
          </span>
        </div>
      </div>
      <div className="space-y-1.5 ps-[26px]">
        <span className="block h-[3px] w-[90%] rounded-full bg-foreground/10" />
        <span className="block h-[3px] w-[75%] rounded-full bg-foreground/10" />
        <span className="block h-[3px] w-[82%] rounded-full bg-foreground/10" />
      </div>
    </div>
  );
}

function Default({ state }: { state: string }) {
  const rows =
    state === "dismiss"
      ? [{ Icon: Info, c: "border-blue-200 bg-blue-50 text-blue-800", t: "The studio is closed from 24 December to 2 January" }]
      : [
          { Icon: CircleAlert, c: "border-red-200 bg-red-50 text-red-800", t: "The card for this job was declined" },
          { Icon: TriangleAlert, c: "border-yellow-200 bg-yellow-50 text-yellow-800", t: "Plate 3 is below 300 ppi" },
          { Icon: Info, c: "border-blue-200 bg-blue-50 text-blue-800", t: "Proofs are kept for 14 days" },
        ];
  return (
    <div className="mx-auto grid w-full max-w-[520px] gap-3">
      {rows.map(({ Icon, c, t }) => (
        <div key={t} className={`flex items-start gap-3 rounded-md border p-4 text-sm ${c}`}>
          <Icon className="mt-0.5 size-4 shrink-0" />
          <span className="flex-1">{t}</span>
          {state === "dismiss" && <X className="size-4 shrink-0" />}
        </div>
      ))}
    </div>
  );
}

export const demo: Demo = {
  part,
  Proof,
  Tile,
  Default,
};

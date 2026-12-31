"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Steps } from "@/registry/moonlit/steps";
import { Button } from "@/registry/moonlit/button";
import { useKeepFocus } from "@/registry/moonlit/keep-focus";
import type { Demo } from "./types";
import { part } from "@/site/parts/steps";

const job = [
  { id: "art", label: "Upload artwork", body: "Two PDFs received: cover and inner pages, with 3 mm bleed." },
  { id: "stock", label: "Choose paper stock and finish", body: "Munken Pure 120 gsm for the text, 300 gsm uncoated for the cover." },
  { id: "proof", label: "Approve the proof", body: "A wet proof is on its way. Check colour and trim, then approve." },
  { id: "press", label: "Go to press", body: "Booked on the Heidelberg for Thursday morning." },
];

function Panel({ k, children }: { k: string; children: React.ReactNode }) {
  const reduced = useReducedMotion() ?? false;
  return (
    <div className="relative grid">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div
          key={k}
          className="[grid-area:1/1]"
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 4, filter: "blur(2px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)", transition: reduced ? { duration: 0.1 } : { type: "spring", visualDuration: 0.4, bounce: 0 } }}
          exit={reduced ? { opacity: 0, transition: { duration: 0.1 } } : { opacity: 0, scale: 0.985, filter: "blur(2px)", transition: { duration: 0.22, ease: [0.2, 0.8, 0.12, 1] } }}
        >
          {children}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function Job() {
  const [at, setAt] = useState(1);
  const done = at >= job.length;
  const keep = useKeepFocus<HTMLDivElement>(); // at the first step there is no going back: the keyboard goes on to what is there
  return (
    <div ref={keep} className="mx-auto w-full max-w-[600px] rounded-[16px] bg-card p-6 shadow-(--moon-elevation-sheet) sm:p-8">
      <Steps steps={job} current={at} onStepSelect={setAt} label="Print job" completeLabel="Job is on press" />
      <div className="mt-8 border-t pt-5">
        <Panel k={done ? "done" : job[at].id}>
          <p className="text-[13px]/[18px] text-muted-foreground tabular-nums">{done ? "On press" : `Step ${at + 1} of ${job.length}`}</p>
          <p className="mt-1.5 text-[17px] leading-6 font-semibold tracking-[-0.012em]">{done ? "Your job is on press" : job[at].label}</p>
          <p className="mt-1 min-h-10 text-sm text-muted-foreground text-pretty">
            {done ? "We will send tracking when the copies leave the bindery." : job[at].body}
          </p>
        </Panel>
        <div className="mt-5 flex items-center justify-between gap-3">
          <Button variant="secondary" size="sm" onClick={() => setAt((a) => Math.max(0, a - 1))} disabled={at === 0}>
            Back
          </Button>
          {done ? (
            <Button size="sm" onClick={() => setAt(0)}>
              Start a new job
            </Button>
          ) : (
            <Button size="sm" onClick={() => setAt((a) => a + 1)}>
              {at === job.length - 1 ? "Send to press" : "Next"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

const setup = [
  { id: "ws", label: "Create the studio", description: "Name, address and the currency you invoice in." },
  { id: "team", label: "Invite the people who sign off proofs", description: "They get approve and comment rights, not billing." },
  { id: "press", label: "Connect a press or print partner", description: "Jobs go straight to their queue with your specs." },
  { id: "first", label: "Send a first job", description: "A test sheet is free." },
];

function Vertical() {
  const [at, setAt] = useState(2);
  const keep = useKeepFocus<HTMLDivElement>(); // at the first step there is no going back: the keyboard goes on to what is there
  return (
    <div ref={keep} className="mx-auto flex w-full max-w-[420px] flex-col gap-6 rounded-[16px] bg-card p-6 shadow-(--moon-elevation-sheet)">
      <div>
        <p className="text-[17px] leading-6 font-semibold tracking-[-0.012em]">Get the studio ready</p>
      </div>
      <Steps steps={setup} current={at} orientation="vertical" onStepSelect={setAt} label="Studio setup" completeLabel="Setup complete" />
      <div className="flex justify-between gap-3 border-t pt-4">
        <Button variant="secondary" size="sm" onClick={() => setAt((a) => Math.max(0, a - 1))} disabled={at === 0}>
          Back
        </Button>
        <Button size="sm" onClick={() => setAt((a) => (a >= setup.length ? 0 : a + 1))}>
          {at >= setup.length ? "Start over" : at === setup.length - 1 ? "Finish" : "Next"}
        </Button>
      </div>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return state === "vertical" ? <Vertical /> : <Job />;
}

const tileSteps = [
  { id: "a", label: "Artwork" },
  { id: "b", label: "Paper" },
  { id: "c", label: "Proof" },
  { id: "d", label: "Press" },
];

/** Tile: the ink line runs on to the next step, which is inked and ticked. */
function Tile({ run }: { run: number }) {
  const [at, setAt] = useState(2);
  useEffect(() => {
    if (run) setAt((a) => (a >= tileSteps.length ? 1 : a + 1));
  }, [run]);
  return (
    <div className="w-[244px]">
      <Steps steps={tileSteps} current={at} label="Print job" className="[&_.moon-steps-label]:text-[12px] [&_.moon-steps-status]:text-[10.5px]" />
    </div>
  );
}

function Default({ state }: { state: string }) {
  const items = state === "vertical" ? setup : job;
  const at = state === "vertical" ? 2 : 1;
  return (
    <div className="mx-auto w-full max-w-[560px] rounded-lg border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-950">
      <ol className={state === "vertical" ? "flex flex-col gap-4" : "flex items-center gap-2"}>
        {items.map((s, i) => (
          <li key={s.id} className="flex flex-1 items-center gap-2">
            <span className={`flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-medium ${i < at ? "bg-blue-600 text-white" : i === at ? "border-2 border-blue-600 text-blue-600" : "border border-gray-300 text-gray-500"}`}>
              {i < at ? "✓" : i + 1}
            </span>
            <span className="truncate text-sm text-gray-700 dark:text-gray-300">{s.label}</span>
            {state !== "vertical" && i < items.length - 1 && <span className={`h-px flex-1 ${i < at ? "bg-blue-600" : "bg-gray-300"}`} />}
          </li>
        ))}
      </ol>
      <div className="mt-6 flex justify-between">
        <button className="rounded-md border border-gray-300 px-3 py-1.5 text-sm text-gray-700 dark:border-gray-700 dark:text-gray-300">Back</button>
        <button className="rounded-md bg-blue-600 px-3 py-1.5 text-sm text-white">Next</button>
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile, Default };

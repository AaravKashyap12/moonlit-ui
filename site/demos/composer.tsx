"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Composer, type ComposerMessage } from "@/registry/moonlit/composer";
import { cn } from "@/lib/utils";
import type { Demo } from "./types";
import { part } from "@/site/parts/composer";
import "./demos.css";

type Note = { id: number; who: string; when: string; text: string; files?: string[] };

const thread: Note[] = [
  { id: 1, who: "Ines Marlow", when: "09:12", text: "Cover proof 3 is up. The black on the spine is heavier than the PDF; can someone check it against the press sheet?" },
  { id: 2, who: "Tom Okafor", when: "09:40", text: "Checked under the booth light. It reads about 5% heavy, mostly in the title." },
];

function sample(name: string, type: string, size: number) {
  return new File([new Uint8Array(size)], name, { type, lastModified: 1765800000000 });
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

function Thread({ initialDraft = "", initialFiles = [], failFirst = false }: { initialDraft?: string; initialFiles?: File[]; failFirst?: boolean }) {
  const reduced = !!useReducedMotion();
  const [notes, setNotes] = useState<Note[]>(thread);
  const failed = useRef(false);
  const seq = useRef(10);

  const onSend = async ({ text, files }: ComposerMessage) => {
    await wait(650);
    if (failFirst && !failed.current) {
      failed.current = true;
      throw new Error("The connection dropped.");
    }
    setNotes((n) => [...n, { id: ++seq.current, who: "You", when: "now", text, files: files.map((f) => f.name) }]);
  };

  return (
    <div className="mx-auto flex w-full max-w-[520px] flex-col rounded-[16px] bg-card shadow-(--moon-elevation-sheet)">
      <div className="flex items-baseline justify-between gap-3 border-b px-5 pt-4 pb-3">
        <p className="text-sm font-medium text-foreground">Cover, proof 3</p>
        <p className="text-[13px]/[18px] text-muted-foreground">Press notes</p>
      </div>
      <ol aria-label="Notes" className="flex flex-col gap-4 px-5 py-4">
        <AnimatePresence initial={false}>
          {notes.map((n) => (
            <motion.li
              key={n.id}
              className="flex flex-col gap-1"
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0, transition: reduced ? { duration: 0.12 } : { type: "spring", bounce: 0, visualDuration: 0.42, delay: 0.06 } }}
            >
              <p className="flex items-baseline gap-2 text-[13px]/[18px]">
                <span className="font-medium text-foreground">{n.who}</span>
                <span className="text-muted-foreground tabular-nums">{n.when}</span>
              </p>
              {n.text && <p className="text-sm text-pretty text-foreground whitespace-pre-wrap">{n.text}</p>}
              {!!n.files?.length && <p className="text-[13px]/[18px] text-muted-foreground">Attached {n.files.join(", ")}</p>}
            </motion.li>
          ))}
        </AnimatePresence>
      </ol>
      <div className="px-5 pb-5">
        <Composer
          label="Add a note"
          placeholder="Add a note…"
          defaultValue={initialDraft}
          defaultFiles={initialFiles}
          maxLength={500}
          accept={["application/pdf", "image/*"]}
          maxSize={20_000_000}
          onSend={onSend}
        />
      </div>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  if (state === "attached")
    return (
      <Thread
        key="attached"
        initialDraft="Here is the press sheet next to the PDF. Pulling the black back on the title should do it."
        initialFiles={[sample("press-sheet-spine.jpg", "image/jpeg", 2_840_000), sample("cover-proof-3.pdf", "application/pdf", 1_210_000)]}
      />
    );
  if (state === "failed")
    return <Thread key="failed" failFirst initialDraft={"Agreed. I’ll ask the press to pull the black back 5% on the title only.\nThe rest of the spine stays as it is."} />;
  return <Thread key="reply" />;
}

const drafts = ["Plates go to press on Friday.", "Spine black pulled back 5%.", "Proof 4 is on its way."];

/** Tile: Send presses, the draft lifts off the ruled sheet, and the next one is set down. */
function Tile({ run }: { run: number }) {
  const [phase, setPhase] = useState<"rest" | "press" | "lift">("rest");
  const [n, setN] = useState(0);
  const timers = useRef<number[]>([]);
  useEffect(() => {
    if (!run) return;
    timers.current.forEach(clearTimeout);
    setPhase("press");
    timers.current = [
      window.setTimeout(() => setPhase("lift"), 160),
      window.setTimeout(() => {
        setN((v) => v + 1);
        setPhase("rest");
      }, 820),
    ];
    return () => timers.current.forEach(clearTimeout);
  }, [run]);
  return (
    <div className="moon-composer-sheet w-[228px] !cursor-default">
      <div className="moon-composer-surface">
        <div className="moon-composer-input !h-[68px]">
          <span
            key={n}
            className={cn(
              "block",
              phase === "lift" && "animate-[demo-composer-tile-lift_520ms_var(--moon-ease-quiet)_forwards] motion-reduce:animate-[moon-composer-set_120ms_var(--moon-ease-out)_reverse_forwards]",
              phase === "rest" && n > 0 && "animate-[moon-composer-set_400ms_var(--moon-ease-quiet)_both]",
            )}
          >
            {drafts[n % drafts.length]}
          </span>
        </div>
      </div>
      <div className="moon-composer-row !pt-0">
        <span className="flex-1" />
        <span
          aria-hidden
          className={cn(
            "grid size-8 place-items-center rounded-[9px] bg-primary text-primary-foreground shadow-(--moon-highlight)",
            // Button's depth press: 1 px deeper in 70 ms, back up over --moon-tempo-release
            "[transition:translate_var(--moon-tempo-release)_var(--moon-ease-quiet)]",
            phase === "press" && "translate-y-px [transition:translate_70ms_var(--moon-ease-quiet)] motion-reduce:translate-y-0",
          )}
        >
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m5 12 7-7 7 7M12 19V5" />
          </svg>
        </span>
      </div>
    </div>
  );
}

function Default() {
  return (
    <div className="mx-auto flex w-full max-w-[480px] flex-col gap-2 rounded-lg border border-gray-200 p-3 dark:border-gray-800">
      <textarea rows={3} placeholder="Type a message..." className="w-full resize-none rounded-md border border-gray-300 p-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100" />
      <div className="flex justify-between">
        <button className="rounded-md px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800">Attach</button>
        <button className="rounded-md bg-blue-600 px-4 py-1.5 text-sm text-white hover:bg-blue-700">Send</button>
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

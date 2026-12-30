"use client";

import { useState } from "react";
import { ArrowRight, Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { demos } from "@/site/demos";
import { Mark } from "@/site/logo";
import { Cell, Quiet, type Act } from "./cell";
import { Controls } from "./controls";
import styles from "./sheet.module.css";

/*
 * One ruled sheet, with every part on it in use. The first screen holds the
 * small controls round the words; the sheet then runs on, and the larger parts
 * take as many of its squares as they need.
 */

/** Down the sheet: which part, in which example, and how many squares across and down. */
const LARGE: { id: string; state: string; w: number; h: number; act?: Act }[] = [
  { id: "score", state: "sketch", w: 4, h: 3 },
  { id: "date", state: "calendar", w: 2, h: 3, act: async (h) => {
    const day = (n: string) => h.all("[role=gridcell] button").find((b) => b.textContent?.trim().startsWith(n) && !b.closest("[data-outside]"));
    await h.click(day("12"), 0.6, 0.6);
    await h.wait(500);
    await h.click(day("21"), 0.6, 0.6);
    await h.wait(1400);
  } },
  { id: "signature", state: "approve", w: 2, h: 4, act: async (h) => {
    const pad = h.find("[data-slot=moon-signature-surface]");
    if (!pad) return;
    const clear = h.all("button").find((b) => b.textContent === "Clear");
    if (clear && !clear.hasAttribute("disabled")) { await h.click(clear, 0.6, 0.6); await h.wait(300); }
    await h.to(pad, 0.14, 0.52);
    const [x, y] = h.at(pad, 0.14, 0.52), W = pad.clientWidth || pad.getBoundingClientRect().width;
    // a name written in one go: up, over, and a row of loops running off to the right
    const name = (k: number) => [x + W * 0.62 * k + Math.sin(k * 34) * 9, y - Math.sin(k * 34 + 1.1) * (46 * Math.exp(-k * 2.6) + 9) - 14 * k] as const;
    await h.press();
    await h.draw(name, 1900, false);
    h.release();
    await h.wait(2200);
  } },
  { id: "table", state: "select", w: 4, h: 4 },
  { id: "chart", state: "compare", w: 3, h: 3, act: async (h) => {
    const plot = h.find("[data-slot=moon-line-chart-plot]");
    await h.to(plot, 0.2, 0.5);
    await h.to(plot, 0.86, 0.42, 2200);
    await h.wait(700);
  } },
  { id: "witness", state: "answer", w: 3, h: 3 },
  { id: "prints", state: "night", w: 3, h: 4 },
  { id: "command", state: "inline", w: 3, h: 4 },
  { id: "hours", state: "common", w: 4, h: 4 },
  { id: "timeline", state: "invoice", w: 2, h: 4 },
];

export function Sheet() {
  const [still, setStill] = useState(false);
  return (
    <Quiet value={still}>
      <main id="main" data-still={still || undefined} className={styles.sheet}>
        <div className={styles.grid}>
          <Controls />
          <div className={styles.words}>
            <p className="flex items-center gap-2 text-[15px] font-[620] tracking-[-0.03em]"><Mark small className="size-[21px]" />Moonlit UI</p>
            <h1 className={cn(styles.head, "mt-5")}>Everything on this page works.</h1>
            <p className={cn(styles.sub, "mt-4 max-w-[440px] text-balance")}>Free, open-source React components. Use one, then copy it into your project.</p>
            <div className="mt-7 flex flex-wrap justify-center gap-2.5">
              <a href="/components" className={cn(styles.go, styles.main)}>Browse components<ArrowRight aria-hidden className="size-4" /></a>
              <a href="/agents" className={cn(styles.go, styles.plain)}>Ask your agent</a>
            </div>
            <button type="button" aria-pressed={still} onClick={() => setStill(!still)} className={cn(styles.still, "mt-4")}>
              {still ? <Play aria-hidden className="size-3.5" /> : <Pause aria-hidden className="size-3.5" />}
              {still ? "Start the hands again" : "Stop the hands"}
            </button>
          </div>
        </div>
        <div className={cn(styles.grid, styles.large)}>
          {LARGE.map(({ id, state, w, h, act }) => {
            const Proof = demos[id].Proof;
            return (
              <Cell key={id} id={id} w={w} h={h} act={act} rest={4200} className={styles.wide}>
                <div className="w-full min-w-0 px-5"><Proof state={state} /></div>
              </Cell>
            );
          })}
        </div>
      </main>
    </Quiet>
  );
}

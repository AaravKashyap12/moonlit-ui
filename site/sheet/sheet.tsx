"use client";

import { useState } from "react";
import { ArrowRight, Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { partById } from "@/site/catalogue";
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

/** One thing this time and another the next, so that a hand that comes back isn't seen doing the same again. */
const turns = new Map<string, number>();
const turn = (id: string, of: number) => {
  const n = turns.get(id) ?? 0;
  turns.set(id, n + 1);
  return n % of;
};
const PASSWORDS = ["summer2026", "a hare on 3 hills", "Password1987!"];

/** Down the sheet: which part, in which example, and how many squares across and down. Nothing here makes a sound until the reader asks for one. */
const LARGE: { id: string; state?: string; w: number; h: number; bare?: boolean; act?: Act }[] = [
  { id: "globe", w: 3, h: 4, act: async (h) => {
    const back = turn("globe", 2);
    await h.drag(h.find(".moon-globe-view"), back ? [0.36, 0.5] : [0.62, 0.52], back ? [0.6, 0.48] : [0.34, 0.47], 1500);
    await h.wait(1200);
  } },
  { id: "turntable", w: 3, h: 4 },
  { id: "kanban", w: 4, h: 3, bare: true, act: async (h) => {
    const card = h.find('[aria-label="Welcome email in five languages"]');
    if (!card) return;
    await h.to(card, 0.5, 0.3);
    await h.wait(160);
    await h.press();
    const [x, y] = h.at(card, 0.5, 0.3);
    // a flick: let go of while it is moving
    await h.draw((k) => [x + 104 * k, y - 4 * k], 90, false);
    h.release();
    await h.wait(2200);
    await h.click(h.all("button").find((b) => b.textContent?.trim() === "Undo"), 0.6, 0.6);
    await h.wait(700);
  } },
  { id: "notifications", w: 2, h: 3 },
  { id: "password", w: 2, h: 2, act: async (h) => {
    const field = h.find("input") as HTMLInputElement | null;
    await h.to(field, 0.5, 0.7);
    await h.type(field, PASSWORDS[turn("password", PASSWORDS.length)], 95);
    await h.wait(2200);
  } },
  { id: "time", w: 2, h: 2, act: async (h) => {
    const back = turn("time", 2);
    await h.drag(h.find(".moon-time"), back ? [0.3, 0.76] : [0.66, 0.76], back ? [0.6, 0.76] : [0.34, 0.76], 1500);
    await h.wait(900);
  } },
  { id: "range", w: 2, h: 2, act: async (h) => {
    const thumb = h.all(".moon-range-slider input")[1];
    const more = turn("range", 2) === 0;
    await h.drag(thumb, [0.5, 0.5], [more ? 4 : -3, 0.5], 1300);
    await h.wait(900);
  } },
  { id: "seats", w: 3, h: 4, act: async (h) => {
    const free = (row: string, seat: number) => h.all(".moon-seats-seat").find((b) => b.getAttribute("aria-label")?.startsWith(`Row ${row}, seat ${seat},`) && !b.getAttribute("aria-label")!.includes("taken"));
    const [row, seat] = ([["A", 2], ["G", 5], ["C", 11]] as const)[turn("seats", 3)];
    await h.click(free(row, seat), 0.6, 0.6);
    await h.wait(2000);
  } },
  { id: "weather", w: 3, h: 4, act: async (h) => {
    const back = turn("weather", 2);
    const day = h.find(".moon-weather-knob")?.parentElement;
    await h.drag(day, back ? [0.62, 0.4] : [0.03, 0.4], back ? [0.03, 0.4] : [0.62, 0.4], 3200);
    await h.wait(1200);
  } },
  { id: "flow", w: 4, h: 3, act: async (h) => {
    await h.drag(h.find('[aria-label="Prints"]'), [0.5, 0.99], [0.5, 0.42], 1500);
    await h.wait(1800);
    await h.click(h.find(".moon-flow-reset"), 0.5, 0.6);
    await h.wait(500);
  } },
  { id: "context", w: 2, h: 3 },
  { id: "bar-chart", w: 3, h: 3, act: async (h) => {
    const plot = h.find(".moon-bar-chart-plot");
    await h.click(plot, 0.18, 0.7);
    await h.wait(700);
    await h.to(plot, 0.74, 0.6, 1700);
    await h.wait(1300);
    await h.click(h.find(".moon-bar-chart-clear"), 0.5, 0.6);
  } },
  { id: "loupe", w: 3, h: 3, act: async (h) => {
    const back = turn("loupe", 2);
    await h.drag(h.find(".moon-loupe-body"), [0.5, 0.5], back ? [0.05, 0.42] : [0.98, 0.62], 2000);
    await h.wait(1000);
  } },
  { id: "signature", state: "approve", w: 2, h: 4, bare: true, act: async (h) => {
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
  { id: "table", state: "select", w: 4, h: 4, bare: true },
];

/** `part`: it is one stretch of a longer page, whose heading and links are elsewhere. */
export function Sheet({ part = false }: { part?: boolean }) {
  const Paper = part ? "section" : "main", Head = part ? "h2" : "h1";
  const [still, setStill] = useState(false);
  return (
    <Quiet value={still}>
      <Paper id={part ? "sheet" : "main"} data-still={still || undefined} className={styles.sheet}>
        <div className={styles.grid}>
          <Controls />
          <div className={styles.words}>
            {!part && <p className="flex items-center gap-2 text-[15px] font-[620] tracking-[-0.03em]"><Mark small className="size-[21px]" />Moonlit UI</p>}
            <Head className={cn(styles.head, !part && "mt-5")}>Everything on this page works.</Head>
            <p className={cn(styles.sub, "mt-4 max-w-[440px] text-balance")}>{part ? "The hands are only showing you. Reach in and it’s yours, then copy it into your project." : "Free, open-source React components. Use one, then copy it into your project."}</p>
            <div className="mt-7 flex flex-wrap justify-center gap-2.5">
              <a href="/components" className={cn(styles.go, styles.main)}>Browse components<ArrowRight aria-hidden className="size-4" /></a>
              <a href={part ? "#ask" : "/agents"} className={cn(styles.go, styles.plain)}>Ask your agent</a>
            </div>
            <button type="button" aria-pressed={still} onClick={() => setStill(!still)} className={cn(styles.still, "mt-4")}>
              {still ? <Play aria-hidden className="size-3.5" /> : <Pause aria-hidden className="size-3.5" />}
              {still ? "Start the hands again" : "Stop the hands"}
            </button>
          </div>
        </div>
        <div className={cn(styles.grid, styles.large)}>
          {LARGE.map(({ id, state, w, h, bare, act }) => {
            const Proof = demos[id].Proof;
            return (
              <Cell key={id} id={id} w={w} h={h} bare={bare} act={act} rest={4200} className={styles.wide}>
                <div className="w-full min-w-0 px-5"><Proof state={state ?? partById[id].states[0].id} /></div>
              </Cell>
            );
          })}
        </div>
      </Paper>
    </Quiet>
  );
}

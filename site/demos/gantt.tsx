"use client";

import { useEffect, useState } from "react";
import { Gantt, type GanttTask } from "@/registry/moonlit/gantt";
import { part } from "@/site/parts/gantt";
import { Tray } from "./data-tray";
import type { Demo } from "./types";

const plan: GanttTask[] = [
  { id: "talk", label: "Talk to ten customers", start: "2026-12-14", days: 7, done: 1 },
  { id: "draw", label: "Draw the screens", start: "2026-12-21", days: 9, after: ["talk"], done: 0.7 },
  { id: "words", label: "Write the words", start: "2026-12-23", days: 5, after: ["talk"], done: 0.4 },
  { id: "build", label: "Build it", start: "2026-12-30", days: 10, after: ["draw"] },
  { id: "help", label: "Help pages", start: "2027-01-01", days: 4, after: ["words"] },
  { id: "test", label: "Try it with five people", start: "2027-01-09", days: 4, after: ["build"] },
  { id: "fix", label: "Put right what they find", start: "2027-01-13", days: 4, after: ["test", "help"] },
  { id: "launch", label: "Open the doors", start: "2027-01-17", days: 1, after: ["fix"] },
];
const late = plan.map((t) => (t.id === "build" ? { ...t, days: 13 } : ["test", "fix", "launch"].includes(t.id) ? { ...t, start: { test: "2027-01-12", fix: "2027-01-16", launch: "2027-01-20" }[t.id as "test"] } : t));
const move: GanttTask[] = [
  { id: "box", label: "Pack the boxes", start: "2027-02-01", days: 3 },
  { id: "van", label: "Fetch the van, which has to be back by six", start: "2027-02-04", days: 1, after: ["box"] },
  { id: "keys", label: "Collect the keys", start: "2027-02-03", days: 0 },
  { id: "drive", label: "Drive and unload", start: "2027-02-05", days: 1, after: ["van", "keys"] },
  { id: "clean", label: "Clean the old place", start: "2027-02-05", days: 2, after: ["box"] },
];

function Proof({ state }: { state: string }) {
  return (
    <Tray title={state === "small" ? "Moving the studio" : "The new shop"} note={state === "small" ? "First week of February" : "From ten conversations to an open door"} wide={state !== "small"}>
      {state === "small" ? <Gantt label="Moving the studio" defaultTasks={move} /> : <Gantt label="Plan for the new shop" plan={plan} defaultTasks={state === "late" ? late : plan} today="2026-12-30" />}
    </Tray>
  );
}

const tiny: GanttTask[] = [
  { id: "a", label: "Draw", start: "2027-01-04", days: 4 },
  { id: "b", label: "Write", start: "2027-01-04", days: 2 },
  { id: "c", label: "Build", start: "2027-01-08", days: 4, after: ["a", "b"] },
  { id: "d", label: "Open", start: "2027-01-13", days: 2, after: ["c"] },
];
const steps = [tiny, tiny.map((t) => (t.id === "a" ? { ...t, days: 6 } : t.id === "c" ? { ...t, start: "2027-01-10" } : t.id === "d" ? { ...t, start: "2027-01-14" } : t))];
/** Tile: the first task runs over, uses up what was spare and shoves the rest. */
function Tile({ run }: { run: number }) {
  const [tasks, setTasks] = useState(tiny);
  useEffect(() => {
    if (run) setTasks(steps[run % 2]!);
  }, [run]);
  return (
    <div className="w-[272px] scale-[0.86]">
      <Gantt label="Plan" plan={tiny} tasks={tasks} hint={false} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };

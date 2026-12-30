export type QueueTask = {
  id: string;
  label: string;
  /** How long it's expected to take in all. */
  minutes: number;
  state?: "waiting" | "working" | "asking" | "done";
  /** How far through it is, 0 to 1. */
  progress?: number;
  icon?: React.ReactNode;
};

/** When each task will be ready, one after another in this order. One that's done has no time, nor has one that can't go on until the person answers. */
export function readyAt(tasks: Pick<QueueTask, "id" | "minutes" | "state" | "progress">[], now: number) {
  let at = now;
  const out = new Map<string, number>();
  for (const t of tasks) {
    if (t.state === "done" || t.state === "asking") continue;
    at += t.minutes * (1 - (t.progress ?? 0)) * 60_000;
    out.set(t.id, at);
  }
  return out;
}

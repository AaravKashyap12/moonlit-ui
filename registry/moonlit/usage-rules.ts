export type UsageChange = {
  id: string;
  /** What would be done: "Tidy notes with the quick model". */
  label: string;
  /** How much less would be used from then on, from 0 to 1. */
  saves: number;
};
export type UsageNow = { used: number; limit: number; /** What goes in a millisecond, as things are. */ rate: number; now: number };

/** What's left of the pace once these are done. */
export const paceWith = (changes: UsageChange[], on: string[]) => changes.reduce((f, c) => (on.includes(c.id) ? f * (1 - c.saves) : f), 1);
/** When it runs out at this pace. It may be long after it starts again, and never if nothing is being used. */
export const runsOut = ({ used, limit, rate, now }: UsageNow, pace = 1) => (used >= limit ? now : rate * pace > 0 ? now + (limit - used) / (rate * pace) : Infinity);

export type UsageStop = { on: string[]; end: number };
/** Every end that can be had, each for the fewest changes that reach it, soonest first. Past ten changes, the ten that save most. */
export function usageStops(usage: UsageNow, changes: UsageChange[]): UsageStop[] {
  const some = [...changes].sort((a, b) => b.saves - a.saves).slice(0, 10);
  const all = Array.from({ length: 2 ** some.length }, (_, bits) => {
    const on = some.filter((_, i) => bits & (1 << i)).map((c) => c.id);
    return { on, end: runsOut(usage, paceWith(changes, on)) };
  });
  const out: UsageStop[] = [];
  let best = -Infinity;
  for (let n = 0; n <= some.length; n++) {
    const size = all.filter((s) => s.on.length === n);
    // one more change is only worth it if it gets further than one fewer could
    out.push(...size.filter((s) => s.end > best));
    best = Math.max(best, ...size.map((s) => s.end));
  }
  return out.sort((a, b) => a.end - b.end);
}
/** The least that has to change for it to last until then. The furthest there is, if nothing reaches. */
export function toLast(stops: UsageStop[], until: number): UsageStop {
  const reach = stops.filter((s) => s.end >= until);
  if (!reach.length) return stops.at(-1)!;
  const fewest = Math.min(...reach.map((s) => s.on.length));
  return reach.find((s) => s.on.length === fewest)!;
}

/*
 * Makes room on a table: where everything else goes when something is put down, so that nothing covers anything.
 *
 * Each thing wants to be where it was, as large as it was. It is moved by as little as will do, and made smaller only
 * if that isn't enough. What one of them gives up another may take, so the order they're asked in matters: with a few of
 * them every order is tried, and the one with the least moving about wins. If two ways are about as good, it keeps to
 * the one they're in, or they'd jump to and fro under a hand that trembles.
 */

export type Box = { x: number; y: number; width: number; height: number };
export type Table = { width: number; height: number; gap: number; least: { width: number; height: number } };

const meets = (a: Box, b: Box, gap: number) => a.x < b.x + b.width + gap && b.x < a.x + a.width + gap && a.y < b.y + b.height + gap && b.y < a.y + a.height + gap;
const between = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
/** Being a pixel smaller is as bad as being moved by twelve: a paper that is squeezed can't be read, and one that is moved can. */
const SHRINK = 12;
/** And being sent somewhere else than where it is going now costs a third of the way there. */
const CHANGE = 0.34;

/** The nearest place for one of them, as near to its own size as there's room for. Null if there is none at all. */
function placeFor(want: Box, now: Box, down: Box[], t: Table): { at: Box; cost: number } | null {
  const change = (at: Box) => CHANGE * Math.hypot(at.x - now.x, at.y - now.y);
  if (!down.some((d) => meets(want, d, t.gap)) && want.x >= t.gap && want.y >= t.gap && want.x + want.width <= t.width - t.gap && want.y + want.height <= t.height - t.gap) return { at: want, cost: change(want) };
  // every empty space there is begins and ends at the edge of something
  const xs = [t.gap, t.width - t.gap, ...down.flatMap((d) => [d.x - t.gap, d.x + d.width + t.gap])].filter((x) => x >= t.gap && x <= t.width - t.gap).sort((a, b) => a - b);
  const ys = [t.gap, t.height - t.gap, ...down.flatMap((d) => [d.y - t.gap, d.y + d.height + t.gap])].filter((y) => y >= t.gap && y <= t.height - t.gap).sort((a, b) => a - b);
  const least = { width: Math.min(t.least.width, want.width), height: Math.min(t.least.height, want.height) };
  let best: { at: Box; cost: number } | null = null;
  for (const x0 of xs)
    for (const x1 of xs) {
      if (x1 - x0 < least.width) continue;
      for (const y0 of ys)
        for (const y1 of ys) {
          if (y1 - y0 < least.height) continue;
          const [width, height] = [Math.min(want.width, x1 - x0), Math.min(want.height, y1 - y0)];
          const at = { x: between(want.x, x0, x1 - width), y: between(want.y, y0, y1 - height), width, height };
          const cost = Math.hypot(at.x - want.x, at.y - want.y) + SHRINK * (want.width - width + want.height - height) + change(at);
          if ((best && cost >= best.cost) || down.some((d) => meets(at, d, t.gap - 0.01))) continue;
          best = { at, cost };
        }
    }
  // what only had to go along goes back up or down to where it was, and the other way about
  for (const along of ["x", "y"] as const) {
    if (!best || best.at[along] === want[along]) continue;
    const at = { ...best.at, [along]: want[along] };
    const inside = at.x >= t.gap && at.y >= t.gap && at.x + at.width <= t.width - t.gap && at.y + at.height <= t.height - t.gap;
    if (inside && !down.some((d) => meets(at, d, t.gap - 0.01))) best = { at, cost: best.cost };
  }
  return best;
}

/** Every order of a few things, or for more than that only from the nearest and from the farthest. */
function orders<T>(list: T[]): T[][] {
  if (list.length > 4) return [list, [...list].reverse()];
  if (list.length < 2) return [list];
  return list.flatMap((one, i) => orders([...list.slice(0, i), ...list.slice(i + 1)]).map((rest) => [one, ...rest]));
}

/** Where each of them goes, with what is down already left where it is. Each says where it wants to be, and where it is now if that is somewhere else. Null if they don't all fit. */
export function makeRoom<K>(table: Table, down: Box[], others: [key: K, want: Box, now?: Box][]): Map<K, Box> | null {
  const from = down[0];
  const near = from ? [...others].sort((a, b) => Math.hypot(a[1].x - from.x, a[1].y - from.y) - Math.hypot(b[1].x - from.x, b[1].y - from.y)) : others;
  let best: { places: Map<K, Box>; cost: number } | null = null;
  for (const order of orders(near)) {
    const places = new Map<K, Box>();
    const taken = [...down];
    let cost = 0;
    for (const [key, want, now = want] of order) {
      const found = placeFor(want, now, taken, table);
      if (!found) {
        cost = Infinity;
        break;
      }
      cost += found.cost;
      if (best && cost >= best.cost) break;
      places.set(key, found.at);
      taken.push(found.at);
    }
    if (cost < (best?.cost ?? Infinity)) best = { places, cost };
    if (best?.cost === 0) break;
  }
  return best?.places ?? null;
}

/** One under another, all as tall, on a table that is too narrow for anything else. Null if that is too low to be of use. */
export function stack<K>(table: Table, all: [key: K, want: Box, now?: Box][]): Map<K, Box> | null {
  const height = (table.height - table.gap * (all.length + 1)) / Math.max(1, all.length);
  if (height < Math.min(table.least.height, 96)) return null;
  const order = [...all].sort((a, b) => a[1].y - b[1].y || a[1].x - b[1].x);
  return new Map(order.map(([key], i) => [key, { x: table.gap, y: table.gap + i * (height + table.gap), width: table.width - 2 * table.gap, height }]));
}

export type LeftOut<T> = {
  id: string;
  /** What it took for granted, as something done: "Left out drafts". */
  label: string;
  /** True for the rows it leaves out. */
  rows: (row: T) => boolean;
};
export type SumRow<T> = { row: T; value: number; /** The first thing that leaves it out. */ out?: string };
export type SumGroup<T> = {
  key: string;
  total: number;
  /** What was left out of it. */
  out: number;
  rows: SumRow<T>[];
};
export type RowSum<T> = {
  groups: SumGroup<T>[];
  total: number;
  /** How many rows were added up. */
  count: number;
  /** Rows with no number to add. */
  unusable: T[];
};

/** Adds rows up by something, keeping what was left out beside what was counted. Largest first. */
export function sumRows<T>(rows: T[], by: (row: T) => string, value: (row: T) => number | null | undefined, leftOut: LeftOut<T>[] = []): RowSum<T> {
  const groups = new Map<string, SumGroup<T>>();
  const unusable: T[] = [];
  let [total, count] = [0, 0];
  for (const row of rows) {
    const v = value(row);
    if (v === null || v === undefined || Number.isNaN(v)) {
      unusable.push(row);
      continue;
    }
    const key = by(row);
    const g = groups.get(key) ?? { key, total: 0, out: 0, rows: [] };
    groups.set(key, g);
    const out = leftOut.find((l) => l.rows(row))?.id;
    g.rows.push({ row, value: v, out });
    if (out) g.out += v;
    else {
      g.total += v;
      total += v;
      count++;
    }
  }
  return { groups: [...groups.values()].sort((a, b) => b.total - a.total || b.out - a.out), total, count, unusable };
}

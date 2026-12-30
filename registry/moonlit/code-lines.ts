/** A line of the new file, or one of the old file that has gone. Numbers count from 1. */
export type CodeLine = { kind: "same" | "added" | "removed"; text: string; at?: number; was?: number };

/** Lines too common to tell one place from another by: a bracket, a blank. */
const plain = (line: string) => line.trim().length < 3 || !/[\p{L}\p{N}]/u.test(line);
const wordsOf = (line: string) => line.match(/[\p{L}\p{N}_]+/gu) ?? [];
/** How much two lines have in common, 0 to 1. */
function alike(a: string, b: string) {
  const [x, y] = [wordsOf(a), wordsOf(b)];
  if (!x.length || !y.length) return 0;
  const left = [...y];
  const shared = x.filter((w) => {
    const i = left.indexOf(w);
    return i >= 0 && left.splice(i, 1).length > 0;
  }).length;
  return shared / Math.max(x.length, y.length);
}

/**
 * Compares a file with the one being written over it, a line at a time, and never changes its mind: what it has said
 * stands, in the order it was said, so nothing on the page moves when more arrives. `over` says the new file is
 * finished, and whatever is left of the old one has gone.
 */
export function compareLines(before: string[], after: string[], over: boolean, reach = 60): CodeLine[] {
  const out: CodeLine[] = [];
  let i = 0;
  const gone = (to: number) => {
    for (; i < to; i++) out.push({ kind: "removed", text: before[i]!, was: i + 1 });
  };
  after.forEach((text, n) => {
    // the same line, here or a little further on. A bracket has to be close by to count
    const found = text.trim() || before[i] === text ? before.indexOf(text, i) : -1;
    if (found >= 0 && found - i <= (plain(text) ? (out.at(-1)?.kind === "same" ? 0 : 2) : reach)) {
      gone(found);
      out.push({ kind: "same", text, at: n + 1, was: ++i });
      return;
    }
    // or one written over the line that stood here, which then goes directly above it
    let over = -1;
    let most = 0.38;
    for (let k = i; k < Math.min(before.length, i + 4); k++) {
      const much = alike(before[k]!, text) - (k - i) * 0.08;
      if (much > most) [over, most] = [k, much];
    }
    if (over >= 0) gone(over + 1);
    out.push({ kind: "added", text, at: n + 1 });
  });
  if (over) gone(before.length);
  return out;
}

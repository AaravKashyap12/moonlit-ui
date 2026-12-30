/** A piece of a text, and whether it's one of the words that were changed. */
export type ChangedPiece = { text: string; changed?: boolean };

/** The words of `now` that aren't in `was`, in order. `as` says what a word counts as, for differences that don't matter. */
export function changedWords(was: string, now: string, as: (word: string) => string = (w) => w): ChangedPiece[] {
  if (was === now) return [{ text: now }];
  const words = now.split(/(\s+)/);
  const a = was.split(/(\s+)/).map(as);
  const b = words.map(as);
  let head = 0;
  while (head < a.length && head < b.length && a[head] === b[head]) head++;
  let foot = 0;
  while (foot < a.length - head && foot < b.length - head && a[a.length - 1 - foot] === b[b.length - 1 - foot]) foot++;
  const x = a.slice(head, a.length - foot);
  const y = b.slice(head, b.length - foot);
  const same = new Set<number>();
  if (x.length * y.length < 160_000) {
    const table = Array.from({ length: x.length + 1 }, () => new Uint16Array(y.length + 1));
    for (let i = x.length - 1; i >= 0; i--) for (let j = y.length - 1; j >= 0; j--) table[i]![j] = x[i] === y[j] ? table[i + 1]![j + 1]! + 1 : Math.max(table[i + 1]![j]!, table[i]![j + 1]!);
    for (let i = 0, j = 0; i < x.length && j < y.length; )
      if (x[i] === y[j]) {
        same.add(j);
        i++;
        j++;
      } else if (table[i + 1]![j]! >= table[i]![j + 1]!) i++;
      else j++;
  }
  const changed = words.map((text, i) => i >= head && i < b.length - foot && !same.has(i - head) && text.trim() !== "");
  // changed words with only a space between them are one change
  return words.reduce<ChangedPiece[]>((out, text, i) => {
    const on = changed[i] || (text.trim() === "" && !!changed[i - 1] && !!changed[i + 1]);
    const last = out[out.length - 1];
    if (last && !!last.changed === on) last.text += text;
    else out.push(on ? { text, changed: true } : { text });
    return out;
  }, []);
}

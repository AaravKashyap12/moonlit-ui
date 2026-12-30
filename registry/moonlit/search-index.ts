/* The sums behind the search field: what a few typed letters leave, and which letters could come next. */

const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
export const wordsOf = (s: string) => plain(s).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
export const LATIN = [..."abcdefghijklmnopqrstuvwxyz"];

/** Whether each word typed begins a different word of the item. `not` is a word already spoken for. */
function fits(have: string[], typed: string[], not = -1) {
  if (!typed.length) return true;
  if (typed.length === 1) return have.some((w, i) => i !== not && w.startsWith(typed[0]));
  const left = have.filter((_, i) => i !== not);
  // longest first, so that "b" doesn't take the word "bar" needed
  for (const t of [...typed].sort((a, b) => b.length - a.length)) {
    const i = left.findIndex((w) => w.startsWith(t));
    if (i < 0) return false;
    left.splice(i, 1);
  }
  return true;
}

export type Indexed<T> = { item: T; words: string[] };

/** For something typed: what it leaves, and how many of those lie behind each letter that could come next. */
export function readIndex<T>(all: Indexed<T>[], typed: string) {
  const list = wordsOf(typed);
  const open = /[\p{L}\p{N}]$/u.test(plain(typed)) ? (list.at(-1) ?? "") : "";
  const before = open ? list.slice(0, -1) : list;
  const found: T[] = [];
  const next = new Map<string, number>();
  for (const a of all) {
    if (!fits(a.words, list)) continue;
    found.push(a.item);
    const here = new Set<string>();
    for (const [i, w] of a.words.entries()) if (w.length > open.length && w.startsWith(open) && fits(a.words, before, i)) here.add(w[open.length]);
    for (const l of here) next.set(l, (next.get(l) ?? 0) + 1);
  }
  return { found, next };
}

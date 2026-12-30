/** A stretch every version shares, or a place where they differ, with what each one says there. */
export type BranchPiece = { text: string; options?: undefined } | { options: string[]; text?: undefined };

type Token = { word: string; from: number; to: number };
const read = (text: string): Token[] => [...text.matchAll(/[\p{L}\p{N}][\p{L}\p{N}'’\-.@/]*[\p{L}\p{N}]|[\p{L}\p{N}]|[^\s\p{L}\p{N}]/gu)].map((m) => ({ word: m[0].toLowerCase(), from: m.index, to: m.index + m[0].length }));

function shared(a: string[], b: string[]) {
  const t = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) t[i]![j] = a[i] === b[j] ? t[i + 1]![j + 1]! + 1 : Math.max(t[i + 1]![j]!, t[i]![j + 1]!);
  const out: string[] = [];
  for (let i = 0, j = 0; i < a.length && j < b.length; )
    if (a[i] === b[j]) {
      out.push(a[i]!);
      i++;
      j++;
    } else if (t[i + 1]![j]! >= t[i]![j + 1]!) i++;
    else j++;
  return out;
}

/**
 * Finds where versions of one sentence differ. Null when they've too little in common for that to mean anything.
 * `now` is the version the shared words are written as.
 */
export function readBranches(texts: string[], now: number): BranchPiece[] | null {
  const all = texts.map(read);
  if (texts.length < 2 || all.some((t) => !t.length || t.length > 400)) return null;
  const common = all.slice(1).reduce((c, t) => shared(c, t.map((x) => x.word)), all[0]!.map((x) => x.word));
  if (common.length < Math.max(...all.map((t) => t.length)) * 0.4) return null;
  // where each shared word stands in each version
  const at = all.map((t) => {
    let i = 0;
    return common.map((w) => {
      while (t[i]!.word !== w) i++;
      return i++;
    });
  });
  // gap k is what stands before shared word k
  const gaps = Array.from({ length: common.length + 1 }, (_, k) => all.map((t, v) => [k ? at[v]![k - 1]! + 1 : 0, k < common.length ? at[v]![k]! : t.length] as [number, number]));
  const differs = gaps.map((g) => g.some(([a, b]) => b > a));
  // a place where one version says nothing takes in the word beside it, so there's always something to see
  const taken = new Set<number>();
  gaps.forEach((g, k) => {
    if (!differs[k] || g.every(([a, b]) => b > a)) return;
    const word = (i: number) => /[\p{L}\p{N}]/u.test(common[i] ?? "");
    if (k > 0 && word(k - 1)) taken.add(k - 1);
    else if (k < common.length) taken.add(k);
    else taken.add(k - 1);
  });
  // and one lone word between two places is part of both
  for (let k = 0; k < common.length; k++) if (differs[k] && differs[k + 1]) taken.add(k);

  const out: BranchPiece[] = [];
  let k = 0;
  let end = 0;
  while (k <= common.length) {
    if (!differs[k] && !taken.has(k)) {
      k++;
      continue;
    }
    let to = k;
    while (taken.has(to)) to++;
    const spans = all.map((t, v) => [t[gaps[k]![v]![0]]!, t[gaps[to]![v]![1] - 1]!] as const);
    const [first, last] = spans[now]!;
    if (first.from > end) out.push({ text: texts[now]!.slice(end, first.from) });
    out.push({ options: spans.map(([a, b], v) => texts[v]!.slice(a.from, b.to)) });
    end = last.to;
    k = to + 1;
  }
  if (end < texts[now]!.length) out.push({ text: texts[now]!.slice(end) });
  return out.some((p) => p.options) ? out : null;
}

/** A point both make, or one they put differently, or one only one of them makes. */
export type AnswerPoint = { kind: "same"; a: string; b: string } | { kind: "differ"; a?: string; b?: string };

const LITTLE = new Set("a an and are as at be been but by can could do does for from had has have he her his i if in into is it its it’s it's me more my no not of on or our she should so than that the their them then there they they’re they're this to too up us was we were what when which who will with would you your".split(" "));
const keys = (s: string) => (s.toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}.,’'-]*/gu) ?? []).map((w) => w.replace(/[.,’'-]+$/, "")).filter((w) => w && !LITTLE.has(w));
/** The same words in the same order, whatever the capitals, stops and articles. Anything looser could hide a "not", or an "eight" for a "four". */
const plainly = (s: string) => (s.toLowerCase().match(/[\p{L}\p{N}%£$€]+(?:[.,’'-][\p{L}\p{N}]+)*/gu) ?? []).filter((w) => w !== "a" && w !== "an" && w !== "the").join(" ");
/** How much two sentences are about the same thing, 0 to 1. */
export function alike(a: string, b: string) {
  const [x, y] = [keys(a), keys(b)];
  if (!x.length || !y.length) return a.trim() === b.trim() ? 1 : 0;
  const left = [...y];
  // a word counts in its other forms too: paper, papers
  const shared = x.filter((w) => {
    const i = left.findIndex((v) => v === w || (w.length > 4 && v.length > 4 && v.slice(0, 5) === w.slice(0, 5)));
    return i >= 0 && left.splice(i, 1).length > 0;
  }).length;
  return (2 * shared) / (x.length + y.length);
}
export const sentencesOf = (text: string) => text.split(/(?<=[.!?…]["”’)]*)\s+|\n+/).map((s) => s.trim()).filter(Boolean);

/** Sets two answers side by side, sentence by sentence and in order. */
export function alignAnswers(a: string, b: string): AnswerPoint[] {
  const [x, y] = [sentencesOf(a), sentencesOf(b)];
  const like = x.map((s) => y.map((t) => alike(s, t)));
  const best = Array.from({ length: x.length + 1 }, () => new Float32Array(y.length + 1));
  for (let i = x.length - 1; i >= 0; i--) for (let j = y.length - 1; j >= 0; j--) best[i]![j] = Math.max(best[i + 1]![j]!, best[i]![j + 1]!, like[i]![j]! >= 0.34 ? like[i]![j]! + best[i + 1]![j + 1]! : 0);
  const out: AnswerPoint[] = [];
  let [i, j] = [0, 0];
  while (i < x.length || j < y.length) {
    if (i < x.length && j < y.length && like[i]![j]! >= 0.34 && best[i]![j] === Math.fround(like[i]![j]! + best[i + 1]![j + 1]!)) {
      const [s, t] = [x[i++]!, y[j++]!];
      out.push(plainly(s) === plainly(t) ? { kind: "same", a: s, b: t } : { kind: "differ", a: s, b: t });
    } else if (j >= y.length || (i < x.length && best[i + 1]![j]! >= best[i]![j + 1]!)) out.push({ kind: "differ", a: x[i++]! });
    else out.push({ kind: "differ", b: y[j++]! });
  }
  return out;
}

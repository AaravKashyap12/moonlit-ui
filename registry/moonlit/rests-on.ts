export type CorrectionSentence = {
  text: string;
  /** The sentences it was worked out from, by their place, from 0. */
  rests?: number[];
};

/** Every sentence that rests on one of these, however many steps away. */
export function restingOn(sentences: Pick<CorrectionSentence, "rests">[], wrong: number[]) {
  const out = new Set<number>();
  for (let more = true; more; ) {
    more = false;
    sentences.forEach((s, i) => {
      if (out.has(i) || wrong.includes(i) || !s.rests?.some((r) => wrong.includes(r) || out.has(r))) return;
      out.add(i);
      more = true;
    });
  }
  return [...out].sort((a, b) => a - b);
}

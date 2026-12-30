export type MemoryFact = {
  id: string;
  /** One sentence, with what can be pressed in braces: "You run {a print studio in Leeds}." */
  text: string;
  /** What the person said that it comes from, and when. */
  from?: { quote: string; when?: string };
  /** It was worked out, and not said. */
  guess?: boolean;
  /** Ids of the facts a guess rests on. */
  because?: string[];
  /** Where it has been used: "Used in 3 answers". */
  used?: string;
};

/** Everything that goes with these: a guess falls when nothing it rests on is left. */
export function fallsWith(facts: Pick<MemoryFact, "id" | "guess" | "because">[], ids: string[]): string[] {
  const gone = new Set(ids);
  for (let more = true; more; ) {
    more = false;
    for (const f of facts)
      if (!gone.has(f.id) && f.guess && f.because?.length && f.because.every((b) => gone.has(b))) {
        gone.add(f.id);
        more = true;
      }
  }
  return facts.filter((f) => gone.has(f.id)).map((f) => f.id);
}

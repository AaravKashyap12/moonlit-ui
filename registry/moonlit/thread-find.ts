export type ThreadTurn = {
  id: string;
  /** What they asked, in their words. */
  asked: string;
  /** What came of it, in one line, for when the thread is folded: "Wrote the reminder". */
  short?: string;
  /** Its text, to look through. Not needed if the answer is a string. */
  text?: string;
  /** "14:02" */
  time?: string;
  /** "Monday". Said once, over the first of them. */
  day?: string;
};
/** What was found, with a few words either side. */
export type ThreadHit = { before: string; hit: string; after: string; asked: boolean };

/** Looks in the question first, and then in the answer. Capitals and accents make no difference. */
export function findIn(asked: string, answer: string, look: string): ThreadHit | null {
  const flat = (s: string) => [...s].map((c) => c.normalize("NFD")[0]!.toLowerCase().slice(0, 1)).join("");
  const want = flat(look.trim());
  if (!want) return null;
  for (const [text, own] of [
    [asked, true],
    [answer.replace(/\s+/g, " ").trim(), false],
  ] as const) {
    const chars = [...text];
    const at = flat(text).indexOf(want);
    if (at < 0) continue;
    const to = at + want.length;
    // from the start of a word, near enough to the front that what was found is in sight
    let from = own ? 0 : Math.max(0, at - 24);
    while (from > 0 && from < at && chars[from - 1] !== " ") from++;
    const rest = chars.slice(to).join("");
    const after = own || rest.length < 90 ? rest : `${rest.slice(0, rest.lastIndexOf(" ", 90))}…`;
    return { before: (from ? "…" : "") + chars.slice(from, at).join(""), hit: chars.slice(at, to).join(""), after, asked: own };
  }
  return null;
}

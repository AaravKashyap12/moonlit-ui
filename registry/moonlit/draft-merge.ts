export type DraftBlock = {
  id: string;
  /** A paragraph, or a heading if it begins "# ". */
  text: string;
  /** The person wrote or changed this, so nothing else may. */
  yours?: boolean;
  /** What it said before it was last changed, by either of them. */
  was?: string;
  /** What the AI would have put here instead. Empty: it would have taken it out. */
  offer?: string;
};

/**
 * Puts a new version over the old one without touching what the person wrote. Where it wanted to, the paragraph
 * keeps their words and carries its own as an offer.
 */
export function mergeDraft(now: DraftBlock[], next: { id: string; text: string }[]): DraftBlock[] {
  const old = new Map(now.map((b) => [b.id, b]));
  const out: DraftBlock[] = next.map((n) => {
    const b = old.get(n.id);
    if (!b) return { ...n, was: "" };
    if (b.yours) return n.text === b.text ? { ...b, offer: undefined } : { ...b, offer: n.text };
    return n.text === b.text ? { id: b.id, text: b.text } : { id: b.id, text: n.text, was: b.text };
  });
  // theirs, and not in the new version: it stays after whatever it used to follow
  now.forEach((b, i) => {
    if (!b.yours || next.some((n) => n.id === b.id)) return;
    const before = now.slice(0, i).findLast((x) => out.some((o) => o.id === x.id));
    out.splice(before ? out.findIndex((o) => o.id === before.id) + 1 : 0, 0, { ...b, offer: b.was ? "" : undefined });
  });
  return out;
}

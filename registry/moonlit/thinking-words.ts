export type Thought = { text: string; /** It gave this up. */ dropped?: boolean };

/** How a model says it was wrong, at the start of a sentence. */
export const TURN = /^(?:wait\b|hold on|actually,|no[,.]|hmm|but wait|on second thought|scratch that|that(?:’|')s (?:wrong|not right)|let me (?:reconsider|rethink|check that again))/i;

/** Splits reasoning into thoughts, and finds the ones it gave up: each stands just before a change of mind. */
export function readThoughts(text: string, turn: RegExp = TURN): Thought[] {
  const out: Thought[] = [];
  for (const paragraph of text.split(/\n\s*\n/)) {
    let held = "";
    for (const sentence of paragraph.match(/[^.!?…]+(?:[.!?…]+["”’)]*\s*|$)|[.!?…]+\s*/g) ?? []) {
      if (turn.test(sentence.trimStart())) {
        if (held.trim()) out.push({ text: held.trim() });
        if (out.length) out[out.length - 1]!.dropped = true;
        held = "";
      }
      held += sentence;
    }
    if (held.trim()) out.push({ text: held.trim() });
  }
  return out;
}

export type ContextPiece = {
  id: string;
  label: string;
  tokens: number;
  icon?: React.ReactNode;
  /** The person wants it kept, however old it gets. */
  kept?: boolean;
  /** Always there: the instructions. */
  fixed?: boolean;
};
export type ContextFit = {
  /** Already pushed out. */
  gone: string[];
  /** What the next message would push out. */
  leaving: string[];
  /** Tokens in use now, without what's gone. */
  used: number;
  /** What's kept is more than there's room for. */
  over: boolean;
};

/** What a model still has in mind: everything kept, then the newest of the rest. Pieces are given oldest first. */
export function fitContext(pieces: Pick<ContextPiece, "id" | "tokens" | "kept" | "fixed">[], limit: number, coming = 0): ContextFit {
  const loose = pieces.filter((p) => !p.kept && !p.fixed);
  const total = pieces.reduce((n, p) => n + p.tokens, 0);
  const push = (room: number) => {
    const out: string[] = [];
    let now = total;
    for (const p of loose) {
      if (now <= room) break;
      out.push(p.id);
      now -= p.tokens;
    }
    return { out, now };
  };
  const { out: gone, now: used } = push(limit);
  const next = push(limit - coming);
  return { gone, leaving: next.out.slice(gone.length), used, over: next.now > limit - coming };
}

export type ModelChoice = {
  id: string;
  name: string;
  /** What it's good for, in a few words. */
  note: string;
  /** What a million tokens cost, going in and coming out. */
  price: { in: number; out: number };
  /** Seconds before the first word. */
  first: number;
  /** Tokens it writes in a second after that. */
  speed: number;
  /** How many tokens it can hold at once. */
  room: number;
  /** How it has done at this: "Enough for 8 of your last 10 like this". */
  record?: string;
};
/** Tokens that go in, and about how many will come out. */
export type ModelAsk = { in: number; out: number };

export const costOf = (m: ModelChoice, ask: ModelAsk) => (m.price.in * ask.in + m.price.out * ask.out) / 1e6;
/** Seconds until it's all written. */
export const waitOf = (m: ModelChoice, ask: ModelAsk) => m.first + ask.out / m.speed;
/** How much of what's asked it can hold, from 0 to 1. */
export const holdsOf = (m: ModelChoice, ask: ModelAsk) => Math.min(1, m.room / Math.max(1, ask.in + ask.out));

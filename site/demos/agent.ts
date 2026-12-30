import type { RunStep } from "@/registry/moonlit/run";

/** What the AI parts' examples share: one studio, one late invoice, and an agent that behaves like one. */
export const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

export type Plan = Omit<RunStep, "state" | "spans" | "error" | "reason"> & {
  ms: number;
  /** Starts with the one before it. */
  beside?: boolean;
  /** Goes wrong this many times. With `rest` it tries again by itself. */
  fails?: number;
  rest?: number;
  error?: string;
  reason?: string;
  /** Needs a yes first. */
  asks?: boolean;
};

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RunProps, RunStep } from "@/registry/moonlit/run";
import { wait } from "./wait";

/** What an agent in an example is going to do, a step at a time. */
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

const NONE: RunStep[] = [];

/** Plays a plan as an agent would do it, so every state in an example is a real one. `given`: these steps are done already, and it was stopped after them. */
export function useAgent(plan: Plan[], given: RunStep[] = NONE) {
  const [steps, setSteps] = useState<RunStep[]>(() => plan.map((p) => given.find((g) => g.id === p.id) ?? ({ id: p.id, doing: p.doing, did: p.did, icon: p.icon, detail: p.detail, state: "next", spans: [] })));
  const [state, setState] = useState<RunProps["state"]>(given.length ? "stopped" : "working");
  const run = useRef(0);
  const tried = useRef<Record<string, number>>({});
  const stopping = useRef(false);
  const at = useRef(given.length);
  const reply = useRef<(yes: boolean) => void>(() => {});

  const change = useCallback((id: string, next: (s: RunStep) => Partial<RunStep>) => setSteps((all) => all.map((s) => (s.id === id ? { ...s, ...next(s) } : s))), []);
  const begin = useCallback((id: string, kind?: "asking" | "pause") => change(id, (s) => ({ spans: [...(s.spans ?? []), { from: Date.now(), kind }] })), [change]);
  const end = useCallback((id: string, kind?: "failed") => change(id, (s) => ({ spans: s.spans!.map((x, i, all) => (i === all.length - 1 ? { ...x, to: Date.now(), kind: kind ?? x.kind } : x)) })), [change]);

  const go = useCallback(
    async (from: number) => {
      const mine = ++run.current;
      const alive = () => run.current === mine;
      stopping.current = false;
      setState("working");
      const one = async (p: Plan): Promise<boolean> => {
        if (p.asks) {
          change(p.id, () => ({ state: "asking" }));
          begin(p.id, "asking");
          const yes = await new Promise<boolean>((done) => (reply.current = done));
          if (!alive()) return false;
          end(p.id);
          if (!yes) {
            change(p.id, () => ({ state: "skipped" }));
            return true;
          }
        }
        for (;;) {
          change(p.id, () => ({ state: "working", retryAt: undefined }));
          begin(p.id);
          const bad = (tried.current[p.id] ?? 0) < (p.fails ?? 0);
          await wait(bad ? Math.min(p.ms, 900) : p.ms);
          if (!alive()) return false;
          if (!bad) break;
          tried.current[p.id] = (tried.current[p.id] ?? 0) + 1;
          end(p.id, "failed");
          if (!p.rest) {
            change(p.id, () => ({ state: "failed", error: p.error, reason: p.reason }));
            setState("failed");
            return false;
          }
          const rest = p.rest;
          change(p.id, () => ({ error: p.error, retryAt: Date.now() + rest }));
          begin(p.id, "pause");
          await wait(rest);
          if (!alive()) return false;
          end(p.id);
        }
        end(p.id);
        change(p.id, () => ({ state: "done", note: p.note }));
        return true;
      };
      for (let i = from; i < plan.length; ) {
        const group = [plan[i]!];
        while (plan[i + group.length]?.beside) group.push(plan[i + group.length]!);
        const ok = (await Promise.all(group.map(one))).every(Boolean);
        if (!alive() || !ok) return;
        i += group.length;
        if (stopping.current && i < plan.length) {
          at.current = i;
          return setState("stopped");
        }
      }
      setState("done");
    },
    [plan, change, begin, end],
  );
  useEffect(() => {
    const t = given.length ? undefined : setTimeout(() => void go(0), 60);
    return () => {
      clearTimeout(t);
      run.current++;
    };
  }, [go, given]);

  const place = (s: RunStep) => plan.findIndex((p) => p.id === s.id);
  const agent = {
    steps,
    state,
    onStop: () => {
      stopping.current = true;
      setState("stopping");
    },
    onCarryOn: () => void go(at.current),
    onRetry: (s: RunStep) => void go(place(s)),
    onSkip: (s: RunStep) => {
      change(s.id, () => ({ state: "skipped" }));
      void go(place(s) + 1);
    },
  };
  return { agent, answer: (yes: boolean) => reply.current(yes) };
}

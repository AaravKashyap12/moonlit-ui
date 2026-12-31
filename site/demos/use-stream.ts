"use client";

import { useEffect, useRef, useState } from "react";
import type { AnswerPart, AnswerProps } from "@/registry/moonlit/answer";

/** Breaks a reply into the uneven pieces a model sends. */
function chunks(parts: AnswerPart[]) {
  let a = 7;
  const rand = () => (a = (a * 16807) % 2147483647) / 2147483647;
  return parts.flatMap((p, part) => {
    const out: { part: number; text: string }[] = [];
    for (let i = 0; i < p.text.length; ) {
      const n = 1 + Math.floor(rand() * 9);
      out.push({ part, text: p.text.slice(i, i + n) });
      i += n;
    }
    return out;
  });
}

/** Sends a reply as a model would: in bursts, with holes between, and breaking off once if asked to. `given`: this many of its parts are there already, and it was stopped after them. */
export function useStream(parts: AnswerPart[], { breaksAt, delay = 34, wait = 900, given = 0 }: { breaksAt?: number; delay?: number; wait?: number; given?: number } = {}) {
  const [got, setGot] = useState<AnswerPart[]>(() => parts.slice(0, given));
  const [state, setState] = useState<NonNullable<AnswerProps["state"]>>(given ? "stopped" : "writing");
  const list = useRef(chunks(parts));
  const at = useRef(given ? list.current.filter((c) => c.part < given).length : 0);
  const broke = useRef(false);
  useEffect(() => {
    if (state !== "writing") return;
    let timer = 0;
    const next = () => {
      const all = list.current;
      if (at.current >= all.length) return setState("done");
      if (breaksAt && !broke.current && at.current >= breaksAt) {
        broke.current = true;
        return setState("failed");
      }
      const come = all.slice(at.current, at.current + (at.current % 17 === 0 ? 6 : 1));
      at.current += come.length;
      setGot((was) => {
        const now = [...was];
        for (const c of come) now[c.part] = { ...parts[c.part]!, text: (now[c.part]?.text ?? "") + c.text };
        return now;
      });
      timer = window.setTimeout(next, at.current % 23 === 0 ? 420 : delay);
    };
    timer = window.setTimeout(next, at.current ? 200 : wait);
    return () => clearTimeout(timer);
  }, [state, parts, breaksAt, delay, wait]);
  return { parts: got, state, onStop: () => setState("stopped"), onCarryOn: () => setState("writing"), onRetry: () => setState("writing") };
}

"use client";

import { DirectionProvider } from "@base-ui/react/direction-provider";
import { useEffect, useState } from "react";
import { Thinking } from "@/registry/moonlit/thinking";
import type { Demo } from "./types";
import { part } from "@/site/parts/thinking";

const REASONING = `Three invoices have no payment against them: 2039, 2044 and 2047. The question is which to chase first.

The oldest debt should come first, so I’ll sort by the date each was sent. That puts 2044 at the top.

Wait, the date it was sent isn’t the date it was due. 2044 had thirty days and 2039 had fourteen, so 2039 is the later of the two by more than two weeks.

So it’s Halden Press, for £4,800. A firm email to their accounts address would be the usual next step.

Actually, the call notes say those emails go to a shared inbox nobody owns, and that a phone call got the August invoice paid in two days. Ringing is better.

The other two are only a few days over. A short reminder will do for those.`;
const STRAIGHT = "Spring list, 600 copies at 32 pages, is 19,200 pages. At eight pages a sheet that’s 2,400 sheets.\n\nWith five in a hundred for waste, 2,520. Paper comes in reams of 500, so six reams.";
const ARABIC = "الفاتورة 2044 هي الأقدم، فلنبدأ بها.\n\nلحظة، تاريخ الإرسال ليس تاريخ الاستحقاق. الفاتورة 2039 متأخرة أكثر.\n\nإذن دار هالدن أولًا.";

/** Hands the reasoning over a few letters at a time, as a model would. */
function useThought(text: string, speed = 26) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (n >= text.length) return;
    // it hesitates before a change of mind
    const pause = /\n\n$/.test(text.slice(0, n)) ? 500 : speed;
    const t = window.setTimeout(() => setN((v) => Math.min(text.length, v + 4)), pause);
    return () => clearTimeout(t);
  }, [n, text, speed]);
  return { text: text.slice(0, n), state: n >= text.length ? ("done" as const) : ("thinking" as const) };
}
function Live({ open }: { open?: boolean }) {
  return <Thinking {...useThought(REASONING)} defaultOpen={open} />;
}

function State({ state }: { state: string }) {
  switch (state) {
    case "watching":
      return <Live open />;
    case "done":
      return <Thinking text={REASONING} ms={14_200} />;
    case "open":
      return <Thinking text={REASONING} ms={14_200} defaultOpen />;
    case "straight":
      return <Thinking text={STRAIGHT} ms={3_100} defaultOpen />;
    case "rtl":
      return (
        <DirectionProvider direction="rtl">
          <div dir="rtl" lang="ar">
            <Thinking text={ARABIC} ms={6_000} defaultOpen turn={/^لحظة/} words={{ done: (s, n) => `فكّر ${s} ث، وغيّر رأيه ${n}` }} />
          </div>
        </DirectionProvider>
      );
    default:
      return <Live />;
  }
}
function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto w-full max-w-[580px]">
      <State key={state} state={state} />
    </div>
  );
}

const SHORT = [{ text: "The oldest debt comes first, so 2044." }, { text: "Wait, 2039 was due sooner." }, { text: "Halden Press, then." }];
/** Tile: it thinks, changes its mind, and what it said steps aside. */
function Tile({ run }: { run: number }) {
  const [n, setN] = useState(3);
  useEffect(() => {
    if (!run) return;
    setN(1);
    const t = [window.setTimeout(() => setN(2), 900), window.setTimeout(() => setN(3), 2000)];
    return () => t.forEach(clearTimeout);
  }, [run]);
  return (
    <div className="h-[142px] w-[262px]">
      <Thinking open state={n < 3 ? "thinking" : "done"} ms={6000} thoughts={SHORT.slice(0, n).map((t, i) => ({ ...t, dropped: i === 0 && n > 1 }))} words={{ done: () => "Thought for 6 s" }} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };

"use client";

import { DirectionProvider } from "@base-ui/react/direction-provider";
import { BookOpen, Folder, PenLine } from "lucide-react";
import { useEffect, useState } from "react";
import { Rewind, type RewindEvent } from "@/registry/moonlit/rewind";
import { wait } from "./agent";
import type { Demo } from "./types";
import { part } from "@/site/parts/rewind";

const T = Date.UTC(2026, 11, 30, 14, 0);
const min = (n: number) => T + n * 60_000;
const AGENTS = [
  { id: "files", name: "Filing", icon: <Folder /> },
  { id: "books", name: "Bookkeeping", icon: <BookOpen /> },
  { id: "letters", name: "Letters", icon: <PenLine /> },
];
const EVENTS: RewindEvent[] = [
  { id: "read", agent: "files", label: "Read 214 files", at: min(0), to: min(4), can: "none" },
  { id: "rename", agent: "files", label: "Renamed 38 invoices", at: min(5), to: min(8), can: "undo" },
  { id: "match", agent: "books", label: "Matched them to payments", at: min(8.5), to: min(12), can: "none" },
  { id: "paid", agent: "books", label: "Marked nine invoices as paid", at: min(12.5), to: min(14), can: "undo" },
  { id: "drafts", agent: "letters", label: "Wrote three reminders", at: min(14.5), to: min(18), can: "undo" },
  { id: "share", agent: "files", label: "Shared the ledger with Ines", at: min(17), to: min(18.5), can: "mark", leaves: "Ines has already opened the ledger" },
  { id: "send", agent: "letters", label: "Emailed Halden Press", at: min(19.5), can: "never", leaves: "It was delivered at 14:19" },
  { id: "move", agent: "files", label: "Moved 26 files to Archive", at: min(20.5), to: min(23), can: "undo" },
];

function Work({ at }: { at?: number }) {
  return <Rewind timeZone="UTC" agents={AGENTS} events={EVENTS} defaultAt={at} onRewind={() => wait(1200)} />;
}
function State({ state }: { state: string }) {
  switch (state) {
    case "back":
      return <Work at={min(14.5)} />;
    case "one":
      return <Rewind timeZone="UTC" agents={AGENTS.slice(0, 1)} events={EVENTS.filter((e) => e.agent === "files")} defaultAt={min(17)} onRewind={() => wait(1200)} />;
    case "long":
      return (
        <Rewind
          timeZone="UTC"
          agents={[{ id: "a", name: "Contracts and correspondence for the shared services team" }, { id: "b", name: "Filing", icon: <Folder /> }]}
          events={Array.from({ length: 24 }, (_, i): RewindEvent => ({ id: `${i}`, agent: i % 3 ? "a" : "b", label: i % 5 ? `Rewrote clause ${i + 1} of the framework agreement for 2027, and every place in the other documents that refers to it` : "Sent Pneumonoultramicroscopicsilicovolcanoconiosis_final_v2.pdf to forty-one people", at: min(i * 2), to: i % 5 ? min(i * 2 + 1.4) : undefined, can: i % 5 ? "undo" : "never", leaves: i % 5 ? undefined : "Thirty-eight have opened it" }))}
          defaultAt={min(30)}
          onRewind={() => wait(900)}
        />
      );
    case "rtl":
      return (
        <DirectionProvider direction="rtl">
          <div dir="rtl" lang="ar">
            <Rewind
              timeZone="UTC"
              agents={[{ id: "files", name: "الملفات", icon: <Folder /> }, { id: "letters", name: "الرسائل", icon: <PenLine /> }]}
              events={[
                { id: "a", agent: "files", label: "أعاد تسمية 38 ملفًا", at: min(0), to: min(5), can: "undo" },
                { id: "b", agent: "letters", label: "أرسل رسالة إلى دار هالدن", at: min(8), can: "never", leaves: "وصلت الرسالة" },
                { id: "c", agent: "files", label: "نقل 26 ملفًا", at: min(10), to: min(14), can: "undo" },
              ]}
              defaultAt={min(8)}
              onRewind={() => wait(900)}
              words={{ undone: (n) => `يُعاد، ${n}`, stays: (n) => `لا يمكن التراجع عنه، ${n}`, go: (t) => `العودة إلى ${t}`, cancel: "اتركه" }}
            />
          </div>
        </DirectionProvider>
      );
    default:
      return <Work />;
  }
}
function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto w-full max-w-[620px]">
      <State key={state} state={state} />
    </div>
  );
}

/** Tile: the line is pulled back, and what can be put back lets go. */
function Tile({ run }: { run: number }) {
  const [at, setAt] = useState(94);
  useEffect(() => {
    if (!run) return;
    const t = [window.setTimeout(() => setAt(74), 150), window.setTimeout(() => setAt(38), 800), window.setTimeout(() => setAt(94), 2400)];
    return () => t.forEach(clearTimeout);
  }, [run]);
  const lanes: [number, number, RewindEvent["can"]][][] = [[[4, 22, "none"], [42, 20, "undo"], [78, 12, "undo"]], [[14, 24, "undo"], [66, 0, "never"]], [[30, 8, "undo"], [52, 26, "undo"]]];
  return (
    <div className="moon-rewind w-[256px] px-4 pt-9 pb-4">
      <div className="moon-rewind-field">
        {lanes.map((lane, i) => (
          <div key={i} className="moon-rewind-lane !h-[26px]">
            {lane.map(([x, w, can]) => (
              <i key={x} data-can={can} data-after={x >= at || undefined} style={{ insetInlineStart: `${x}%`, width: w ? `${w}%` : undefined }} />
            ))}
          </div>
        ))}
        <div className="moon-rewind-past" style={{ insetInlineStart: `${at}%` }} />
        <div className="moon-rewind-line" style={{ insetInlineStart: `${at}%` }}>
          <span>{at === 94 ? "Now" : at === 74 ? "14:16" : "14:08"}</span>
        </div>
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };

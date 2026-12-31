"use client";

import { DirectionProvider } from "@base-ui/react/direction-provider";
import { useEffect, useState } from "react";
import { UsageLine, type UsageChange } from "@/registry/moonlit/usage-line";
import type { Demo } from "./types";
import { part } from "@/site/parts/usage-line";

/* A studio's week. It starts again on Monday at 9 in the morning. */
const at = (day: number, hour = 9) => new Date(2026, 11, 28 + day, hour);
const WEEK = { title: "This week", from: at(0), until: at(7), limit: 2000 };
const SO = [
  { at: at(0), used: 0 },
  { at: at(0, 18), used: 210 },
  { at: at(1, 9), used: 262 },
  { at: at(1, 18), used: 590 },
  { at: at(2, 9), used: 668 },
  { at: at(2, 17), used: 1020 },
];
const CHANGES: UsageChange[] = [
  { id: "inbox", label: "Look at the inbox hourly, not every 5 minutes", saves: 0.3 },
  { id: "quick", label: "Tidy notes with the quick model", saves: 0.26 },
  { id: "pictures", label: "Make pictures at half the size", saves: 0.12 },
];
function State({ state }: { state: string }) {
  switch (state) {
    case "lasts":
      return <UsageLine {...WEEK} now={at(2, 17)} used={1020} so={SO} daily={400} changes={CHANGES} defaultOn={["inbox", "quick"]} />;
    case "gone":
      return <UsageLine {...WEEK} now={at(4, 15)} used={2000} so={[...SO, { at: at(3, 18), used: 1500 }]} changes={CHANGES} />;
    case "plain":
      return <UsageLine {...WEEK} now={at(2, 17)} used={1020} so={SO} daily={400} />;
    case "new":
      return <UsageLine {...WEEK} now={at(0)} used={0} changes={CHANGES} />;
    case "long":
      return <UsageLine {...WEEK} title="Everything the studio at Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogoch has asked of it since Monday" now={at(3, 9)} used={1600} daily={700} changes={[...CHANGES, { id: "x", label: "Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogoch letters only once they’ve all been signed", saves: 0.4 }]} />;
    case "rtl":
      return (
        <DirectionProvider direction="rtl">
          <div dir="rtl" lang="ar">
            <UsageLine
              {...WEEK}
              title="هذا الأسبوع"
              now={at(2, 17)}
              used={1020}
              so={SO}
              daily={400}
              changes={[{ id: "inbox", label: "افحص البريد كل ساعة", saves: 0.3 }]}
              words={{ used: (p) => `استُخدم ${Math.round(p * 100)}%`, ends: () => "ينفد قبل نهاية الأسبوع", lasts: () => "يكفي حتى نهاية الأسبوع", without: () => "بدونه", limit: "الحد", changes: "ما الذي يجعله يكفي", more: () => "وقت أطول", enough: "يكفي", day: (d) => d.toLocaleDateString("ar", { weekday: "short" }), when: (d) => d.toLocaleDateString("ar", { weekday: "long" }) }}
            />
          </div>
        </DirectionProvider>
      );
    default:
      return <UsageLine {...WEEK} now={at(2, 17)} used={1020} so={SO} daily={400} changes={CHANGES} />;
  }
}
function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto w-full max-w-[480px]">
      <State key={state} state={state} />
    </div>
  );
}

/** Tile: one change goes on, and the end moves out to where it starts again. */
function Tile({ run }: { run: number }) {
  const [on, setOn] = useState<string[]>([]);
  useEffect(() => {
    if (!run) return;
    setOn([]);
    const t = [500, 1300].map((ms, i) => window.setTimeout(() => setOn(i ? ["inbox", "quick"] : ["inbox"]), ms));
    return () => t.forEach(clearTimeout);
  }, [run]);
  return (
    <div className="w-[240px] [&_.moon-usage-changes]:hidden [&_.moon-usage-say]:hidden [&_.moon-usage]:!bg-transparent [&_.moon-usage]:!shadow-none [&_header]:hidden">
      <UsageLine {...WEEK} now={at(2, 17)} used={1020} so={SO} daily={400} changes={CHANGES} on={on} words={{ day: (d) => d.toLocaleDateString("en-GB", { weekday: "narrow" }) }} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };

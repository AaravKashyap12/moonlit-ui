"use client";

import { DirectionProvider } from "@base-ui/react/direction-provider";
import { FileText } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ArtifactPane, mergeDraft, type ArtifactPaneProps, type DraftBlock } from "@/registry/moonlit/artifact-pane";
import { Button } from "@/registry/moonlit/button";
import { wait } from "./agent";
import type { Demo } from "./types";
import { part } from "@/site/parts/artifact";

/* The same letter, written three ways. Whatever is asked for, the next one comes back. */
const VERSIONS: DraftBlock[][] = [
  [
    { id: "title", text: "# The spring list, and one invoice" },
    { id: "thanks", text: "Thank you for the proofs. They look very good, and the cover is better than any of us expected." },
    { id: "invoice", text: "Invoice 2039, for £4,800, was due on 9 December. Could you tell me when we might expect it?" },
    { id: "next", text: "We can start printing on Monday 4 January, and have the first copies with you by the Friday." },
  ],
  [
    { id: "title", text: "# The spring list, and one invoice" },
    { id: "thanks", text: "Thank you for the proofs. Everyone here has stopped to look at the cover, and we’re proud to be printing it." },
    { id: "invoice", text: "Invoice 2039, for £4,800, seems to have slipped past us both. Would you mind looking into it this week?" },
    { id: "next", text: "We’d love to start on Monday 4 January, and have the first copies with you by the Friday." },
  ],
  [
    { id: "title", text: "# Before we print the spring list" },
    { id: "thanks", text: "The proofs are fine." },
    { id: "invoice", text: "Invoice 2039, for £4,800, is three weeks late. We need it paid before we go to press." },
    { id: "next", text: "If it arrives by Friday, we can start on Monday 4 January." },
  ],
];
const MINE = "Invoice 2039 is still open, Ines, and I’d rather ring than write about it. Is Thursday any good?";
const withMine: DraftBlock[] = VERSIONS[0]!.map((b) => (b.id === "invoice" ? { ...b, text: MINE, was: b.text, yours: true } : b));

type LetterProps = { start: DraftBlock[]; held?: boolean; title?: string; versions?: DraftBlock[][]; open?: string } & Pick<ArtifactPaneProps, "words">;
function Letter({ start, held, title = "Letter to Halden Press", versions = VERSIONS, open = "Open the letter", words }: LetterProps) {
  const [blocks, setBlocks] = useState(start);
  const [shut, setShut] = useState(false);
  const [busy, setBusy] = useState(!!held);
  const turn = useRef(0);
  const now = useRef(blocks);
  now.current = blocks;
  if (shut)
    return (
      <div className="flex min-h-[200px] items-center justify-center">
        <Button autoFocus variant="secondary" onClick={() => setShut(false)}>
          <FileText aria-hidden />
          {open}
        </Button>
      </div>
    );
  return (
    <ArtifactPane
      title={title}
      words={words}
      blocks={blocks}
      onChange={setBlocks}
      busy={busy}
      onClose={() => setShut(true)}
      onAsk={async () => {
        setBusy(true);
        await wait(1100);
        turn.current = (turn.current % (versions.length - 1)) + 1;
        setBlocks(mergeDraft(now.current, versions[turn.current]!));
        setBusy(false);
      }}
    />
  );
}

function State({ state }: { state: string }) {
  switch (state) {
    case "yours":
      return <Letter start={withMine} />;
    case "offer":
      return <Letter start={mergeDraft(withMine, VERSIONS[1]!)} />;
    case "busy":
      return <Letter start={withMine} held />;
    case "long":
      return (
        <Letter
          start={[
            { id: "a", text: "# Minutes of the meeting about the framework agreement for 2027, held at the studio on the thirtieth of December" },
            { id: "b", text: "Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogoch-and-everything-after-it-in-one-word-without-a-space", yours: true, offer: "The place was discussed at length, and nobody could say it." },
            ...Array.from({ length: 5 }, (_, i): DraftBlock => ({ id: `${i}`, text: "It was agreed that every job from 1 January is covered by the agreement, and that no new orders can be opened for a team that hasn’t returned a signed copy.", yours: i === 2 })),
          ]}
        />
      );
    case "rtl":
      return (
        <DirectionProvider direction="rtl">
          <div dir="rtl" lang="ar">
            <Letter
              title="رسالة إلى دار هالدن"
              open="افتح الرسالة"
              versions={[
                [],
                [
                  { id: "a", text: "# قائمة الربيع" },
                  { id: "b", text: "البروفات ممتازة، ونحن فخورون بطباعة الغلاف." },
                  { id: "c", text: "هل يمكنك مراجعة الفاتورة 2039 هذا الأسبوع؟" },
                ],
              ]}
              start={[
                { id: "a", text: "# قائمة الربيع" },
                { id: "b", text: "شكرًا على البروفات، الغلاف جميل جدًا." },
                { id: "c", text: "الفاتورة 2039 ما زالت مفتوحة، هل أتصل بك يوم الخميس؟", yours: true, offer: "هل يمكنك مراجعة الفاتورة 2039 هذا الأسبوع؟" },
              ]}
              words={{ hint: "اضغط فقرة لتكتب فيها", yours: "لك", mine: () => "فقرة واحدة لك", offer: "كان سيكتب", take: "خذها", keep: "أبقِ كلماتي", ask: "اطلب تغييرًا", count: (n) => `${n} كلمة` }}
            />
          </div>
        </DirectionProvider>
      );
    default:
      return <Letter start={VERSIONS[0]!} />;
  }
}
function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto w-full max-w-[560px]">
      <State key={state} state={state} />
    </div>
  );
}

/** Tile: it's written again, and the paragraph with the line down its side stays as it was. */
function Tile({ run }: { run: number }) {
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (run) setAt((n) => (n + 1) % 2);
  }, [run]);
  const line = (key: string, text: string, yours = false) => (
    <div key={key} className="moon-artifact-block !py-[5px]" data-yours={yours || undefined}>
      <span className={yours ? undefined : "animate-[moon-artifact-come_520ms_var(--moon-ease-quiet)] motion-reduce:animate-none"}>{text}</span>
    </div>
  );
  return (
    <div className="moon-artifact w-[256px]">
      <div className="moon-artifact-page !px-7 !py-3 !text-[13.5px]/[20px]">
        {line(`a${at}`, at ? "We’re proud to print it." : "Thank you for the proofs.")}
        {line("mine", "I’d rather ring. Thursday?", true)}
        {line(`b${at}`, at ? "We’d love to start on Monday." : "We can start on Monday.")}
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };

"use client";

import { DirectionProvider } from "@base-ui/react/direction-provider";
import { Code, Globe, Hourglass, Image as ImageIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { PromptBox, type PromptBoxProps, type PromptMessage } from "@/registry/moonlit/prompt-box";
import { wait } from "./agent";
import type { Demo } from "./types";
import { part } from "@/site/parts/prompt";

const TOOLS: PromptBoxProps["tools"] = [
  { id: "search", label: "Search", icon: <Globe />, cues: ["search", "look up", "online", "the web", "reviews", "latest", "today", "news", "this week", "right now", /https?:\/\/\S+/] },
  { id: "think", label: "Think", icon: <Hourglass />, cues: ["carefully", "step by step", "compare", "prove", "why"] },
  { id: "code", label: "Code", icon: <Code />, cues: ["code", "function", "script", "query", "regex", "bug"] },
  { id: "draw", label: "Draw", icon: <ImageIcon />, cues: ["draw", "sketch", "picture", "poster", "diagram"] },
];
const MODELS = [
  { id: "quick", label: "Quick", note: "Everyday questions" },
  { id: "careful", label: "Careful", note: "Slower, for hard ones" },
  { id: "small", label: "On this computer", note: "Nothing leaves it" },
];
const file = (name: string, type: string, size: number) => new File([new Uint8Array(size)], name, { type });

function Ask({ children, ...props }: Partial<PromptBoxProps> & { children?: React.ReactNode }) {
  const [sent, setSent] = useState<PromptMessage | null>(null);
  const on = (id: string) => TOOLS!.find((t) => t.id === id)!.label;
  return (
    <>
      <PromptBox
        tools={TOOLS}
        models={MODELS}
        onSend={async (m) => {
          await wait(350);
          setSent(m);
        }}
        {...props}
      />
      <p aria-live="polite" className="mt-3 min-h-[18px] px-3 text-[12.5px]/[18px] text-muted-foreground">
        {sent ? `Sent to ${MODELS.find((m) => m.id === sent.model)?.label}${sent.tools.length ? `, with ${sent.tools.map(on).join(" and ")}` : ""}.` : children}
      </p>
    </>
  );
}

function Busy() {
  const [busy, setBusy] = useState(true);
  return (
    <Ask busy={busy} onStop={() => setBusy(false)}>
      {busy ? "Writing an answer." : "Stopped."}
    </Ask>
  );
}
function Fails() {
  const tries = useRef(0);
  return (
    <Ask
      defaultValue="Compare the two quotes for the spring list"
      onSend={async () => {
        await wait(500);
        if (!tries.current++) throw new Error("There’s no connection. Nothing you wrote is lost.");
      }}
    />
  );
}

function State({ state }: { state: string }) {
  switch (state) {
    case "lit":
      return <Ask defaultValue="Compare the exchange rate today with the one on invoice 2039, and write a query for the rest">Point at a switch to see which words are its own.</Ask>;
    case "files":
      return <Ask defaultValue="Which of these is the final cover?" defaultFiles={[file("cover-final.pdf", "application/pdf", 2_400_000), file("cover-final-2.png", "image/png", 860_000), file("notes-from-the-meeting-about-the-spring-list-cover.txt", "text/plain", 4_200)]} />;
    case "busy":
      return <Busy />;
    case "failed":
      return <Fails />;
    case "long":
      return <Ask defaultValue={Array.from({ length: 7 }, (_, i) => `${i + 1}. Read the notes on job ${1180 + i} carefully and say what is still missing before it can go to the printer this week.`).join("\n")} />;
    case "rtl":
      return (
        <DirectionProvider direction="rtl">
          <div dir="rtl" lang="ar">
            <Ask defaultValue="ما هي آخر الأخبار اليوم؟" tools={[{ id: "search", label: "بحث", icon: <Globe />, cues: ["اليوم"] }, { id: "think", label: "تفكير", icon: <Hourglass /> }]} models={[{ id: "quick", label: "سريع" }]} />
          </div>
        </DirectionProvider>
      );
    default:
      return <Ask>Try “what’s the latest on paper prices” or “draw a poster”.</Ask>;
  }
}
function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto w-full max-w-[560px]">
      <State key={state} state={state} />
    </div>
  );
}

const LINES = ["What’s the latest on paper prices?", "Draw a poster for the spring list", "Compare these two quotes"];
/** Tile: a question is typed, and the switch it needs comes on at the word. */
function Tile({ run }: { run: number }) {
  const [text, setText] = useState(LINES[0]!);
  useEffect(() => {
    if (!run) return;
    const line = LINES[run % LINES.length]!;
    let n = 0;
    setText("");
    const t = window.setInterval(() => {
      setText(line.slice(0, ++n));
      if (n >= line.length) clearInterval(t);
    }, 34);
    return () => clearInterval(t);
  }, [run]);
  return (
    <div className="h-[106px] w-[262px]">
      <div className="w-[375px] origin-top-left scale-[0.7]">
        <PromptBox value={text} tools={[TOOLS![0]!, TOOLS![3]!, TOOLS![1]!]} onSend={() => {}} />
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };

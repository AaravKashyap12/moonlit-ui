"use client";

import { DirectionProvider } from "@base-ui/react/direction-provider";
import { useEffect, useRef, useState } from "react";
import { useMicrophone } from "@/registry/moonlit/use-microphone";
import { Voice, type VoiceWord } from "@/registry/moonlit/voice";
import type { Demo } from "./types";
import { part } from "@/site/parts/voice";

/* No microphone here: a voice is drawn for each word, always the same one for the same word. */
function sound(text: string, seed = 0): number[] {
  let a = [...text].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261 + seed) >>> 0;
  const rand = () => ((a = (Math.imul(a, 48271) + 11) >>> 0) % 1000) / 1000;
  const n = Math.max(4, Math.round(text.length * 1.9));
  return Array.from({ length: n }, (_, i) => Math.sin(((i + 0.6) / n) * Math.PI) ** 0.6 * (0.3 + rand() * 0.7));
}
const word = (text: string, sure = 0.95): VoiceWord => ({ text, sure, levels: sound(text) });
const HEARD = "Ask Holden Press when they’ll pay invoice 2039, and be polite about it".split(" ").map((w) => word(w, w === "Holden" ? 0.41 : 0.95));
const REPLY = "I’ve asked them. If there’s nothing by Friday I’ll ring instead.".split(" ").map((w) => word(w));

type State_ = React.ComponentProps<typeof Voice>["state"];
function Talk({ start = "idle", heard = [] }: { start?: State_; heard?: VoiceWord[] }) {
  const [state, setState] = useState<State_>(start);
  const [words, setWords] = useState(heard);
  const [live, setLive] = useState<number[]>([]);
  const [at, setAt] = useState(-1);
  const timer = useRef(0);
  const stop = () => clearInterval(timer.current);
  useEffect(() => stop, []);

  /** Someone speaks: sound first, and each word a moment after its own sound. */
  const listen = (list: VoiceWord[], heardOne: (w: VoiceWord) => void, over: () => void) => {
    stop();
    setState("listening");
    setLive([]);
    const flow = list.flatMap((w, i) => [...w.levels.map((l) => ({ l, end: -1 })), { l: 0.03, end: i }, { l: 0.02, end: -1 }]);
    let n = 0;
    let done = 0;
    timer.current = window.setInterval(() => {
      if (n >= flow.length + 9) {
        stop();
        setLive([]);
        return over();
      }
      n++;
      // it's understood about a third of a second after it's said
      const ready = flow.slice(0, Math.max(0, n - 8)).reduce((m, f) => Math.max(m, f.end + 1), 0);
      while (done < ready) heardOne(list[done++]!);
      const from = done ? flow.findIndex((f) => f.end === done - 1) + 1 : 0;
      setLive(flow.slice(from, n).map((f) => f.l));
    }, 42);
  };
  const talk = () => {
    setWords([]);
    listen(HEARD, (w) => setWords((all) => [...all, w]), () => setState("done"));
  };
  const reply = () => {
    stop();
    setWords(REPLY);
    setState("speaking");
    let i = 0;
    setAt(0);
    timer.current = window.setInterval(() => {
      if (++i >= REPLY.length) {
        stop();
        setAt(-1);
        setWords([]);
        return setState("idle");
      }
      setAt(i);
    }, 330);
  };
  useEffect(() => {
    if (start === "listening") talk();
    if (start === "speaking") reply();
    // once, for the state it starts in
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <Voice
      state={state}
      words={words}
      live={live}
      at={at}
      onStart={talk}
      onStop={() => {
        stop();
        setLive([]);
        setState(state === "speaking" ? "idle" : "done");
        if (state === "speaking") setWords([]);
      }}
      onAgain={(from, to) => {
        // said more clearly this time
        const better = words.slice(from, to + 1).map((w) => ({ ...word(w.text.replace("Holden", "Halden"), 0.97), levels: sound(w.text, 5) }));
        listen(better, () => {}, () => {
          setWords((all) => [...all.slice(0, from), ...better, ...all.slice(to + 1)]);
          setState("done");
        });
      }}
      onSend={reply}
    />
  );
}

/** A real microphone: only how loud it is. Nothing is recorded, sent or made out. */
function Own() {
  const mic = useMicrophone();
  const [on, setOn] = useState(false);
  return (
    <>
      <Voice
        state={on && !mic.error ? "listening" : "idle"}
        words={[]}
        live={on ? mic.levels : []}
        labels={{ idle: "Press, and speak" }}
        onStart={() => (setOn(true), void mic.start())}
        onStop={() => (setOn(false), mic.stop())}
      />
      <p role="status" className="mt-3 px-3 text-[12.5px]/[18px] text-muted-foreground">
        {mic.error ? "The microphone isn’t allowed, or there isn’t one." : "It shows how loud you are. Nothing is kept or sent."}
      </p>
    </>
  );
}

function State({ state }: { state: string }) {
  switch (state) {
    case "mic":
      return <Own />;
    case "listening":
      return <Talk start="listening" />;
    case "done":
      return <Talk start="done" heard={HEARD} />;
    case "speaking":
      return <Talk start="speaking" />;
    case "long":
      return <Talk start="done" heard={`Go through every contract we signed between 2019 and 2024 and tell me which of them say anything about interest on a late payment, and look at Donaudampfschifffahrtsgesellschaftskapitän as well while you’re there, because I think that one is different`.split(" ").map((w) => word(w, w === "interest" ? 0.5 : 0.9))} />;
    case "rtl":
      return (
        <DirectionProvider direction="rtl">
          <div dir="rtl" lang="ar">
            <Voice state="done" words={"اسأل دار هالدن متى ستدفع الفاتورة".split(" ").map((w, i) => word(w, i === 2 ? 0.4 : 0.9))} onAgain={() => {}} onSend={() => {}} labels={{ send: "أرسل", unsure: () => "كلمة غير واضحة. اضغط عليها لتقولها مرة أخرى" }} />
          </div>
        </DirectionProvider>
      );
    default:
      return <Talk />;
  }
}
function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto w-full max-w-[540px]">
      <State key={state} state={state} />
    </div>
  );
}

const SMALL = "Ask Halden about 2039".split(" ").map((w) => word(w));
/** Tile: the words are spoken, each one lighting as it's said. */
function Tile({ run }: { run: number }) {
  const [at, setAt] = useState(-1);
  useEffect(() => {
    if (!run) return;
    let i = 0;
    setAt(0);
    const t = window.setInterval(() => {
      if (++i > SMALL.length) {
        clearInterval(t);
        setAt(-1);
      } else setAt(i);
    }, 380);
    return () => clearInterval(t);
  }, [run]);
  return <div className="w-[262px] [&_.moon-voice-foot]:hidden [&_.moon-voice-line]:!min-h-0">{<Voice state={at < 0 ? "done" : "speaking"} at={at} words={SMALL} />}</div>;
}

export const demo: Demo = { part, Proof, Tile };

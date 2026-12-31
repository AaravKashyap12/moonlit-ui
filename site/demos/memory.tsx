"use client";

import { DirectionProvider } from "@base-ui/react/direction-provider";
import { useEffect, useState } from "react";
import { Memory, type MemoryFact, type MemoryProps } from "@/registry/moonlit/memory";
import type { Demo } from "./types";
import { part } from "@/site/parts/memory";

const FACTS: MemoryFact[] = [
  { id: "studio", text: "You run {a print studio in Leeds} with two other people.", from: { quote: "There are three of us, and the studio’s in Leeds, by the canal.", when: "4 November" }, used: "Used in 14 answers" },
  { id: "halden", text: "Your largest client is {Halden Press, who pay late}.", from: { quote: "Halden are nearly half our work. Shame they never pay on time.", when: "11 November" }, used: "Used in 6 answers" },
  { id: "short", text: "You like {short replies with the answer first}.", from: { quote: "Shorter please. Start with the answer.", when: "4 November" }, used: "Used in every answer" },
  { id: "worry", text: "You’re probably {worried about money this winter}.", guess: true, because: ["halden"] },
  { id: "fridays", text: "It thinks you {don’t work on Fridays}.", guess: true, because: ["calendar"] },
  { id: "calendar", text: "Your calendar is {empty from Friday to Sunday}.", from: { quote: "You can look at my calendar.", when: "20 November" } },
];

function You({ start = FACTS, held, words }: { start?: MemoryFact[]; held?: string } & Pick<MemoryProps, "words">) {
  const [facts, setFacts] = useState(start);
  return (
    <Memory
      facts={facts}
      defaultHeld={held}
      words={words}
      onForget={(ids) => setFacts((all) => all.filter((f) => !ids.includes(f.id)))}
      onConfirm={(id) => setFacts((all) => all.map((f) => (f.id === id ? { ...f, guess: false, because: undefined, from: { quote: "That’s right.", when: "just now" } } : f)))}
      onChange={(id, words) => setFacts((all) => all.map((f) => (f.id === id ? { ...f, text: f.text.replace(/\{.*\}/, `{${words}}`), guess: false, because: undefined, from: { quote: words, when: "just now" } } : f)))}
    />
  );
}

function State({ state }: { state: string }) {
  switch (state) {
    case "said":
      return <You held="halden" />;
    case "guess":
      return <You held="fridays" />;
    case "empty":
      return <You start={[]} />;
    case "long":
      return (
        <You
          held="a"
          start={[
            { id: "a", text: "You’re writing {a history of every paper mill on the river Wharfe between 1780 and the First World War, with a chapter for each and a map at the front}, and it’s due in June.", from: { quote: "It’s a history of every mill on the Wharfe, 1780 to 1914, a chapter each, with a map. June, if I’m lucky. My editor is called Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogoch-Jones.", when: "2 December" }, used: "Used in 31 answers" },
            { id: "b", text: "You’d rather have {one long answer than several short ones}.", guess: true, because: ["a"] },
          ]}
        />
      );
    case "rtl":
      return (
        <DirectionProvider direction="rtl">
          <div dir="rtl" lang="ar">
            <You
              held="a"
              start={[
                { id: "a", text: "تدير {مطبعة صغيرة في ليدز}.", from: { quote: "لدي مطبعة صغيرة في ليدز.", when: "4 نوفمبر" } },
                { id: "b", text: "وربما {تبدأ العمل باكرًا}.", guess: true, because: ["a"] },
              ]}
              words={{ title: "ما يعرفه عنك", guesses: () => "شيء واحد تخمين", said: (w) => `قلتَ، ${w}`, forget: "انسَ هذا", also: () => "وسيُنسى تخمين واحد معه", close: "إغلاق", guess: "تخمين" }}
            />
          </div>
        </DirectionProvider>
      );
    default:
      return <You />;
  }
}
function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto w-full max-w-[560px]">
      <State key={state} state={state} />
    </div>
  );
}

/** Tile: a fact is blacked out, the guess that rested on it goes too, and the bars lift. */
function Tile({ run }: { run: number }) {
  const [gone, setGone] = useState(0);
  useEffect(() => {
    if (!run) return;
    const t = [window.setTimeout(() => setGone(1), 120), window.setTimeout(() => setGone(2), 620), window.setTimeout(() => setGone(0), 2300)];
    return () => t.forEach(clearTimeout);
  }, [run]);
  const line = (before: string, what: string, after: string, on: boolean, guess = false) => (
    <span className="moon-memory-fact" data-gone={on || undefined}>
      {before}
      <span className="moon-memory-phrase" data-guess={guess || undefined}>
        {what}
      </span>
      {after}{" "}
    </span>
  );
  return (
    <div className="moon-memory w-[256px]">
      <p className="moon-memory-prose !px-4 !py-3 !text-[15px]/[27px]">
        {line("Your largest client is ", "Halden Press", ".", gone > 0)}
        {line("You’re probably ", "worried about money", ".", gone > 1, true)}
      </p>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };

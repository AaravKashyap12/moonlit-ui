"use client";

import { useEffect, useRef, useState } from "react";
import { Measure, type MeasureValue } from "@/registry/moonlit/measure";
import { Tabs, TabsList, TabsTab } from "@/registry/moonlit/tabs";
import type { Demo } from "./types";
import { part } from "@/site/parts/measure";

const foreword = (
  <>
    <p>
      The first snow came down on Ferrow at about four o’clock on a Tuesday, while the van was still being loaded. Nobody stopped. The jugs went in first, then
      the beakers, two to a box in shredded paper, and the lanterns last, because a lantern weighs nothing and minds everything.
    </p>
    <p>
      By five it was dark and we had the lamps lit. Somebody put soup on. That is how most of this catalogue was made: a long table, seven people, one good
      light, and the window going blue. We have tried to choose things that are better in January than they are in a shop.
    </p>
    <p>
      There are seven of them this year. None is new for the sake of it. The mixing bowl is the one we have made since 2009, a finger wider at the rim. The
      candlesticks are ash from the tree that came down in the lane last winter, so when they are gone there will be no more until another tree falls, and we
      would rather it didn’t.
    </p>
    <p>
      Read it slowly. Nothing in here is urgent. The workshop is open on Saturdays until the light goes, and there is usually soup. The wren is not for sale.
    </p>
  </>
);

const letter = (
  <>
    <p>
      The table is finished, and it is longer than the room. Ada measured twice and the ash measured once, and the ash won. So we have taken the door off, and
      for now the end of it sits in the yard under a sheet, with a view of the hens.
    </p>
    <p>
      We learned a good deal about oil. Three thin coats, a day between each, and nothing at all in the first week but looking at it. Ines rubbed the last coat
      in with her hands, which is not in any of the books. It is the best of the three.
    </p>
    <p>
      Orders for the winter catalogue close on Friday. If you have been meaning to write, write now. Everything goes out by the fourteenth, wrapped by whoever
      is standing nearest the paper.
    </p>
    <p>Come and see the table if you are passing. Bring a coat. There is no door.</p>
  </>
);

const vorwort = (
  <div lang="de">
    <p>
      Der erste Schnee fiel an einem Dienstag gegen vier auf Ferrow, als die Weihnachtskatalogbestellungen noch verladen wurden. Niemand hörte auf. Zuerst kamen
      die Krüge, dann die Becher, je zwei in einer Schachtel mit Papierwolle, und zuletzt die Laternen, denn eine Laterne wiegt nichts und nimmt alles übel.
    </p>
    <p>
      Um fünf war es dunkel, und die Lampen brannten. Jemand setzte Suppe auf. So ist der größte Teil dieses Heftes entstanden: ein langer Tisch, sieben Leute,
      ein gutes Licht und ein Fenster, das langsam blau wurde.
    </p>
    <p>
      Es sind sieben Dinge in diesem Jahr. Keines ist neu, nur um neu zu sein. Die Rührschüssel machen wir seit 2009, jetzt ist sie am Rand einen Finger
      breiter. Lesen Sie langsam. Nichts hier drin ist eilig. Der Zaunkönig ist nicht zu verkaufen.
    </p>
  </div>
);

function Sheet({ title, by, children }: { title: string; by: React.ReactNode; children: React.ReactNode }) {
  return (
    <article
      aria-label={title}
      className="mx-auto w-full max-w-[880px] rounded-[14px] bg-card px-5 pt-5 pb-5 text-card-foreground shadow-(--moon-elevation-sheet) sm:px-10 sm:pt-7 sm:pb-8"
    >
      <header className="mb-11 flex min-h-5 items-center justify-between gap-4">
        <p className="min-w-0 text-[15px] leading-5 font-medium tracking-[-0.01em]">{title}</p>
        <div className="shrink-0 text-[13px]/[18px] text-muted-foreground">{by}</div>
      </header>
      {children}
    </article>
  );
}

const SIZES = { small: ["Small", "text-[14px]"], regular: ["Regular", "text-[17px]"], large: ["Large", "text-[21px]"] } as const;

/** The same setting at three sizes: the easy range is different for each. */
function Letter() {
  const [size, setSize] = useState<keyof typeof SIZES>("regular");
  const [value, setValue] = useState<MeasureValue>({ measure: 56, leading: 1.5 });
  useEffect(() => {
    if (innerWidth < 640) setValue({ measure: 34, leading: 1.35 });
  }, []);
  return (
    <Sheet
      title="Letter 31"
      by={
        <Tabs value={size} onValueChange={(v) => setSize(v as keyof typeof SIZES)}>
          <TabsList aria-label="Type size">
            {Object.entries(SIZES).map(([k, [name]]) => (
              <TabsTab key={k} value={k}>
                {name}
              </TabsTab>
            ))}
          </TabsList>
        </Tabs>
      }
    >
      <Measure label="Letter 31" value={value} onValueChange={setValue} textClassName={SIZES[size][1]} lines={8} page={{ title: "The long table", folio: 31 }}>
        {letter}
      </Measure>
    </Sheet>
  );
}

function Proof({ state }: { state: string }) {
  if (state === "size") return <Letter />;
  if (state === "long")
    return (
      <Sheet title="Winterkatalog, Vorwort" by="Ferrow">
        <Measure label="Vorwort" defaultValue={{ measure: 26, leading: 1.35 }} page={{ title: "Vor dem Schnee", folio: 7 }}>
          {vorwort}
        </Measure>
      </Sheet>
    );
  return (
    <Sheet title="Winter catalogue, foreword" by="Ferrow">
      <Measure label="Foreword" page={{ title: "Before the snow", folio: 7 }}>
        {foreword}
      </Measure>
    </Sheet>
  );
}

const REST: MeasureValue = { measure: 34, leading: 1.5 };

/** Tile: five lines on a slip. Pressed, the corner is pulled in, let out, and comes back to its place. */
function Tile({ run }: { run: number }) {
  const [value, setValue] = useState(REST);
  const last = useRef(0);
  useEffect(() => {
    if (run === last.current) return;
    last.current = run;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setValue({ measure: 22, leading: 1.2 });
    const a = setTimeout(() => setValue({ measure: 38, leading: 1.75 }), 720);
    const b = setTimeout(() => setValue(REST), 1500);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [run]);
  return (
    <div className="relative h-[138px] w-[228px] overflow-hidden rounded-[8px] bg-card pt-[26px] pl-[25px] shadow-[0_0_0_0.5px_var(--moon-border-strong),var(--moon-elevation-control)]">
      <Measure label="Foreword" value={value} measureRange={[18, 40]} lines={5} page={false} fields={false} textClassName="text-[10.5px]">
        {foreword}
      </Measure>
    </div>
  );
}

function Default() {
  return (
    <div className="mx-auto w-full max-w-[420px] rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
      <p className="mb-3 text-sm text-gray-700 dark:text-gray-300">
        The first snow came down on Ferrow at about four o’clock on a Tuesday, while the van was still being loaded.
      </p>
      {["Line width", "Line height"].map((l) => (
        <div key={l} className="mt-2 flex items-center gap-3 text-xs text-gray-500">
          <span className="w-20">{l}</span>
          <div className="h-1.5 flex-1 rounded-full bg-gray-200 dark:bg-gray-700">
            <div className="h-full w-1/2 rounded-full bg-gray-900 dark:bg-white" />
          </div>
        </div>
      ))}
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile, Default };

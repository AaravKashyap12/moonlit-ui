"use client";

import { DirectionProvider } from "@base-ui/react/direction-provider";
import { useEffect, useRef, useState } from "react";
import { pageState, WhatItRead, type PageRange, type ReadFile, type WhatItReadProps } from "@/registry/moonlit/what-it-read";
import type { Demo } from "./types";
import { part } from "@/site/parts/what-it-read";

const LEASE: ReadFile = {
  id: "lease",
  name: "unit-9-lease.pdf",
  pages: 212,
  read: [
    [1, 6],
    [41, 48],
  ],
  skimmed: [
    [7, 14],
    [96, 99],
  ],
  used: [3, 44, 45],
  parts: [
    { title: "Summary", from: 1 },
    { title: "The building", from: 15 },
    { title: "Rent", from: 41 },
    { title: "Repairs", from: 63 },
    { title: "Insurance", from: 96 },
    { title: "Ending it early", from: 128 },
    { title: "Plans", from: 171 },
  ],
};
const LETTER: ReadFile = { id: "letter", name: "letter-from-landlord.pdf", pages: 4, read: [[1, 4]], used: [2] };

/** Reads what it's asked to, a page at a time. */
function Reading({ start, open, words }: { start: ReadFile[]; open?: boolean } & Pick<WhatItReadProps, "words">) {
  const [files, setFiles] = useState(start);
  const [opened, setOpened] = useState("");
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  useEffect(() => () => clearInterval(timer.current), []);
  const read = (id: string, range: PageRange) => {
    const file = files.find((f) => f.id === id)!;
    const todo: number[] = [];
    for (let p = range[0]; p <= range[1]; p++) if (["closed", "skimmed"].includes(pageState(file, p))) todo.push(p);
    const change = (f: (file: ReadFile) => ReadFile) => setFiles((all) => all.map((x) => (x.id === id ? f(x) : x)));
    change((f) => ({ ...f, asked: [...(f.asked ?? []), range] }));
    clearInterval(timer.current);
    timer.current = setInterval(() => {
      const next = todo.shift();
      if (next === undefined) return clearInterval(timer.current);
      change((f) => ({ ...f, read: [...(f.read ?? []), [next, next]] }));
    }, 70);
  };
  return (
    <>
      <WhatItRead files={files} words={words} onRead={read} onOpen={open ? (id, page) => setOpened(`Here your app would open ${files.find((f) => f.id === id)!.name} at page ${page}.`) : undefined} />
      {open && (
        <p role="status" className="mt-3 min-h-[36px] px-3 text-[12.5px]/[18px] break-words text-muted-foreground">
          {opened}
        </p>
      )}
    </>
  );
}
function State({ state }: { state: string }) {
  switch (state) {
    case "short":
      return <WhatItRead files={[LETTER]} />;
    case "trouble":
      return (
        <Reading
          open
          start={[
            { id: "plans", name: "floor-plans-and-everything-the-surveyor-sent-on-30-December-final.pdf", pages: 18, read: [[1, 7]], lost: [[8, 12]], used: [2] },
            { id: "old", name: "old-lease.pdf", pages: 40, error: "It has a password, so none of it was read." },
          ]}
        />
      );
    case "huge":
      return <Reading start={[{ id: "mail", name: "All the letters, 1998 to 2026", pages: 6400, read: [[1, 900], [5200, 5300]], used: [812], skimmed: [[2000, 2600]] }]} />;
    case "empty":
      return <WhatItRead files={[]} />;
    case "rtl":
      return (
        <DirectionProvider direction="rtl">
          <div dir="rtl" lang="ar">
            <Reading
              start={[{ id: "a", name: "عقد الإيجار", pages: 60, read: [[1, 9]], used: [4], parts: [{ title: "الدفع", from: 20 }] }]}
              words={{ title: "ما قرأه", missed: (p) => `لم يُفتح: ${p.join("، ")}`, of: (r, n) => `${r} من ${n} صفحة`, hint: "ارسم فوق الصفحات الفارغة ليقرأها", state: { used: "في الإجابة", read: "مقروءة", closed: "لم تُفتح", skimmed: "نظرة سريعة", lost: "تعذرت", asked: "التالية" } }}
            />
          </div>
        </DirectionProvider>
      );
    default:
      return <Reading start={[LEASE, LETTER]} />;
  }
}
function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto w-full max-w-[520px]">
      <State key={state} state={state} />
    </div>
  );
}

/** Tile: a stretch of blank pages is drawn across, and read. */
function Tile({ run }: { run: number }) {
  const [at, setAt] = useState(40);
  useEffect(() => {
    if (!run) return;
    let i = 0;
    setAt(0);
    const t = setInterval(() => {
      i += 1;
      setAt(i);
      if (i >= 40) clearInterval(t);
    }, 45);
    return () => clearInterval(t);
  }, [run]);
  const state = (i: number) => (i === 2 || i === 31 ? "used" : i < 7 || (i > 28 && i < 34) ? "read" : i >= 46 && i < 66 ? (i - 46 < at - 12 ? "read" : i - 46 < at * 2 ? "asked" : "closed") : i > 6 && i < 11 ? "skimmed" : "closed");
  return (
    <div className="moon-read-pages w-[234px]">
      {Array.from({ length: 105 }, (_, i) => (
        <i key={i} data-state={state(i)} />
      ))}
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };

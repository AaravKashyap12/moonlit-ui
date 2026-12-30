"use client";

import { FileText, Folder, Hash, Mail } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { TabStrip, TabStripPanel, type TabStripTab } from "@/registry/moonlit/tab-strip";
import type { Demo } from "./types";
import { Tip } from "./tip";
import { part } from "@/site/parts/tab-strip";

const page = <FileText />;
const all: TabStripTab[] = [
  { id: "ink", label: "Ink that dries slowly", icon: page, status: "unsaved" },
  { id: "folds", label: "Folds and grain", icon: page },
  { id: "press", label: "Press list", icon: <Folder /> },
  { id: "proof", label: "The first proof", icon: page, status: "unsaved" },
  { id: "search", label: "Faster search", icon: <Hash /> },
  { id: "welcome", label: "Welcome email", icon: <Mail />, status: "busy" },
  { id: "quiet", label: "Quiet hours", icon: <Hash /> },
  { id: "covers", label: "Dark covers", icon: page },
  { id: "friday", label: "Friday’s release", icon: page },
  { id: "exports", label: "Long exports", icon: <Hash />, status: "alert" },
  { id: "readers", label: "Letters from readers", icon: <Mail /> },
  { id: "paper", label: "Which paper", icon: page, status: "unsaved" },
  { id: "bell", label: "Mend the bell", icon: page },
  { id: "shared", label: "Shared drafts", icon: <Hash /> },
];
const text: Record<string, string> = {
  ink: "It should be dry to the touch by morning. If it isn’t, there is too much of it.",
  welcome: "Going out now to 412 people. You can close this tab; it will carry on.",
  exports: "The last row is still missing when a table has more than nine thousand. Somebody needs to say yes to the fix.",
};

function Notes({ few }: { few?: boolean }) {
  const [tabs, setTabs] = useState(few ? all.slice(3, 6) : all);
  const [at, setAt] = useState(few ? "search" : "quiet");
  const made = useRef(0);
  const now = tabs.find((t) => t.id === at);
  return (
    <div className="mx-auto w-full max-w-[720px] rounded-[18px] bg-muted p-1.5 shadow-[inset_0_0_0_1px_var(--border)]">
      <TabStrip
        label="Open notes"
        tabs={tabs}
        value={at}
        onValueChange={setAt}
        onClose={(id) => setTabs((t) => t.filter((x) => x.id !== id))}
        onReorder={(ids) => setTabs((t) => ids.map((id) => t.find((x) => x.id === id)!))}
        onAdd={() => {
          const id = `new-${++made.current}`;
          setTabs((t) => [...t, { id, label: "New note", icon: page, status: "unsaved" }]);
          setAt(id);
        }}
        addLabel="New note"
      >
        <div className="mt-0.5 h-[290px] rounded-[13px] bg-card p-8 text-foreground shadow-(--moon-elevation-sheet) max-sm:p-5">
          {tabs.map((t) => (
            <TabStripPanel key={t.id} value={t.id}>
              <h2 className="text-[24px]/[30px] font-[560] tracking-[-0.022em]">{t.label}</h2>
              <p className="mt-3 max-w-[52ch] text-[14.5px]/[23px] text-muted-foreground text-pretty">{text[t.id] ?? "A page of notes, with nothing left to do on it."}</p>
              {t.status === "unsaved" && (
                <button type="button" onClick={() => setTabs((all) => all.map((x) => (x.id === t.id ? { ...x, status: undefined } : x)))} className="mt-6 inline-flex h-9 items-center rounded-[10px] bg-foreground px-3.5 text-[13.5px] font-medium text-background outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                  Save it
                </button>
              )}
            </TabStripPanel>
          ))}
          {!now && <p className="pt-20 text-center text-[14px] text-muted-foreground">Nothing open. The plus starts a note.</p>}
        </div>
      </TabStrip>
      <p className="px-3 pb-1.5 pt-2.5 text-[13px]/[18px] text-muted-foreground">
        {few ? "With room for all of them, they are only tabs." : <Tip touch="Slide the strip. Amber edges aren’t saved yet.">Turn the wheel over the strip. Amber edges aren’t saved yet; point at one for its name.</Tip>}
      </p>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return <Notes key={state} few={state === "few"} />;
}

/** Tile: the strip runs to one end and back, and the pile changes sides. */
function Tile({ run }: { run: number }) {
  const [at, setAt] = useState("search");
  useEffect(() => {
    if (!run) return;
    setAt("shared");
    const t = [window.setTimeout(() => setAt("ink"), 1300), window.setTimeout(() => setAt("search"), 2700)];
    return () => t.forEach(clearTimeout);
  }, [run]);
  return (
    <div className="w-[258px] rounded-[15px] bg-muted shadow-[inset_0_0_0_1px_var(--border)]">
      <TabStrip label="Open notes" tabs={all} value={at} />
      <div className="mx-[5px] mb-[5px] h-[74px] rounded-[10px] bg-card p-3.5 shadow-(--moon-elevation-sheet)">
        <span className="block h-2 w-3/5 rounded-full bg-foreground/80" />
        <span className="mt-3 block h-1.5 w-11/12 rounded-full bg-muted" />
        <span className="mt-2 block h-1.5 w-4/5 rounded-full bg-muted" />
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };

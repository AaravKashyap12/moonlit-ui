"use client";

import { useEffect, useRef, useState } from "react";
import { TagInput } from "@/registry/moonlit/tag-input";
import type { Demo } from "./types";
import { part } from "@/site/parts/tags";

const subjects = ["Typography", "Letterpress", "Bookbinding", "Paper", "Risograph", "Editorial", "Photography", "Illustration", "Archive", "Type specimen"];

function Suggest() {
  const [tags, setTags] = useState(["Letterpress", "Paper"]);
  return (
    <div className="mx-auto w-full max-w-[420px] rounded-[14px] bg-card p-6 shadow-(--moon-elevation-sheet)">
      <p className="text-base font-medium tracking-[-0.01em] text-foreground">On the weight of cotton stock</p>
      <div className="mt-5 flex flex-col gap-1.5">
        <span id="tags-subjects" className="text-sm font-medium text-foreground">
          Subjects
        </span>
        <TagInput aria-labelledby="tags-subjects" value={tags} onValueChange={setTags} suggestions={subjects} max={6} placeholder="Add a subject" />
        <p className="text-[13px]/[18px] text-muted-foreground">Press Enter or comma to add. Up to six.</p>
      </div>
    </div>
  );
}

function Plain() {
  return (
    <div className="mx-auto w-full max-w-[420px] rounded-[14px] bg-card p-6 shadow-(--moon-elevation-sheet)">
      <p className="text-base font-medium tracking-[-0.01em] text-foreground">Share this proof</p>
      <div className="mt-4 flex flex-col gap-1.5">
        <span id="tags-people" className="text-sm font-medium text-foreground">
          Reviewers
        </span>
        <TagInput
          aria-labelledby="tags-people"
          defaultValue={["mara@studio.com"]}
          placeholder="name@studio.com"
          validate={(t) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t) ? null : `“${t}” isn’t an email address.`)}
        />
        <p className="text-[13px]/[18px] text-muted-foreground">Paste a list to add several at once.</p>
      </div>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return state === "plain" ? <Plain /> : <Suggest />;
}

const words = ["Serif", "Riso", "Folio", "Ink", "Proof", "Margin"];

/** Tile: the typed word condenses into a slip; the oldest slip shrinks away when the row is full. */
function Tile({ run }: { run: number }) {
  const [tags, setTags] = useState(["Paper", "Type"]);
  const [text, setText] = useState("");
  const n = useRef(0);
  useEffect(() => {
    if (!run) return;
    const word = words[n.current++ % words.length];
    setText(word);
    const t = setTimeout(() => {
      setText("");
      setTags((prev) => [...(prev.length >= 2 ? prev.slice(1) : prev), word]);
    }, 360);
    return () => clearTimeout(t);
  }, [run]);
  return (
    <div inert className="pointer-events-none w-[236px]">
      <TagInput aria-label="Tags" value={tags} inputValue={text} placeholder="" />
    </div>
  );
}

function Default({ state }: { state: string }) {
  const tags = state === "plain" ? ["mara@studio.com"] : ["Letterpress", "Paper"];
  return (
    <div className="mx-auto flex w-full max-w-[380px] flex-wrap items-center gap-1 rounded-md border border-gray-300 bg-white p-1.5 dark:border-gray-700 dark:bg-gray-900">
      {tags.map((t) => (
        <span key={t} className="flex items-center gap-1 rounded bg-gray-100 px-2 py-0.5 text-sm text-gray-800 dark:bg-gray-800 dark:text-gray-200">
          {t} <button className="text-gray-500">×</button>
        </span>
      ))}
      <input className="min-w-20 flex-1 bg-transparent px-1 text-sm text-gray-900 outline-none dark:text-gray-100" placeholder="Add a tag" />
    </div>
  );
}

export const demo: Demo = {
  part,
  Proof,
  Tile,
  Default,
};

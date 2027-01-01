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
      <div className="mt-5 flex flex-col gap-1.5">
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

export const demo: Demo = {
  part,
  Proof,
  Tile,
};

"use client";

import { Bold, Highlighter, Italic, Link, RemoveFormatting, Underline } from "lucide-react";
import { memo, useEffect, useRef, useState } from "react";
import { FloatingToolbar, FloatingToolbarButton, FloatingToolbarGap } from "@/registry/moonlit/floating-toolbar";
import type { Demo } from "./types";
import { Tip } from "./tip";
import { part } from "@/site/parts/floating-toolbar";

const strong = (el: HTMLElement) => Number(getComputedStyle(el).fontWeight) >= 600;
const slanted = (el: HTMLElement) => getComputedStyle(el).fontStyle === "italic";
const lined = (el: HTMLElement) => !!el.closest("u");
const marked = (el: HTMLElement) => !!el.closest("mark, [style*='background-color: rgb']");
const linked = (el: HTMLElement) => !!el.closest("a");
/** Old, but the one way every browser changes a selection and can undo it. A real editor brings its own. */
const run = (name: string, value?: string) => document.execCommand(name, false, value);

/** The text is the browser’s once it is on the page, so React draws it once and leaves it alone. */
const Text = memo(function Text({ into }: { into: React.RefObject<HTMLDivElement | null> }) {
  return (
    <div
      ref={into}
      contentEditable
      suppressContentEditableWarning
      role="textbox"
      aria-multiline
      aria-label="The note"
      spellCheck={false}
      className="outline-none [&_a]:text-(--moon-brand) [&_a]:underline [&_a]:underline-offset-3 [&_b]:font-[640] [&_mark]:rounded-[3px] [&_mark]:bg-[#ffe07d] dark:[&_mark]:bg-[#544618] [&_mark]:text-inherit [&_p]:mt-4 [&_strong]:font-[640]"
    >
      <p data-first>Put a little ink on the slab and roll it out until it sounds like <b>rain on a tent</b>. If it sounds like <i>frying</i>, there is too much. <mark>Two thin passes beat one thick one.</mark> The letters stay open, and the page is dry before supper.</p>
      <p>The first sheet is never right, and it isn’t meant to be. It tells you <b>which corner is low</b> and which letter is upside down. Mark it with a pencil, and change <i>one thing</i> at a time.</p>
    </div>
  );
});

function Bar({ editor }: { editor: React.RefObject<HTMLDivElement | null> }) {
  return (
    <FloatingToolbar editor={editor} label="Format">
      <FloatingToolbarButton label="Bold" keys="⌘B" has={strong} onPress={() => run("bold")}><Bold /></FloatingToolbarButton>
      <FloatingToolbarButton label="Italic" keys="⌘I" has={slanted} onPress={() => run("italic")}><Italic /></FloatingToolbarButton>
      <FloatingToolbarButton label="Underline" keys="⌘U" has={lined} onPress={() => run("underline")}><Underline /></FloatingToolbarButton>
      <FloatingToolbarButton label="Highlight" has={marked} onPress={(on) => run("hiliteColor", on ? "transparent" : editor.current?.closest(".dark") ? "rgb(84, 70, 24)" : "rgb(255, 224, 125)")}><Highlighter /></FloatingToolbarButton>
      <FloatingToolbarButton label="Link" has={linked} onPress={(on) => (on ? run("unlink") : run("createLink", "#ink"))}><Link /></FloatingToolbarButton>
      <FloatingToolbarGap />
      <FloatingToolbarButton label="Plain again" onPress={() => run("removeFormat")}><RemoveFormatting /></FloatingToolbarButton>
    </FloatingToolbar>
  );
}

/** Selects from one phrase to another in the first paragraph. */
function choose(root: HTMLElement | null, from: string, to: string) {
  const p = root?.querySelector("[data-first]");
  if (!p) return;
  const walk = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  while (walk.nextNode()) {
    const t = walk.currentNode as globalThis.Text;
    if (t.data.includes(from)) range.setStart(t, t.data.indexOf(from));
    if (t.data.includes(to)) range.setEnd(t, t.data.indexOf(to) + to.length);
  }
  const sel = document.getSelection();
  sel?.removeAllRanges();
  sel?.addRange(range);
}

function Note({ start }: { start: boolean }) {
  const editor = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!start) return;
    // once the type has loaded, so that it stands in the right place
    let live = true;
    void document.fonts.ready.then(() => live && choose(editor.current, "until it sounds", "there is too much"));
    return () => void (live = false);
  }, [start]);
  return (
    <div className="mx-auto w-full max-w-[640px] rounded-[18px] bg-muted p-1.5 text-foreground shadow-[inset_0_0_0_1px_var(--border)]">
      <div className="relative rounded-[13px] bg-card px-9 pb-10 pt-9 shadow-(--moon-elevation-sheet) max-sm:px-5">
        <p className="text-[13px] font-medium text-(--moon-brand)">From the workshop</p>
        <h2 className="mt-1.5 text-[27px]/[33px] font-[570] tracking-[-0.028em]">Less ink than you think</h2>
        <div className="mt-5 text-[16px]/[28px]">
          <Text into={editor} />
        </div>
        <Bar editor={editor} />
      </div>
      <p className="px-3 pb-1.5 pt-2.5 text-[13px]/[18px] text-muted-foreground"><Tip touch="Select some words. The line under each button is your selection, blue where it already applies.">Select some words. The line under each button is your selection, blue where it already applies.</Tip></p>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return <Note key={state} start={state === "mixed"} />;
}

/** Tile: a sentence with one bold word; the button is pressed, and the ink runs to both ends. */
function Tile({ run: n }: { run: number }) {
  const [all, setAll] = useState(false);
  useEffect(() => {
    if (!n) return;
    setAll(false);
    const t = [window.setTimeout(() => setAll(true), 700), window.setTimeout(() => setAll(false), 3000)];
    return () => t.forEach(clearTimeout);
  }, [n]);
  const line = (ink: [number, number][]) => (
    <span className="moon-float-line">{ink.map(([a, w], i) => <span key={i} style={{ insetInlineStart: `${a}%`, width: `${w}%` }} />)}</span>
  );
  return (
    <div className="grid justify-items-center gap-2.5 text-foreground">
      <div data-open="" className="moon-float !static">
        <span className="moon-float-button"><Bold />{line(all ? [[0, 100]] : [[34, 40]])}</span>
        <span className="moon-float-button"><Italic />{line([])}</span>
        <span className="moon-float-button"><Highlighter />{line([[0, 18], [80, 20]])}</span>
        <span className="moon-float-button"><Link />{line([])}</span>
      </div>
      <p className="text-[16px]/[26px]"><span className="bg-(--moon-brand)/18 px-0.5 py-[3px]" style={{ fontWeight: all ? 640 : 400 }}>sounds like <b className="font-[640]">rain on a tent</b> to me</span></p>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };

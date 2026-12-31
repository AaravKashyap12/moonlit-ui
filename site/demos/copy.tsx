"use client";

import { useEffect, useState } from "react";
import { CopyButton, CopyMark, Turn, type CopyState } from "@/registry/moonlit/copy-button";
import { cn } from "@/lib/utils";
import type { Demo } from "./types";
import { part } from "@/site/parts/copy";

const install = "npx create-next-app@latest winter-shop";
const snippet = `import { CopyButton } from "./copy-button";

export function InviteLink({ url }: { url: string }) {
  return <CopyButton value={url} label="Copy link" />;
}`;

function InstallRow({ fail = false }: { fail?: boolean }) {
  return (
    <div data-copy-surface className="flex min-h-11 w-full items-center gap-3 rounded-[10px] border bg-card py-1.5 pr-1.5 pl-3.5 shadow-(--moon-highlight)">
      <span aria-hidden className="font-mono text-[12.5px] text-(--moon-subtle-foreground) select-none">
        $
      </span>
      <code className="min-w-0 flex-1 font-mono text-[12.5px]/[18px] text-foreground">{install}</code>
      <CopyButton
        variant="label"
        label="Copy install command"
        value={
          fail
            ? () => Promise.reject(new DOMException("Write permission denied", "NotAllowedError"))
            : install
        }
      />
    </div>
  );
}

function CodeBlock() {
  return (
    <figure className="w-full overflow-hidden rounded-[10px] border bg-card shadow-(--moon-highlight)">
      <figcaption className="flex h-10 items-center justify-between border-b pr-1 pl-3.5">
        <span className="font-mono text-[11.5px] text-(--moon-subtle-foreground)">invite-link.tsx</span>
        <CopyButton value={snippet} label="Copy code" />
      </figcaption>
      <pre tabIndex={0} role="region" aria-label="invite-link.tsx" className="overflow-x-auto rounded-b-[10px] py-3 font-mono text-[12px] leading-5 text-muted-foreground outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring">
        <code className="block w-max px-3.5">{snippet}</code>
      </pre>
    </figure>
  );
}

function Proof({ state }: { state: string }) {
  if (state === "variants")
    return (
      <div className="flex flex-col items-center gap-6">
        <div className="flex flex-wrap items-center justify-center gap-4">
          <CopyButton value="INV-2041" label="Copy invoice number" />
          <CopyButton value="INV-2041" variant="label" label="Copy invoice number" />
          <CopyButton value="INV-2041" variant="label">
            Copy invoice number
          </CopyButton>
        </div>
        <p className="max-w-xs text-center text-[13px]/[18px] text-muted-foreground">
          As an icon, with a label, or in your own words.
        </p>
      </div>
    );
  if (state === "failed")
    return (
      <div className="mx-auto flex w-full max-w-[460px] flex-col gap-3">
        <InstallRow fail />
        <p className="text-[13px]/[18px] text-muted-foreground">
          When the browser refuses, the button says so. You can still select the command and copy it by hand.
        </p>
      </div>
    );
  return (
    <div className="mx-auto flex w-full max-w-[460px] flex-col gap-3">
      <InstallRow />
      <CodeBlock />
    </div>
  );
}

/** Tile: a piece of code and its button. One copy: the sheet slides off, a tick is drawn, the word turns over and the edge takes ink. */
function Tile({ run }: { run: number }) {
  const [state, setState] = useState<CopyState>("idle");
  useEffect(() => {
    if (!run) return;
    const a = setTimeout(() => setState("copied"), 220);
    const b = setTimeout(() => setState("idle"), 2700);
    return () => [a, b].forEach(clearTimeout);
  }, [run]);
  const done = state === "copied";
  const line = "h-[5px] rounded-full bg-foreground/[0.13]";
  return (
    <div className={cn("w-[238px] rounded-[13px] border bg-card shadow-(--moon-elevation-sheet) transition-[border-color] duration-(--moon-tempo-turn) ease-(--moon-ease-quiet)", done && "border-foreground/55")}>
      <div className="flex h-[58px] items-center justify-between border-b pr-2.5 pl-4">
        <span className="font-mono text-[12px] text-muted-foreground">invite.tsx</span>
        <span className="inline-flex h-10 items-center gap-2 rounded-[10px] pr-2 pl-3 text-[15px]/[20px] font-medium text-foreground shadow-[inset_0_0_0_1px_var(--moon-border-strong)]">
          <CopyMark state={state} className="size-[19px]" />
          <Turn to="Copied" turned={done}>
            Copy
          </Turn>
        </span>
      </div>
      <div className="grid gap-[9px] px-4 py-[17px]">
        {[[34, 62], [22, 88, 30], [22, 54], [16]].map((words, i) => (
          <span key={i} className="flex gap-1.5" style={{ paddingInlineStart: [0, 14, 14, 0][i] }}>
            {words.map((w, j) => <span key={j} className={cn(line, j === 0 && "bg-(--moon-brand)/55")} style={{ width: w }} />)}
          </span>
        ))}
      </div>
    </div>
  );
}

function Default({ state }: { state: string }) {
  return (
    <div className="mx-auto flex w-full max-w-[460px] flex-col gap-3">
      <div className="flex items-center gap-2 rounded-md border border-gray-200 bg-gray-50 px-3 py-2 dark:border-gray-800 dark:bg-gray-900">
        <code className="flex-1 truncate font-mono text-xs text-gray-700 dark:text-gray-300">{install}</code>
        <button
          onClick={() => navigator.clipboard.writeText(install)}
          className="rounded-md border border-gray-300 bg-white px-2 py-1 text-xs text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
        >
          Copy
        </button>
      </div>
      {state !== "variants" && (
        <pre className="rounded-md bg-gray-900 p-3 font-mono text-xs text-gray-100">{snippet}</pre>
      )}
    </div>
  );
}

export const demo: Demo = {
  part,
  Proof,
  Tile,
  Default,
};

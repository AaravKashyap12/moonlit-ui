"use client";

import { useState } from "react";
import { CircleCheck, X } from "lucide-react";
import { Button } from "@/registry/moonlit/button";
import { useToast } from "@/registry/moonlit/toast";
import { Tip } from "./tip";
import type { Demo } from "./types";
import { part } from "@/site/parts/toast";

function Proof() {
  const toast = useToast();
  const [archived, setArchived] = useState(false);
  return (
    <div className="mx-auto flex w-full max-w-[420px] flex-col gap-4">
      <div className="rounded-xl border-[0.5px] border-(--moon-border-strong) bg-card shadow-(--moon-highlight)">
        <div className="flex items-baseline justify-between gap-3 px-4 pt-4">
          <div className="min-w-0">
            <p className="text-sm font-medium text-balance">INV-2041, Northfield Studio</p>
          </div>
          <p className="tabular-nums text-[24px]/[28px] tracking-[-0.02em]">£4,800</p>
        </div>
        <p className="px-4 pt-1 pb-4 text-[13px]/[18px] text-muted-foreground">{archived ? "Archived" : "Due 14 December"}</p>
        <div className="flex flex-wrap gap-2 border-t px-4 py-3">
          <Button
            size="sm"
            onClick={() => toast.add({ title: "Invoice sent", description: "INV-2041 to Northfield Studio", type: "success" })}
          >
            Send
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              if (archived) {
                setArchived(false);
                return void toast.add({ title: "Restored", description: "INV-2041 is back in Open.", type: "success" });
              }
              setArchived(true);
              toast.add({
                title: "Invoice archived",
                description: "INV-2041 moved to Archive.",
                actionProps: {
                  children: "Undo",
                  onClick: () => {
                    setArchived(false);
                    toast.add({ title: "Restored", description: "INV-2041 is back in Open.", type: "success" });
                  },
                },
              });
            }}
          >
            {archived ? "Bring back" : "Archive"}
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() =>
              toast.promise(new Promise((resolve) => setTimeout(resolve, 1600)), {
                loading: { title: "Exporting 128 invoices…", type: "loading" },
                success: { title: "Export ready", description: "invoices-2026.csv", type: "success" },
                error: { title: "Export failed", description: "Nothing was downloaded. Try again.", type: "error" },
              })
            }
          >
            Export
          </Button>
        </div>
      </div>
      <p className="text-center text-[13px]/[18px] text-muted-foreground">
        <Tip touch="Press a few, then tap the stack to see them all.">Press a few, then point at the stack to see them all.</Tip>
      </p>
    </div>
  );
}

const slips = [
  ["Invoice sent", "INV-2041 to Northfield Studio"],
  ["Payment received", "£4,800 from Ferrow & Co."],
  ["Draft saved", "Q4 retainer, 3 line items"],
] as const;

/** Tile: a new slip settles on top and the older ones step back into edges. */
function Tile({ run }: { run: number }) {
  const keys = [run, run - 1, run - 2];
  return (
    <div className="relative h-[96px] w-[248px]">
      {keys.map((key, index) => {
        const [title, description] = slips[((key % 3) + 3) % 3];
        return (
          <div
            key={key}
            className="absolute inset-x-0 bottom-0 h-[60px] origin-bottom transition-transform duration-(--moon-duration-glide) ease-glide motion-reduce:transition-none"
            style={{
              transform: `translateY(${-index * 8}px) scale(${1 - index * 0.04})`,
              zIndex: 10 - index,
              animation: index === 0 && run > 0 ? "demo-toast-enter var(--moon-duration-glide) var(--moon-ease-glide) backwards" : undefined,
            }}
          >
            <span className="moon-receipt-paper" />
            <div
              className="relative flex items-start gap-2.5 px-3.5 pt-3 transition-opacity duration-(--moon-tempo-close) ease-(--moon-ease-quiet)"
              style={{ opacity: index === 0 ? 1 : 0 }}
            >
              <CircleCheck className="mt-0.5 size-3.5 shrink-0 text-(--moon-success)" />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] leading-4 font-medium">{title}</p>
                <p className="mt-0.5 truncate text-xs text-muted-foreground">{description}</p>
              </div>
              <X className="size-3 shrink-0 text-(--moon-subtle-foreground)" />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Default() {
  return (
    <div className="flex w-[340px] items-start gap-3 rounded-lg border border-gray-200 bg-white p-4 shadow-lg dark:border-gray-800 dark:bg-gray-900">
      <CircleCheck className="mt-0.5 size-5 text-green-500" />
      <div className="flex-1">
        <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">Invoice sent</p>
        <p className="text-sm text-gray-500">INV-2041 to Northfield Studio</p>
      </div>
      <button className="text-gray-400 hover:text-gray-600" aria-label="Close">
        <X className="size-4" />
      </button>
    </div>
  );
}

export const demo: Demo = {
  part,
  Proof,
  Tile,
  Default,
};

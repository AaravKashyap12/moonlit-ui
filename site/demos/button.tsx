"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Download, Send, Trash2 } from "lucide-react";
import { Button } from "@/registry/moonlit/button";
import { cn } from "@/lib/utils";
import type { Demo } from "./types";
import { part } from "@/site/parts/button";

function Row({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("flex flex-wrap items-center justify-center gap-3", className)}>{children}</div>;
}

function Proof({ state }: { state: string }) {
  if (state === "sizes")
    return (
      <Row>
        <Button size="sm">Small</Button>
        <Button>Send invoice</Button>
        <Button size="lg">
          Continue <ArrowRight />
        </Button>
        <Button size="icon" variant="secondary" aria-label="Download">
          <Download />
        </Button>
      </Row>
    );
  if (state === "loading")
    return (
      <Row>
        <Button loading>Sending invoice</Button>
        <Button variant="secondary" loading>
          Saving
        </Button>
      </Row>
    );
  if (state === "disabled")
    return (
      <Row>
        <Button disabled>Send invoice</Button>
        <Button variant="secondary" disabled>
          Save draft
        </Button>
      </Row>
    );
  return (
    <Row className="mx-auto max-w-[520px]">
      <Button>
        <Send /> Send invoice
      </Button>
      <Button variant="brand">Upgrade</Button>
      <Button variant="secondary">Save draft</Button>
      <Button variant="destructive">
        <Trash2 /> Void
      </Button>
      <Button variant="outline">Preview</Button>
      <Button variant="ghost">Cancel</Button>
      <Button variant="link">Read the terms</Button>
    </Row>
  );
}

/** Tile: the second impression comes into register, then the face stamps down once. */
function Tile({ run }: { run: number }) {
  const [phase, setPhase] = useState<"rest" | "register" | "press">("rest");
  useEffect(() => {
    if (!run) return;
    setPhase("register");
    const a = setTimeout(() => setPhase("press"), 520);
    const b = setTimeout(() => setPhase("register"), 660);
    const c = setTimeout(() => setPhase("rest"), 1800);
    return () => [a, b, c].forEach(clearTimeout);
  }, [run]);
  return (
    <div
      className={cn(
        "transition-[scale] duration-(--moon-tempo-release) ease-(--moon-ease-quiet) motion-reduce:transition-none",
        phase === "press" && "scale-[0.98] duration-[120ms]",
      )}
      style={{ ["--reg" as string]: phase === "rest" ? "2px" : "0px" }}
    >
      <Button size="lg" tabIndex={-1}>
        <Send /> Send invoice
      </Button>
    </div>
  );
}

export const demo: Demo = {
  part,
  Proof,
  Tile,
};

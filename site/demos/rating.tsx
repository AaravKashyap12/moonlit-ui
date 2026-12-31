"use client";

import { useEffect, useId, useState } from "react";
import { Rating, RatingDisplay } from "@/registry/moonlit/rating";
import { Tip } from "./tip";
import type { Demo } from "./types";
import { part } from "@/site/parts/rating";

const words: Record<number, string> = {
  0.5: "Unusable",
  1: "Poor",
  1.5: "Poor",
  2: "Fair",
  2.5: "Fair",
  3: "Good",
  3.5: "Good",
  4: "Very good",
  4.5: "Very good",
  5: "Excellent",
};

function Feedback() {
  const [value, setValue] = useState(0);
  const [preview, setPreview] = useState<number | null>(null);
  const shown = preview ?? value;
  const label = useId();
  return (
    <div className="mx-auto w-full max-w-[400px] rounded-[16px] bg-card p-6 shadow-(--moon-elevation-sheet) max-[400px]:px-4">
      <p id={label} className="text-[19px] leading-6 font-medium tracking-[-0.01em] text-foreground">
        How did the colour come out?
      </p>
      <div className="mt-5 flex items-center gap-4 max-[360px]:flex-col max-[360px]:items-start max-[360px]:gap-2">
        <Rating aria-labelledby={label} value={value} onValueChange={setValue} onPreviewChange={setPreview} />
        <p aria-live={preview === null ? "polite" : "off"} className="text-sm text-muted-foreground tabular-nums">
          {shown ? (
            <>
              <span className="text-foreground">{shown}</span> <span className="ml-1">{words[shown]}</span>
            </>
          ) : (
            "Not rated"
          )}
        </p>
      </div>
      <p className="mt-5 border-t pt-4 text-[13px]/[18px] text-muted-foreground"><Tip touch="Tap another star to change it.">Arrow keys move in half steps.</Tip></p>
    </div>
  );
}

const reviews = [
  ["Ines Moreau", 5, "Blacks are dense and the registration is spot on."],
  ["Theo Lark", 4.5, "Lovely stock. The cover crease cracked on two copies."],
  ["Hana Ito", 4, "Colour was a touch warm against the proof."],
] as const;

function Summary() {
  return (
    <div className="mx-auto w-full max-w-[420px] rounded-[16px] bg-card p-6 shadow-(--moon-elevation-sheet) max-[400px]:px-4">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-[13px]/[18px] text-muted-foreground">Print quality</p>
          <p className="mt-2 text-[34px]/[36px] tracking-[-0.03em] font-medium text-foreground tabular-nums">4.6</p>
        </div>
        <div className="flex flex-col items-end gap-1.5 pb-1">
          <RatingDisplay value={4.6} size={18} />
          <span className="text-[13px]/[18px] text-muted-foreground tabular-nums">128 reviews</span>
        </div>
      </div>
      <ul className="mt-5 border-t">
        {reviews.map(([who, v, text]) => (
          <li key={who} className="border-b py-3 last:border-b-0 last:pb-0">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium text-foreground">{who}</span>
              <RatingDisplay value={v} size={13} />
            </div>
            <p className="mt-1 text-[13px]/[18px] text-muted-foreground text-pretty">{text}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return state === "display" ? <Summary /> : <Feedback />;
}

const steps = [4, 2, 5, 3];

/** Tile: the ink spreads along the marks to the next score, or draws back. */
function Tile({ run }: { run: number }) {
  const [value, setValue] = useState(4);
  useEffect(() => {
    if (run) setValue(steps[run % steps.length]);
  }, [run]);
  return (
    <div inert className="flex flex-col items-center gap-3">
      <Rating aria-label="Rating" value={value} size={28} />
      <span className="text-[13px]/[18px] text-muted-foreground tabular-nums">{value} of 5</span>
    </div>
  );
}

function Default({ state }: { state: string }) {
  const [value, setValue] = useState(state === "display" ? 5 : 3);
  return (
    <div className="mx-auto flex w-full max-w-[300px] items-center gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          aria-label={`${n} stars`}
          onClick={() => state !== "display" && setValue(n)}
          className={n <= value ? "text-2xl text-gray-800 dark:text-gray-200" : "text-2xl text-gray-300 dark:text-gray-600"}
        >
          ★
        </button>
      ))}
      <span className="ml-2 text-sm text-gray-600 dark:text-gray-400">{value}/5</span>
    </div>
  );
}

export const demo: Demo = {
  part,
  Proof,
  Tile,
  Default,
};

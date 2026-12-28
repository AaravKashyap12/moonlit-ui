"use client";

import { useEffect, useState } from "react";
import { Claim, Witness, type WitnessSource } from "@/registry/moonlit/witness";
import type { Demo } from "./types";
import { part } from "@/site/parts/witness";

/*
 * Job 1187 again, a month on: Ferrow's winter catalogue has been posted, paid
 * for and written back about. The figures are the ones on its invoice.
 */
const PAPERS: WitnessSource[] = [
  {
    id: "survey",
    title: "Reply cards",
    detail: "Ines Marlow, 15 Jan 2027",
    passage:
      "We posted a card to all 400 addresses four weeks after the catalogue. We had 96 back, every one with a stamp on it. Of those, 77 people still had their copy. Most kept it in the kitchen; one was using it to level a table.",
  },
  {
    id: "orders",
    title: "Order book",
    detail: "Ferrow Ltd., to 15 Jan 2027",
    passage: "Orders from the posting list since the catalogue landed: 318, against 239 in the same weeks last year. Orders from everybody else were level.",
  },
  {
    id: "invoice",
    title: "INV-2041",
    detail: "Northfield Studio, 30 Nov 2026",
    passage: "Winter catalogue, 48 pages, one ink. 400 copies, £4,800.00 in all. Due 14 December 2026.",
  },
  {
    id: "press",
    title: "Press log",
    detail: "Northfield Studio, 4 Dec 2026",
    passage:
      "Sheet 1 up to colour at 09:40. Black holds at one pass on the new stock, so no second pass. Cover is the slow one: it creases if rushed, so we ran at half speed and finished a day late.",
  },
];

function Memo({ from }: { from?: string }) {
  return (
    <article aria-label="Should we print it again?" className="mx-auto w-full max-w-[880px] rounded-[14px] bg-card px-5 pt-7 pb-8 text-card-foreground shadow-(--moon-elevation-sheet) sm:px-9 sm:pt-9 sm:pb-11 lg:px-12">
      <header className="mb-6 sm:mb-8">
        <h3 className="font-(family-name:--moon-font-editorial) text-[30px] leading-[34px] tracking-[-0.015em] italic sm:text-[36px] sm:leading-[40px]">Should we print it again?</h3>
        <p className="mt-2 text-[13px]/[18px] text-muted-foreground">Ada Okafor to Ferrow, 18 January 2027</p>
      </header>
      <Witness sources={PAPERS} defaultClaim={from ? null : "kept"} defaultSource={from} className="sm:[--witness-leading:30px] sm:[--witness-size:17px]">
        <p>
          The winter catalogue went to 400 people in the second week of December. A month later,{" "}
          <Claim id="kept" source="survey" quote="Of those, 77 people still had their copy.">
            four in five of those who wrote back still had it
          </Claim>
          , usually in the kitchen. In the same weeks{" "}
          <Claim id="orders" source="orders" quote="Orders from the posting list since the catalogue landed: 318, against 239 in the same weeks last year.">
            orders from the posting list were up by a third
          </Claim>
          .
        </p>
        <p>
          It wasn’t cheap.{" "}
          <Claim id="cost" source="invoice" quote="400 copies, £4,800.00 in all.">
            Each copy came to £12.00
          </Claim>
          , and{" "}
          <Claim id="cover" source="press" quote="Cover is the slow one: it creases if rushed, so we ran at half speed and finished a day late.">
            the cover cost us a day on press
          </Claim>
          . But{" "}
          <Claim id="black" source="press" quote="Black holds at one pass on the new stock, so no second pass.">
            the new paper takes the black in one pass
          </Claim>
          , so a second run should be quicker.
        </p>
        <p>
          So yes, and with a reply card bound in this time, since{" "}
          <Claim id="cards" source="survey" quote="We had 96 back, every one with a stamp on it.">
            96 people found a stamp to answer the last one
          </Claim>
          . <Claim id="pdf">Nobody has asked for a PDF.</Claim>
        </p>
      </Witness>
    </article>
  );
}

const QUOTES: WitnessSource[] = [
  {
    id: "quote",
    title: "Quote for a reprint",
    detail: "Northfield Studio, 12 Jan 2027",
    passage: "Winter catalogue, 400 copies from standing plates: £3,360.00. Includes the February paper rise. Price held for thirty days from the date above.",
  },
  {
    id: "invoice",
    title: "INV-2041",
    detail: "Northfield Studio, 30 Nov 2026",
    passage: "Litho print, 400 copies, £3,200.00. Plate 14, retouch and colour, £640.00. Press proofs, run 12, £960.00. Total due £4,800.00.",
  },
  {
    id: "mill",
    title: "Letter from the mill",
    detail: "4 Jan 2027",
    passage: "Thank you for the December order. All uncoated papers go up by 5% on 1 February. Boards stay as they are for now.",
  },
];

/** An answer written by a machine. One of its citations doesn't say what the answer says it does. */
function Answer() {
  return (
    <section aria-label="Question and answer" className="mx-auto w-full max-w-[840px] rounded-[14px] bg-card px-5 pt-6 pb-7 text-card-foreground shadow-(--moon-elevation-sheet) sm:px-9 sm:pt-9 sm:pb-9 lg:px-12">
      <p className="mb-6 text-lg font-medium tracking-[-0.015em]">What would another 400 copies cost us in March?</p>
      <Witness sources={QUOTES} defaultClaim="held">
        <p>
          <Claim id="price" source="quote" quote="Winter catalogue, 400 copies from standing plates: £3,360.00.">
            £3,360.00, or £8.40 a copy
          </Claim>
          . That is £3.60 a copy less than last time, because{" "}
          <Claim id="plates" source="invoice" quote="Plate 14, retouch and colour, £640.00. Press proofs, run 12, £960.00.">
            you won’t pay for plates or proofs again
          </Claim>
          .
        </p>
        <p>
          It already{" "}
          <Claim
            id="rise"
            cites={[
              { source: "quote", quote: "Includes the February paper rise." },
              { source: "mill", quote: "All uncoated papers go up by 5% on 1 February." },
            ]}
          >
            allows for paper going up 5% in February
          </Claim>
          , and{" "}
          <Claim id="held" source="quote" quote="Price held for sixty days">
            the price is held for sixty days
          </Claim>
          , so you have until the middle of March to say yes.
        </p>
        <p>
          <Claim id="same">Most people print the second run on a cheaper paper</Claim>, but you’d lose the black.
        </p>
      </Witness>
    </section>
  );
}

function Proof({ state }: { state: string }) {
  if (state === "answer") return <Answer />;
  if (state === "source") return <Memo key="source" from="survey" />;
  return <Memo key="memo" />;
}

/** Tile: two lines of a page, one of them proved. */
function Tile({ run }: { run: number }) {
  const [claim, setClaim] = useState<string | null>("a");
  useEffect(() => {
    if (!run) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setClaim(null);
    const t = setTimeout(() => setClaim("a"), 420);
    return () => clearTimeout(t);
  }, [run]);
  return (
    <div className="relative flex h-[142px] w-[244px] items-center rounded-[8px] bg-card pr-5 pl-4 shadow-[0_0_0_0.5px_var(--moon-border-strong),var(--moon-elevation-control)]">
      <Witness
        layout="margin"
        sources={[{ id: "s", title: "Reply cards", passage: "77 people still had their copy." }]}
        claim={claim}
        className="mt-1.5 [--witness-gutter:27px] [--witness-leading:20px] [--witness-margin:77px] [--witness-size:12px] [--witness-small:10px]"
      >
        <p>
          Of all who wrote back,{" "}
          <Claim id="a" source="s" quote="77 people still had their copy.">
            four in five still had it
          </Claim>{" "}
          a month later.
        </p>
      </Witness>
    </div>
  );
}

function Default() {
  return (
    <div className="mx-auto w-full max-w-[560px] rounded-lg border border-gray-200 bg-white p-4 text-sm text-gray-800 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-200">
      <p>
        The winter catalogue went to 400 people. Four in five of those who wrote back still had it <span className="align-super text-xs text-blue-600">[1]</span>, and orders were up by a third{" "}
        <span className="align-super text-xs text-blue-600">[2]</span>.
      </p>
      <p className="mt-3 border-t border-gray-200 pt-2 text-xs text-gray-500 dark:border-gray-800">Sources: [1] Reply cards, [2] Order book</p>
    </div>
  );
}

export const demo: Demo = {
  part,
  Proof,
  Tile,
  Default,
};

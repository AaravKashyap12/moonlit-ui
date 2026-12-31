"use client";

import { Search } from "lucide-react";
import { useEffect, useState } from "react";
import { FindInPage } from "@/registry/moonlit/find-in-page";
import type { Demo } from "./types";
import { part } from "@/site/parts/find-in-page";

/** What is pinned up in the kitchen of a house people borrow. */
function House() {
  return (
    <article className="px-9 pb-10 text-[14.5px]/[23px] max-sm:px-5 [&_h3]:mb-1.5 [&_h3]:mt-7 [&_h3]:text-[16px]/[23px] [&_h3]:font-[590] [&_h3]:tracking-[-0.012em] [&_li]:my-1 [&_p]:my-2.5 [&_ul]:my-2.5">
      {/* an h2: this stands on a page that has an h1 of its own */}
      <h2 className="pt-[66px] text-[30px]/[36px] font-[590] tracking-[-0.03em]">The house by the slip</h2>
      <p className="text-muted-foreground">Read this once with your coat on, and once with the kettle on.</p>
      <h3>Getting in</h3>
      <p>The key is under the third flowerpot, not the first two, which are for show. Turn it to the left and lift the door as you push. If it has rained for a week it sticks, and a shoulder does no harm.</p>
      <p>The <b>back door</b> has a bolt at the top that everybody forgets. Please bolt it at night, because the wind knows how to open it.</p>
      <h3>Water</h3>
      <p>The water is turned on under the sink, behind the blue bucket. Turn the red tap a quarter, no more, and wait until the pipes have finished talking.</p>
      <p>Hot water takes twenty minutes. There is enough for two baths or one long one, and then it needs an hour to think about it.</p>
      <h3>Fire</h3>
      <p>Logs are in the lean-to. Take from the left, where they are dry. Open the flue before you light anything, and close it again when the ash is cold.</p>
      <p>Never put it out with water. There is a bucket of sand by the door for that, and a lid that fits.</p>
      <h3>The boat</h3>
      <p>You may take the small one if two of you can swim. The oars are in the hall. Tell somebody when you mean to be back, and be back.</p>
      <p>At low water you will have to carry her down, which is a good reason to look at the tide table on the fridge before you promise anybody a trip.</p>
      <h3>Kitchen</h3>
      <ul>
        <li>The left ring is quick and the right one is slow.</li>
        <li>Salt is in the tin that says sugar.</li>
        <li>Drinking water is from the tap in the pantry, not the one in the yard.</li>
        <li>Knives go in the block, not in the sink, where they wait for you.</li>
      </ul>
      <h3>Quiet hours</h3>
      <p>Sound carries over the bay. After ten the neighbours can hear a cork, and before seven they can hear you look for the coffee.</p>
      <h3>When you leave</h3>
      <p>Strip the beds, empty the fridge, and turn the water off at the red tap. Leave a window open upstairs by the width of a finger.</p>
      <p>Put the key back under the third pot, and write in the book what you saw. Somebody always reads it.</p>
      <h3>If something goes wrong</h3>
      <p>Ada is at the green door, four houses up. She has the other key, a longer ladder, and no patience with people who say they did not want to trouble her.</p>
    </article>
  );
}

function Page({ word, start }: { word: string; start: boolean }) {
  const [open, setOpen] = useState(start);
  const [value, setValue] = useState(word);
  return (
    <div className="mx-auto w-full max-w-[640px]">
      <div className="overflow-clip rounded-[18px] bg-card text-foreground shadow-(--moon-elevation-float)">
        <div className="flex h-[52px] items-center gap-3 border-b ps-5 pe-3 text-[14px]">
          <span className="font-[560]">Kitchen wall</span>
          <button type="button" onClick={() => setOpen(true)} className="ms-auto flex h-9 items-center gap-2 rounded-[10px] px-3 text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring pointer-coarse:h-11"><Search aria-hidden className="size-4" />Find</button>
        </div>
        <div className="h-[500px] overflow-y-auto" tabIndex={0} role="region" aria-label="The house by the slip">
          <FindInPage open={open} onOpenChange={setOpen} value={value} onValueChange={setValue}>
            <House />
          </FindInPage>
        </div>
      </div>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return <Page key={state} start={state !== "page"} word={state === "none" ? "lighthouse" : "water"} />;
}

/** Tile: the page folds round a word, then opens again. */
function Tile({ run }: { run: number }) {
  const [word, setWord] = useState("");
  useEffect(() => {
    if (!run) return;
    setWord("");
    const t = [..."water"].map((_, i, all) => window.setTimeout(() => setWord(all.slice(0, i + 1).join("")), 200 + i * 110));
    t.push(window.setTimeout(() => setWord(""), 3400));
    return () => t.forEach(clearTimeout);
  }, [run]);
  return (
    <div inert className="-mx-14 -my-12 h-[310px] w-[390px] scale-[0.7] overflow-clip rounded-[20px] bg-card text-foreground shadow-(--moon-elevation-float)">
      <FindInPage open={!!word} value={word} hotkey={false}>
        <House />
      </FindInPage>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };

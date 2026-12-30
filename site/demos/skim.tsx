"use client";

import { useEffect, useState } from "react";
import { Skim } from "@/registry/moonlit/skim";
import type { Demo } from "./types";
import { part } from "@/site/parts/skim";

const roof = `The roof of the village hall has let in water since the storm in October, and the buckets in the back room are no longer enough. Two builders have been up to look at it, one in November and one last week. **The whole north side has to come off; it can’t be patched.** Both of them said so without being asked, and neither would promise that a repair would last more than two winters.

The cheaper of the two quotes includes the scaffolding, the slates and taking the old ones away, but not the painting, which we would do ourselves. **It will cost £18,400, and we have £8,947.** That is the sum of the summer fair, the two quizzes and what was left over from the kitchen, less the insurance, which went up again in the spring. The council will give us a pound for every pound we raise after the first ten thousand, up to four thousand.

There was a long talk about when to do it. The playgroup can’t move before the end of April and there is a wedding on the last Saturday in May, so there isn’t much room. **The hall will be shut from 4 to 22 May.** Yoga goes to the school for those weeks, the choir will meet at Tom’s, and the Thursday lunch is looking for a kitchen that can feed thirty.

**We need six people with ladders on Saturday 2 May.** It is a morning’s work to clear the loft and take down the lights, and there will be soup. If you can come, put your name on the list by the door or tell anyone on the committee, and say whether you have a van.`;
const terms = `This is the agreement between you and us about the storage you rent. It starts when you first pay and goes on until one of us ends it, and it takes the place of anything we may have said or written before that. **You can leave at any time, and pay only for the days you used.** Tell us from your account page or by letter, take your things out, and we will send back what is left within ten days.

We may change the price, but not without telling you, and not more than once in any twelve months. **We will write to you 60 days before the price goes up.** If you would rather not pay the new price you can leave before it starts, in the way set out above, and owe us nothing more.

**We don’t insure what you keep here.** Our own policy covers the building and not what is in it, so please ask your insurer to add this address to yours. Nothing alive, nothing that burns easily and nothing that belongs to somebody who doesn’t know it is here may be kept in the unit, and we may open it if we have good reason to think that any of these is inside.`;

function Proof({ state }: { state: string }) {
  if (state === "terms") return <Skim key="terms" text={terms} defaultSkim />;
  return <Skim key="notes" text={roof} />;
}

const bit = `The roof has let in water since October, and the buckets in the back room are no longer enough. **It will cost £18,400.** That is the cheaper of the two quotes, with the slates. **We have £8,947.** The council will give us a pound for every pound we raise.`;
/** Tile: thinned to lines, and back. */
function Tile({ run }: { run: number }) {
  const [on, setOn] = useState(true);
  useEffect(() => {
    if (run) setOn(run % 2 === 0);
  }, [run]);
  return (
    <div inert className="w-[232px] [&_.moon-skim-body]:text-[13.5px]/[21px] [&_.moon-skim-choose]:hidden">
      <Skim text={bit} skim={on} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };

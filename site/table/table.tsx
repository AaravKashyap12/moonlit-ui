"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { Quiet } from "./cell";
import { ButtonCell, CodeCell, ProgressCell, SliderCell, TabsCell, TasksCell } from "./controls";
import { First } from "./first";
import { Thing } from "./things";
import s from "./table.module.css";

/*
 * A table, not a grid. The best of what is in the library lies round a few quiet words, near the size it is, and runs
 * off the edges, because a table is larger than what you can see of it. No boxes and no rules: all the colour on the
 * page is the things' own. The first five are drawn until they are reached for (first.tsx). The rest, under them, lie
 * there as they are, and hands use them until the reader reaches in.
 */
export function Table() {
  const [still, setStill] = useState(false);
  return (
    <Quiet value={still}>
      <section aria-labelledby="table-title" data-still={still || undefined} className={s.table}>
        <First still={still} onStill={setStill} />
        <More />
      </section>
    </Quiet>
  );
}

/** The rest of the table, under the first screen. */
export function More() {
  return (
    <div className={s.more}>
      <Thing id="kanban" w={790} className={s.kanban} />
      <Thing id="notifications" w={400} className={s.notifications} />
      <Thing id="password" w={390} className={s.password} />
      <div className={s.few}><TabsCell /><SliderCell /><CodeCell /></div>
      <Thing id="time" w={360} className={s.time} />
      <Thing id="notification-settings" w={760} className={s.week} />
      <Thing id="range" w={400} className={s.range} />
      <Thing id="bar-chart" w={580} className={s.bars} />
      <Thing id="flow" w={660} className={s.flow} />
      <div className={cn(s.few, s.fewer)}><ButtonCell /><TasksCell /><ProgressCell /></div>
      <Thing id="signature" state="approve" w={400} className={s.signature} />
    </div>
  );
}

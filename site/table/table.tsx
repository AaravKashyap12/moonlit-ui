"use client";

import { useState } from "react";
import { ArrowRight, Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { SOURCE_URL } from "@/site/config";
import { Mark } from "@/site/logo";
import { Quiet } from "./cell";
import { ButtonCell, CodeCell, DialCell, ProgressCell, SkyCell, SliderCell, StarsCell, StepperCell, SwitchCell, TabsCell, TasksCell, TeamCell } from "./controls";
import { Thing } from "./things";
import s from "./table.module.css";

/*
 * A table, not a grid. The best of what is in the library lies round a few
 * quiet words, near the size it is, and runs off the edges, because a table is
 * larger than what you can see of it. No boxes and no rules: all the colour on
 * the page is the things' own. Every one of them works. Hands use them until
 * the reader reaches in.
 */
export function Table() {
  const [still, setStill] = useState(false);
  return (
    <Quiet value={still}>
      <section aria-labelledby="table-title" data-still={still || undefined} className={s.table}>
        <div className={s.first}>
          <div className={s.words}>
            <p className={s.brand}><Mark small className="size-[22px]" />Moonlit UI</p>
            <h1 id="table-title" className={s.head}>Try it <span>before <br />you copy it.</span></h1>
            <p className={s.sub}>Free, <a href={SOURCE_URL}>open-source</a> React components. Everything on this table works, so pick something up.</p>
            <div className={s.go}>
              <a href="/components" className={cn(s.button, s.main)}>Browse components<ArrowRight aria-hidden /></a>
              <a href="#ask" className={cn(s.button, s.plain)}>Ask your agent</a>
            </div>
            <button type="button" aria-pressed={still} onClick={() => setStill(!still)} className={s.still}>
              {still ? <Play aria-hidden /> : <Pause aria-hidden />}
              {still ? "Start the hands" : "Stop the hands"}
            </button>
          </div>
          <Thing id="weather" w={560} z={0.7} className={s.weather} />
          <Thing id="globe" w={520} className={s.globe} />
          <SwitchCell className={s.quiet} />
          <StepperCell className={s.count} />
          <DialCell className={s.dial} />
          <TeamCell className={s.team} />
          <SkyCell className={s.sky} />
          <StarsCell className={s.stars} />
          <Thing id="turntable" w={560} className={s.turntable} />
          <Thing id="loupe" w={640} z={0.68} className={s.loupe} />
          <Thing id="seats" w={440} z={0.84} className={s.seats} />
        </div>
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

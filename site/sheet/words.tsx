"use client";

import { useRef } from "react";
import { LINES } from "./tries";
import { ArrowRight, Pause, Play } from "lucide-react";
import { partById } from "@/site/catalogue";
import { CopyLine } from "@/site/copy-line";
import { Mark } from "@/site/logo";
import { installCommand } from "@/site/prompt";
import { useLast } from "./last";
import w from "./words.module.css";

/*
 * The middle of the first screen. The command is always the one for the part
 * that was used last, by a hand or by the reader.
 */
export function Words({ still, onStill, v }: { v: number; still: boolean; onStill: (still: boolean) => void }) {
  const reading = useRef(false);
  const id = useLast("dial", reading);
  const command = installCommand(id);
  const [tool, link] = command.split(/(?=https?:)/), [host, file] = link.split(/(?<=\/r\/)/);
  const hold = (on: boolean) => () => void (reading.current = on);
  return (
    <div className={w.words} data-v={v}>
      <p className={w.brand}><Mark className="size-[24px]" />Moonlit UI</p>
      <h1 className={w.head}>{LINES[v - 1]}</h1>
      <p className={w.sub}>Free, open-source React components. Everything on this page is real, so go ahead and use it.</p>
      <div className={w.go}>
        <a href="/components" className={w.browse}>Browse components<ArrowRight aria-hidden /></a>
        <a href="#ask" className={w.ask}>Ask your agent</a>
      </div>
      <div className={w.command} onPointerEnter={hold(true)} onPointerLeave={hold(false)} onFocus={hold(true)} onBlur={hold(false)}>
        <CopyLine value={command} bare>
          <span className="whitespace-pre max-[1100px]:hidden">{tool}</span>
          <span>{host}</span>
          <span key={id} className={w.part}>{file.replace(/\.json$/, "")}</span>.json
        </CopyLine>
        <span className="sr-only">Adds {partById[id].name}, the part used last.</span>
      </div>
      <button type="button" aria-pressed={still} onClick={() => onStill(!still)} className={w.still}>
        {still ? <Play aria-hidden /> : <Pause aria-hidden />}
        {still ? "Start the hands" : "Stop the hands"}
      </button>
    </div>
  );
}

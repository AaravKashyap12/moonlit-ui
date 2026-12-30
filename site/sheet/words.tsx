"use client";

import { useRef } from "react";
import { ArrowRight, Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { partById } from "@/site/catalogue";
import { CopyLine } from "@/site/copy-line";
import { Mark } from "@/site/logo";
import { installCommand } from "@/site/prompt";
import { useLast } from "./last";
import styles from "./sheet.module.css";

/*
 * The middle of the first screen. The type is set large and to the left, like
 * a poster, and what can be pressed is ruled off by the sheet itself. The
 * command is always the one for the part that was used last: touch something,
 * and here is how to take it.
 */
export function Words({ still, onStill }: { still: boolean; onStill: (still: boolean) => void }) {
  const reading = useRef(false);
  const id = useLast("dial", reading);
  const command = installCommand(id);
  const [tool, link] = command.split(/(?=https?:)/), [host, file] = link.split(/(?<=\/r\/)/);
  const hold = (on: boolean) => () => void (reading.current = on);
  return (
    <div className={styles.words}>
      <div className={styles.top}>
        <p className={styles.name_}><Mark className="size-[26px]" />Moonlit UI</p>
        <button type="button" aria-pressed={still} onClick={() => onStill(!still)} className={styles.still}>
          {still ? <Play aria-hidden /> : <Pause aria-hidden />}
          {still ? "Start the hands" : "Stop the hands"}
        </button>
      </div>
      <h1 className={styles.head}>Everything on this page works.</h1>
      <p className={styles.sub}>Free, open-source React components. Use one, then take it with you.</p>
      <div className={styles.foot}>
        <div className={styles.command} onPointerEnter={hold(true)} onPointerLeave={hold(false)} onFocus={hold(true)} onBlur={hold(false)}>
          <CopyLine value={command} bare>
            <span className={styles.tool}>{tool}</span>
            <span className={styles.host}>{host}</span>
            <span key={id} className={styles.part}>{file.replace(/\.json$/, "")}</span>.json
          </CopyLine>
          <span className="sr-only">Adds {partById[id].name}, the part used last.</span>
        </div>
        <a href="/components" className={cn(styles.browse, "group/b")}>Browse components<ArrowRight aria-hidden /></a>
      </div>
    </div>
  );
}

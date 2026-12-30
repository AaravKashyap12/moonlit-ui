"use client";

import { useEffect, useRef, useState } from "react";
import { ShortcutRecorder, type ShortcutUse } from "@/registry/moonlit/shortcut-recorder";
import type { Demo } from "@/site/demos/types";
import { part } from "@/site/parts/shortcut";

const used: ShortcutUse[] = [
  ["mod+s", "Save"], ["mod+c", "Copy"], ["mod+v", "Paste"], ["mod+x", "Cut"], ["mod+z", "Undo"], ["mod+a", "Select all"], ["mod+f", "Find"], ["mod+p", "Print"], ["mod+b", "Bold"], ["mod+i", "Italic"], ["mod+u", "Underline"], ["mod+d", "Duplicate"], ["mod+,", "Settings"], ["mod+/", "Show all shortcuts"], ["mod+[", "Back"], ["mod+]", "Forward"], ["mod+1", "Letters"], ["mod+2", "Calendar"], ["mod+3", "People"], ["mod+enter", "Send"],
  ["mod+shift+z", "Redo"], ["mod+shift+v", "Paste without style"], ["mod+shift+d", "Dark mode"], ["mod+shift+s", "Save a copy"], ["mod+shift+f", "Find everywhere"],
  ["mod+alt+1", "Heading"], ["mod+alt+2", "Smaller heading"], ["alt+enter", "New line"],
].map(([keys, label]) => ({ keys, label }));

function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto w-full max-w-[430px]">
      <ShortcutRecorder key={state} label={state === "clash" ? "Go to today" : "Open search"} taken={used} defaultValue={state === "set" ? "mod+k" : state === "clash" ? "mod+d" : ""} />
    </div>
  );
}

const values = ["mod+k", "mod+shift+j", "mod+alt+t"];

/** Tile: another shortcut goes in, and other keys are free with it. */
function Tile({ run }: { run: number }) {
  const [i, setI] = useState(0);
  const last = useRef(0);
  useEffect(() => {
    if (run === last.current) return;
    last.current = run;
    setI((n) => (n + 1) % values.length);
  }, [run]);
  return (
    <div className="w-[400px]" style={{ zoom: 0.66 }}>
      <ShortcutRecorder label="Open search" taken={used} value={values[i]} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };

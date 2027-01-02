import { useEffect, useRef, useState } from "react";

/* What a tile in the catalogue does when it is pointed at. `run` goes up by one each time. */

/** True from the moment the tile is pressed, for `ms`. */
export function usePressed(run: number, ms: number) {
  const [pressed, setPressed] = useState(false);
  useEffect(() => {
    if (!run) return;
    setPressed(true);
    const t = setTimeout(() => setPressed(false), ms);
    return () => clearTimeout(t);
  }, [run, ms]);
  return pressed;
}

/** Which of `n` things the tile shows: the first to begin with, and the next each time it is pressed. */
export function useNext(run: number, n: number) {
  const [i, setI] = useState(0);
  const last = useRef(0);
  useEffect(() => {
    if (run === last.current) return;
    last.current = run;
    setI((i) => (i + 1) % n);
  }, [run, n]);
  return i;
}

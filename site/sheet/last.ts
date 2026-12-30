import { useEffect, useRef, useState } from "react";

/* The part that was used last, by a hand or by the reader. The command in the middle of the sheet is always for that one. */

type Heard = (id: string, reader: boolean) => void;
const heard = new Set<Heard>();
export const used: Heard = (id, reader) => heard.forEach((f) => f(id, reader));

/** `still`: it stays as it is, because the reader is about to copy it. */
export function useLast(first: string, still: React.RefObject<boolean>) {
  const [id, setId] = useState(first);
  const theirs = useRef(-Infinity), at = useRef(-Infinity);
  useEffect(() => {
    const hear: Heard = (next, reader) => {
      const now = performance.now();
      if (still.current) return;
      // the reader comes first, and is not talked over for a while; the hands take turns, and not too fast to read
      if (reader) theirs.current = now;
      else if (now - theirs.current < 9000 || now - at.current < 2600) return;
      at.current = now;
      setId(next);
    };
    heard.add(hear);
    return () => void heard.delete(hear);
  }, [still]);
  return id;
}

"use client";

import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { LightPart } from "@/site/light";
import type { PartMeta } from "@/site/parts/types";
import { sheet } from "@/site/moon";
import type { Demo } from "./types";

/*
 * Demos whose code arrives only when it is needed.
 *
 * The server renders every demo a page shows, so its place and its look are in
 * the first paint. The browser leaves that markup exactly as it is, fetches the
 * part's code as the reader comes within a screen of it, and puts the live one
 * in its place. A page pays for the parts it shows, however many there are.
 *
 * This is done by hand rather than with Suspense: React sends large Suspense
 * content after the page and reveals it a second later, which moves everything
 * below it.
 */

const server: Record<string, Demo> | null =
  typeof window === "undefined"
    ? { ...(require("./all") as typeof import("./all")).all, "small-things": (require("@/site/home/small-things") as typeof import("@/site/home/small-things")).demo }
    : null;
const loaded = new Map<string, Demo>();

/** On a page that shows only a few parts, true: each comes to life in a quiet moment soon after the page has loaded, one at a time, so none has to while the reader is scrolling. */
export const WhenIdle = createContext(false);
let queue: Promise<unknown> = Promise.resolve();
const quiet = () => (queue = queue.then(() => new Promise((r) => ("requestIdleCallback" in window ? requestIdleCallback(r, { timeout: 2500 }) : setTimeout(r, 200)))));

/** The parts whose styles the page has brought itself, in one sheet. Any other brings its own. */
export const Dressed = createContext<ReadonlySet<string> | null>(null);
/** On the page with all of the parts, which has only the first group's at first: the rest of the styles, asked for once. */
let everything: Promise<void> | null = null;
export const dressAll = () =>
  (everything ??= new Promise((ok) => {
    const link = Object.assign(document.createElement("link"), { rel: "stylesheet", href: sheet("all") });
    link.onload = link.onerror = () => ok();
    document.head.append(link);
  }));
export const Catalogue = createContext(false);
/** What a part has to have on before it is seen. */
function Styles({ id }: { id: string }) {
  const dressed = useContext(Dressed), catalogue = useContext(Catalogue);
  return dressed?.has(id) || catalogue ? null : <link rel="stylesheet" href={sheet(id)} precedence="moon" />;
}

/** Parts that come near together are put in one at a time, with a breath for the browser after each: a dozen in one go is a page that hangs. */
let line: Promise<unknown> = Promise.resolve();
const inTurn = (put: () => void) =>
  void (line = line.then(() => {
    put();
    return new Promise((r) => (document.hidden ? setTimeout(r, 0) : requestAnimationFrame(() => setTimeout(r, 0))));
  }));

const never = () => () => {};

function useDemo(id: string, load: () => Promise<{ demo: Demo }>) {
  // true only while React is taking over markup the server sent
  const hydrating = !useSyncExternalStore(never, () => true, () => false);
  const [still] = useState(hydrating);
  const [demo, setDemo] = useState<Demo | null>(() => server?.[id] ?? (hydrating ? null : (loaded.get(id) ?? null)));
  const host = useRef<HTMLDivElement>(null);
  const whenIdle = useContext(WhenIdle);
  // in the catalogue a part measures itself only once it is dressed
  const catalogue = useContext(Catalogue), dressed = useContext(Dressed);
  const undressed = catalogue && !dressed?.has(id);

  useEffect(() => {
    if (demo) return;
    let here = true;
    const wake = () =>
      void Promise.all([load(), undressed && dressAll()]).then(([m]) => {
        loaded.set(id, m.demo);
        // one that was asked for by name is wanted now; the rest wait their turn
        if (!still) here && setDemo(m.demo);
        else inTurn(() => here && setDemo(m.demo));
      });
    // the host is display: contents, so watch what it holds; with nothing to watch, it was just asked for
    const seen = still ? host.current?.firstElementChild : null;
    if (!seen) {
      wake();
      return () => void (here = false);
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        wake();
      },
      { rootMargin: "900px 0px" },
    );
    io.observe(seen);
    if (whenIdle) void quiet().then(() => here && wake());
    return () => {
      here = false;
      io.disconnect();
    };
  }, [demo, id, load, still, whenIdle, undressed]);

  return { demo, host, still };
}

/** The server's markup, left alone until the live part replaces it. */
function Still({ host }: { host: React.Ref<HTMLDivElement> }) {
  return <div key="still" ref={host} className="contents" suppressHydrationWarning dangerouslySetInnerHTML={{ __html: "" }} />;
}

export function lazyDemo(part: Pick<LightPart, "id">, load: () => Promise<{ demo: Demo }>): Demo {
  return {
    part: part as unknown as PartMeta,
    Proof: function Proof(props) {
      const { demo, host } = useDemo(part.id, load);
      return (
        <>
          <Styles id={part.id} />
          {demo ? (
            <div key="live" className="contents">
              <demo.Proof {...props} />
            </div>
          ) : (
            <Still host={host} />
          )}
        </>
      );
    },
    Tile: function Tile(props) {
      const { demo, host } = useDemo(part.id, load);
      return (
        <>
          <Styles id={part.id} />
          {demo ? (
            <div key="live" className="contents">
              <demo.Tile {...props} />
            </div>
          ) : (
            <Still host={host} />
          )}
        </>
      );
    },
  };
}

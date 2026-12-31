"use client";

import { Archive, Check, FolderOpen, Undo2, Unlink2 } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { Tabs, TabsList, TabsTab } from "./tabs";
import "./moonlit.css";
import "./block.css";
import "./file-library.css";

/*
 * A file library that knows which one is the real one.
 *
 * Everybody has “poster final”, “poster FINAL (1)” and “poster v3 edited”, and the question is always the same. So
 * files whose names only differ by such words are put in one pile, with the newest on top. Press a pile and it is
 * spread out in the order it was made. When the one called “final” isn’t the last, it says so, because that is the
 * one somebody is about to send to the printer.
 */

export type LibraryFile = {
  id: string;
  /** As it is on the disk, mess and all. */
  name: string;
  modified: Date;
  who?: string;
  /** In bytes. */
  size?: number;
  /** A checksum, if you have one: two files with the same are the same file twice. */
  hash?: string;
  /** Keep it in this pile, whatever it is called. */
  pile?: string;
  picture?: React.ReactNode;
  /** The paper’s shape: width over height. */
  shape?: number;
};
export type FileLibraryProps = Omit<React.ComponentProps<"section">, "children"> & {
  files?: LibraryFile[];
  defaultView?: "things" | "files";
  defaultOpen?: string;
  onOpenFile?: (file: LibraryFile) => void;
  /** Somebody said that another one is the real one. */
  onReal?: (file: LibraryFile) => void;
  /** Somebody took a file out of its pile. */
  onApart?: (file: LibraryFile) => void;
  /** The older ones were put away, or taken out again. */
  onAway?: (files: LibraryFile[], away: boolean) => void;
  locale?: string;
};

/* the words people add to a name when they are done with a thing, or think they are */
const TAIL = /[\s(\[]*(?:\b(?:final|finished|latest|newest|new|old|older|edited|edit|draft|copy|signed|approved|fixed|real|last|use this|this one|print|printed)(?:[\s.]*\d{1,2})?|\bv(?:er(?:sion)?)?\s?\d+(?:\.\d+)*|\(\d+\)|\b(?:19|20)\d\d \d\d \d\d|\b\d{1,2} (?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*)[\s)\]]*$/i;
const SAID_SO = /final|finished|latest|use this|this one|approved/i;
const bare = (name: string) => name.replace(/\.[a-z0-9]{1,5}$/i, "");
/** What a file is of, without what was added to say which one it is. */
export function thing(name: string) {
  let s = bare(name).replace(/[_\-.]+/g, " ").replace(/\s+/g, " ").trim().replace(/^copy( \d+)? of /i, "");
  for (let i = 0; i < 8; i++) {
    const next = s.replace(TAIL, "").trim();
    if (!next || next === s) break;
    s = next;
  }
  return s;
}

const NUMBERS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];
const many = (n: number, small = false) => (small ? (NUMBERS[n]?.toLowerCase() ?? n) : (NUMBERS[n] ?? n));
/** How the papers underneath have slipped: always the same for the same place in the pile. */
const SLIP = [
  [0, 0, 0],
  [5, -2, 3.2],
  [-6, -1, -3.6],
  [8, 1, 5.4],
  [-9, 2, -5],
];

type Pile = { key: string; title: string; files: LibraryFile[]; real: LibraryFile; note: string | null };

/** Your files, or the things they are versions of. */
export function FileLibrary({ files = SAMPLE_FILES, defaultView = "things", defaultOpen, onOpenFile, onReal, onApart, onAway, locale = "en-GB", className, ...props }: FileLibraryProps) {
  const id = useId();
  const reduced = useReducedMotion();
  const box = useRef<HTMLElement>(null);
  const before = useRef<Map<string, DOMRect> | null>(null);
  const [view, setView] = useState(defaultView);
  const [open, setOpen] = useState<string | null>(defaultOpen ?? null);
  const [picked, setPicked] = useState<string | null>(null);
  const [real, setReal] = useState<Record<string, string>>({});
  const [apart, setApart] = useState<string[]>([]);
  const [away, setAway] = useState<string[]>([]);

  const piles = useMemo(() => {
    const map = new Map<string, LibraryFile[]>();
    for (const f of files) {
      const key = apart.includes(f.id) ? f.id : (f.pile ?? thing(f.name).toLowerCase());
      map.set(key, [...(map.get(key) ?? []), f]);
    }
    return [...map]
      .map(([key, list]): Pile => {
        const sorted = [...list].sort((a, b) => b.modified.getTime() - a.modified.getTime());
        const top = sorted.find((f) => f.id === real[key]) ?? sorted[0];
        const said = sorted.find((f) => SAID_SO.test(bare(f.name)));
        const after = said ? sorted.indexOf(said) : 0;
        const name = list.length === 1 ? bare(list[0].name) : thing(sorted.reduce((a, f) => (f.name.length < a.name.length ? f : a)).name);
        return {
          key,
          title: name.charAt(0).toUpperCase() + name.slice(1),
          files: sorted,
          real: top,
          note: said && after > 0 && top !== said ? `The one called “${bare(said.name)}” isn’t the last. ${many(after)} came after it.` : null,
        };
      })
      .sort((a, b) => b.real.modified.getTime() - a.real.modified.getTime());
  }, [files, apart, real]);
  const wrong = piles.filter((p) => p.note).length;
  const flat = useMemo(() => [...files].sort((a, b) => a.name.localeCompare(b.name, locale, { numeric: true })), [files, locale]);

  const day = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long" });
  const brief = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" });
  const weight = (n: number) => (n > 1e6 ? `${(n / 1e6).toLocaleString(locale, { maximumFractionDigits: 1 })} MB` : `${Math.max(1, Math.round(n / 1e3)).toLocaleString(locale)} KB`);

  /* every paper is remembered by where it lies, and goes from there to where it lies next */
  const remember = () => {
    const map = new Map<string, DOMRect>();
    box.current?.querySelectorAll<HTMLElement>("[data-file]").forEach((el) => map.set(el.dataset.file!, el.getBoundingClientRect()));
    before.current = map;
  };
  useLayoutEffect(() => {
    const from = before.current;
    before.current = null;
    if (!from || reduced) return;
    const spread = box.current?.querySelector("[data-spread]");
    const papers = spread ? spread.querySelectorAll<HTMLElement>("[data-file]") : box.current?.querySelectorAll<HTMLElement>("[data-file]");
    // one that lay too deep in the pile to be seen comes from under the top one
    const top = open ? piles.find((p) => p.key === open)?.real.id : undefined;
    const row = spread?.querySelector<HTMLElement>(".moon-files-scroll");
    row?.setAttribute("data-arriving", "");
    const landed = setTimeout(() => row?.removeAttribute("data-arriving"), 800);
    [...(papers ?? [])].forEach((el, i) => {
      const a = from.get(el.dataset.file!) ?? (spread && top ? from.get(top) : undefined);
      const b = el.getBoundingClientRect();
      if (!a || !b.width) return;
      const [x, y] = [a.x + a.width / 2 - b.x - b.width / 2, a.y + a.height / 2 - b.y - b.height / 2];
      if (Math.abs(x) + Math.abs(y) < 2) return;
      el.animate([{ translate: `${x}px ${y}px`, scale: String(a.width / b.width) }, { translate: "0 0", scale: "1" }], { duration: 640, delay: Math.min(i, 12) * 18, easing: "cubic-bezier(0.2, 0.8, 0.12, 1)", fill: "backwards" });
    });
    return () => {
      clearTimeout(landed);
      row?.removeAttribute("data-arriving");
    };
    // only when the papers have somewhere new to be
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, open, reduced]);

  const look = (key: string | null) => {
    remember();
    setPicked(null);
    setOpen(key);
  };
  const paper = (f: LibraryFile, i = 0, size = 96) => {
    const shape = f.shape ?? 0.75;
    const [w, h] = shape < 1 ? [size * shape, size] : [size, size / shape];
    const [x, y, r] = SLIP[i] ?? SLIP[4];
    return (
      <span key={f.id} data-file={f.id} aria-hidden className="moon-files-paper" data-under={i ? "" : undefined} style={{ "--w": `${w}px`, "--h": `${h}px`, "--x": `${x}px`, "--y": `${y}px`, "--r": `${r}deg`, zIndex: 9 - i } as React.CSSProperties}>
        {f.picture ?? <Plain name={f.name} />}
      </span>
    );
  };

  return (
    <section ref={box} data-slot="moon-file-library" aria-label="Files" className={cn("moon-tray @container min-w-0 [overflow-wrap:anywhere] text-[13px]/[19px] tracking-[-0.006em] text-foreground", className)} {...props}>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 px-3 pt-3 pb-4 @[560px]:px-4 @[560px]:pt-4">
        <div className="min-w-0 flex-1 basis-[280px]">
          <h2 className="text-[clamp(21px,2.9cqw,28px)] leading-[1.16] font-[580] tracking-[-0.032em]">
            {files.length === piles.length ? `${files.length} files` : `${files.length} files, but only ${many(piles.length, true)} things`}
          </h2>
          <p className="mt-1 text-pretty text-muted-foreground">
            {wrong ? `In ${many(wrong, true)} of them, the one called final isn’t the last.` : files.length === piles.length ? "No two of them are versions of the same thing." : "Versions of the same thing are together, and the newest is on top."}
          </p>
        </div>
        <Tabs
          value={view}
          onValueChange={(v) => {
            remember();
            setOpen(null);
            setView(v as "things" | "files");
          }}
          className="gap-0"
        >
          <TabsList aria-label="How to show them">
            <TabsTab value="files">Every file</TabsTab>
            <TabsTab value="things">In piles</TabsTab>
          </TabsList>
        </Tabs>
      </div>

      {view === "files" ? (
        <ul className="moon-files">
          {flat.map((f) => (
            <li key={f.id}>
              <button type="button" className="moon-files-item moon-panel px-3 pt-1.5 pb-3" onClick={() => onOpenFile?.(f)}>
                <span className="moon-files-stack">{paper(f)}</span>
                <span className="mt-1 text-[13px]/[18px] font-[520]">{f.name}</span>
                <span className="text-[12px]/[17px] text-muted-foreground tabular-nums">{brief.format(f.modified)}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="moon-files">
          {piles.map((p) => {
            const others = p.files.filter((f) => f !== p.real);
            const seen = others.filter((f) => !away.includes(f.id));
            const is = open === p.key;
            const one = p.files.find((f) => f.id === picked) ?? p.real;
            return [
              <li key={p.key}>
                <button
                  type="button"
                  aria-expanded={p.files.length > 1 ? is : undefined}
                  aria-controls={is ? `${id}-spread` : undefined}
                  data-open={is ? "" : undefined}
                  className="moon-files-item moon-panel px-3 pt-1.5 pb-3"
                  onClick={() => (p.files.length > 1 ? look(is ? null : p.key) : onOpenFile?.(p.real))}
                >
                  <span className="moon-files-stack">
                    {paper(p.real)}
                    {seen.slice(0, 4).map((f, i) => paper(f, i + 1))}
                  </span>
                  <span className="mt-1 text-[14px]/[19px] font-[560] tracking-[-0.01em]">{p.title}</span>
                  <span className="text-[12px]/[17px] text-muted-foreground tabular-nums">
                    {brief.format(p.real.modified)}
                    {p.files.length > 1 && `, ${many(p.files.length, true)} versions`}
                  </span>
                  {p.note && <span className="mt-0.5 text-[12px]/[17px] font-[520] text-(--moon-warning)">“Final” isn’t the last</span>}
                </button>
              </li>,
              is && (
                <li key={`${p.key}-spread`} id={`${id}-spread`} data-spread="" className="moon-files-spread moon-panel px-3 pt-3.5 pb-3.5 @[560px]:px-4 @[560px]:pt-4">
                  <h3 className="px-1 text-[15px]/[21px] font-[570] tracking-[-0.014em]">{p.title}</h3>
                  <p className={cn("mt-0.5 px-1 text-pretty", p.note ? "text-(--moon-warning)" : "text-muted-foreground")}>
                    {p.note ?? (p.real !== p.files[0] ? `You said this is the real one. ${many(p.files.indexOf(p.real))} came after it.` : `${many(p.files.length)} versions since ${day.format(p.files[p.files.length - 1].modified)}, the newest first.`)}
                  </p>
                  <div className="moon-files-scroll -mx-1 mt-3 px-1 py-1" role="group" aria-label={`Versions of ${p.title}, the newest first`}>
                    {p.files.map((f) => {
                      const twin = f.hash ? p.files.find((x) => x.hash === f.hash && x.modified <= f.modified && x !== f) : undefined;
                      return (
                        <button key={f.id} type="button" aria-pressed={one === f} className="moon-files-version" onClick={() => setPicked(f.id)}>
                          <span className={cn("moon-files-stack transition-opacity duration-300", away.includes(f.id) && "opacity-35")}>{paper(f)}</span>
                          <span className="mt-1.5 text-[13px]/[18px] font-[530]">{f.name}</span>
                          <span className="mt-0.5 text-[12px]/[16px] text-muted-foreground tabular-nums">{[brief.format(f.modified), f.who].filter(Boolean).join(", ")}</span>
                          {f.size && !twin && f !== p.real && !away.includes(f.id) && <span className="text-[12px]/[16px] text-muted-foreground tabular-nums">{weight(f.size)}</span>}
                          {f === p.real && (
                            <span className="flex items-center gap-1 text-[12px]/[16px] font-[560] text-(--moon-success)">
                              <Check className="size-3.5" strokeWidth={2.6} aria-hidden /> The real one
                            </span>
                          )}
                          {twin && f !== p.real && <span className="text-[12px]/[16px] text-muted-foreground">The same file twice</span>}
                          {away.includes(f.id) && <span className="text-[12px]/[16px] text-muted-foreground">Put away</span>}
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border/70 px-1 pt-3">
                    {onOpenFile && (
                      <Button size="sm" register={false} onClick={() => onOpenFile(one)}>
                        <FolderOpen /> Open
                      </Button>
                    )}
                    {one !== p.real && (
                      <Button
                        variant="secondary"
                        size="sm"
                        register={false}
                        onClick={() => {
                          remember();
                          setReal((r) => ({ ...r, [p.key]: one.id }));
                          setAway((a) => a.filter((x) => x !== one.id));
                          onReal?.(one);
                        }}
                      >
                        <Check /> This is the real one
                      </Button>
                    )}
                    <Button
                      variant="secondary"
                      size="sm"
                      register={false}
                      onClick={() => {
                        setApart((a) => [...a, one.id]);
                        setPicked(null);
                        if (p.files.length <= 2) setOpen(null);
                        onApart?.(one);
                      }}
                    >
                      <Unlink2 /> It’s something else
                    </Button>
                    {others.length > 0 && (
                      <Button
                        variant="ghost"
                        size="sm"
                        register={false}
                        className="ms-auto"
                        onClick={() => {
                          const ids = others.map((f) => f.id);
                          const put = seen.length > 0;
                          setAway((a) => (put ? [...new Set([...a, ...ids])] : a.filter((x) => !ids.includes(x))));
                          onAway?.(others, put);
                        }}
                      >
                        {seen.length ? <Archive /> : <Undo2 />} {seen.length ? `Put the other ${others.length === 1 ? "" : many(others.length, true)} away`.replace("  ", " ") : "Get them out again"}
                      </Button>
                    )}
                  </div>
                </li>
              ),
            ];
          })}
        </ul>
      )}
    </section>
  );
}

/** A paper nobody has given a picture: it says at least what kind of file it is. */
function Plain({ name }: { name: string }) {
  const kind = name.match(/\.([a-z0-9]{1,5})$/i)?.[1].toUpperCase() ?? "";
  return (
    <svg viewBox="0 0 84 112" fill="none">
      <path d="M12 18h38M12 27h54M12 36h48M12 45h54M12 54h30" stroke="#26282e" strokeOpacity=".16" strokeWidth="2.4" strokeLinecap="round" />
      <text x="11" y="99" fontSize={kind.length > 4 ? 15 : 19} fontWeight="700" letterSpacing="-.6" fill="#26282e" fillOpacity=".72">
        {kind}
      </text>
    </svg>
  );
}

/* ---- a sample folder, as they really are. Every paper is drawn, so that you can see what changed ---- */
const INK = "#26282e";
const lines = (y: number, n: number, w = 60, x = 12, gap = 5) => Array.from({ length: n }, (_, i) => <path key={`${y}-${i}`} d={`M${x} ${y + i * gap}h${i === n - 1 ? w * 0.6 : w - ((i * 7) % 9)}`} stroke="#26282e" strokeOpacity=".32" strokeWidth="1.5" />);
/** A poster, from the first pencil to the night it became. */
function Poster({ at }: { at: 1 | 2 | 3 | 4 | 5 }) {
  const night = at === 5;
  const [sky, sea, boat] = at === 1 ? ["none", "none", "none"] : night ? ["#14213f", "#0d1730", "#e3574a"] : at === 2 ? ["#dcebf2", "#7fb3c8", "#26282e"] : ["#f7e3bd", "#2f7f8f", "#c8402f"];
  const pencil = at === 1 ? { stroke: "#26282e", strokeOpacity: 0.5, strokeWidth: 0.9 } : {};
  const x = at === 4 ? 16 : at === 5 ? 6 : 0;
  return (
    <svg viewBox="0 0 84 112">
      <rect width="84" height="112" fill={sky === "none" ? "#fdfdfb" : sky} />
      {at === 1 && <path d="M8 74h68M8 102h68M42 8v96" stroke="#3a63d8" strokeOpacity=".3" strokeWidth=".7" strokeDasharray="2 2" />}
      {(at === 3 || at === 4) && <circle cx="60" cy="42" r="10" fill="#e8873a" />}
      {night && (<><circle cx="61" cy="32" r="8.5" fill="#f6ecc9" /><circle cx="65" cy="29.5" r="7.4" fill={sky} />{[[14, 38], [30, 28], [45, 47], [72, 54], [20, 57]].map(([a, b]) => <circle key={a} cx={a} cy={b} r=".9" fill="#f6ecc9" />)}</>)}
      <rect y="74" width="84" height="38" fill={sea} {...pencil} />
      {night && [79, 84, 90, 97].map((y, i) => <path key={y} d={`M${56 - i * 3} ${y}h${12 + i * 5}`} stroke="#f6ecc9" strokeOpacity={0.8 - i * 0.16} strokeWidth="1.6" />)}
      <g transform={`translate(${x} 0)`}>
        <path d="M14 70h32l-5 9H19z" fill={boat} {...pencil} />
        <path d="M29 70V44l14 21H31" fill={at === 1 ? "none" : "#fbfbf7"} stroke={at === 1 ? INK : night ? "#fbfbf7" : INK} strokeOpacity={at === 1 ? 0.5 : 1} strokeWidth="1" />
      </g>
      {at === 1 ? <path d="M8 12h52v11H8zM8 28h30" fill="none" stroke={INK} strokeOpacity=".5" strokeWidth=".9" /> : (
        <text x="7" y="22" fontSize={at === 2 ? 12 : 15.2} fontWeight="800" letterSpacing="-.7" fill={night ? "#f6ecc9" : INK}>Harbour</text>
      )}
      {at > 2 && <text x="7" y="106" fontSize="6.2" fontWeight="600" fill="#fbfbf7">{night ? "Open at night, all of June" : "Open day, 6 June"}</text>}
    </svg>
  );
}
function Sheet({ rows, tint = "#dbe6fb", total }: { rows: number; tint?: string; total?: string }) {
  return (
    <svg viewBox="0 0 112 84">
      <rect width="112" height="12" fill={tint} />
      <path d="M0 12.5h112M34 0v84M60 0v84M86 0v84" stroke="#26282e" strokeOpacity=".16" />
      {Array.from({ length: rows }, (_, i) => (
        <g key={i} stroke="#26282e" strokeWidth="1.6">
          <path d={`M0 ${22.5 + i * 10}h112`} strokeOpacity=".1" strokeWidth="1" />
          <path d={`M5 ${17.5 + i * 10}h${14 + ((i * 11) % 11)}M41 ${17.5 + i * 10}h${9 + ((i * 5) % 7)}M67 ${17.5 + i * 10}h${8 + ((i * 7) % 8)}M94 ${17.5 + i * 10}h12`} strokeOpacity=".36" />
        </g>
      ))}
      {total && <><rect x="86" y={12.5 + rows * 10} width="26" height="10" fill={total} fillOpacity=".25" /><path d={`M92 ${17.5 + rows * 10}h15`} stroke={total} strokeWidth="2.4" /></>}
    </svg>
  );
}
function Letter({ signed, long }: { signed?: boolean; long?: boolean }) {
  return (
    <svg viewBox="0 0 84 112" fill="none">
      <path d="M50 12h22M50 17h16" stroke="#26282e" strokeOpacity=".32" strokeWidth="1.5" />
      {lines(32, 1, 34)}{lines(41, long ? 5 : 4)}{lines(long ? 70 : 65, long ? 4 : 3)}
      {signed && <path d="M12 97c5-9 8-11 8-6s-4 8-1 6 6-9 8-8-2 7 1 6 5-7 7-6 0 5 3 4 4-3 9-3" stroke="#2b4fc4" strokeWidth="1.5" strokeLinecap="round" />}
    </svg>
  );
}
function Mark({ at }: { at: 1 | 2 | 3 }) {
  return (
    <svg viewBox="0 0 100 100" fill="none">
      {at === 1 && <><circle cx="50" cy="50" r="27" stroke={INK} strokeWidth="5" /><path d="M29 57c7-7 14-7 21 0s14 7 21 0" stroke={INK} strokeWidth="5" /></>}
      {at === 2 && <><circle cx="50" cy="50" r="29" fill="#2f5ef0" /><path d="M23 57c9-8 18-8 27 0s18 8 27 0" stroke="#fdfdfb" strokeWidth="6" /></>}
      {at === 3 && <><path d="M21 52a29 29 0 0 1 58 0z" fill="#e8873a" /><path d="M17 62c11-8 22-8 33 0s22 8 33 0M25 75c8-6 17-6 25 0s17 6 25 0" stroke="#17477e" strokeWidth="6" strokeLinecap="round" /></>}
    </svg>
  );
}
const Quay = ({ dusk }: { dusk?: boolean }) => (
  <svg viewBox="0 0 112 76">
    <rect width="112" height="76" fill={dusk ? "#f0b48c" : "#bcd9e8"} />
    <path d="M0 40L18 30L34 37L58 26L84 38L112 31V50H0Z" fill={dusk ? "#8d6a7d" : "#7d9c92"} />
    <rect y="48" width="112" height="28" fill={dusk ? "#5b5f86" : "#4d8ba3"} />
    <path d="M0 76V60L62 52L70 55L20 76Z" fill={dusk ? "#40394f" : "#d9cfb8"} />
    {[14, 28, 42, 54].map((x, i) => <path key={x} d={`M${x} ${58.6 - i * 1.5}v${-9 + i * 1.4}`} stroke="#26282e" strokeWidth={1.8 - i * 0.25} />)}
    <path d="M82 55h16l-3 5H85zM89 55V41l7 11h-6" fill="#fbfbf7" stroke="#26282e" strokeWidth=".7" />
  </svg>
);
const Stalls = () => (
  <svg viewBox="0 0 112 84">
    <rect width="112" height="84" fill="#eef0e2" />
    <path d="M0 60C30 48 60 72 112 54V84H0Z" fill="#a9cfdc" />
    <path d="M6 14C40 26 70 8 108 26" stroke="#fdfdfb" strokeWidth="9" fill="none" />
    {[[14, 26], [28, 29], [42, 28], [56, 25], [70, 24], [84, 28], [22, 42], [36, 44], [50, 45], [64, 42]].map(([x, y], i) => <rect key={x} x={x} y={y} width="9" height="7" fill={["#c8402f", "#e8a33a", "#2f7d5b", "#3a63d8"][i % 4]} stroke="#26282e" strokeOpacity=".3" strokeWidth=".6" />)}
  </svg>
);
const Voice = () => (
  <svg viewBox="0 0 100 76">
    <rect width="100" height="76" fill="#f4f1fb" />
    {Array.from({ length: 21 }, (_, i) => { const h = 6 + Math.abs(Math.sin(i * 1.7) * 30 * Math.sin((i + 1) / 7)); return <path key={i} d={`M${10 + i * 4} ${38 - h / 2}v${h.toFixed(1)}`} stroke="#6b4fc4" strokeWidth="2.2" strokeLinecap="round" />; })}
  </svg>
);

const dec = (d: number, h = 10) => new Date(2026, 11, d, h);
export const SAMPLE_FILES: LibraryFile[] = [
  { id: "p1", name: "harbour poster.pdf", modified: dec(2), who: "Ines", size: 1.2e6, picture: <Poster at={1} /> },
  { id: "p2", name: "harbour-poster-v2.pdf", modified: dec(4), who: "Ines", size: 3.4e6, picture: <Poster at={2} /> },
  { id: "p3", name: "Harbour Poster FINAL.pdf", modified: dec(8, 9), who: "Ines", size: 4.1e6, hash: "a1", picture: <Poster at={3} /> },
  { id: "p4", name: "Harbour Poster FINAL (1).pdf", modified: dec(8, 17), who: "you", size: 4.1e6, hash: "a1", picture: <Poster at={3} /> },
  { id: "p5", name: "harbour_poster_final_final2.pdf", modified: dec(10), who: "Ines", size: 4.2e6, picture: <Poster at={4} /> },
  { id: "p6", name: "harbour poster v3 edited.pdf", modified: dec(16), who: "Tomas", size: 4.6e6, picture: <Poster at={5} /> },
  { id: "b1", name: "budget 2027.xlsx", modified: dec(1), who: "you", size: 48e3, shape: 1.33, picture: <Sheet rows={4} /> },
  { id: "b2", name: "Budget 2027 copy.xlsx", modified: dec(3), who: "you", size: 48e3, shape: 1.33, picture: <Sheet rows={5} /> },
  { id: "b3", name: "Copy of Budget 2027 FINAL.xlsx", modified: dec(9), who: "Tomas", size: 51e3, shape: 1.33, picture: <Sheet rows={5} total="#c8402f" /> },
  { id: "b4", name: "budget-2027-v2.xlsx", modified: dec(15), who: "Tomas", size: 53e3, shape: 1.33, picture: <Sheet rows={6} total="#2f7d5b" tint="#d9ecdf" /> },
  { id: "l1", name: "letter to the council.docx", modified: dec(5), who: "you", size: 22e3, picture: <Letter /> },
  { id: "l2", name: "letter to the council (2).docx", modified: dec(7), who: "you", size: 24e3, picture: <Letter long /> },
  { id: "l3", name: "letter-to-the-council-signed.pdf", modified: dec(11), who: "Ines", size: 310e3, picture: <Letter long signed /> },
  { id: "m1", name: "logo.svg", modified: dec(1), who: "Ines", size: 3e3, shape: 1, picture: <Mark at={1} /> },
  { id: "m2", name: "logo_new.svg", modified: dec(6), who: "Ines", size: 4e3, shape: 1, picture: <Mark at={2} /> },
  { id: "m3", name: "logo-new-2.svg", modified: dec(14), who: "Ines", size: 4e3, shape: 1, picture: <Mark at={3} /> },
  { id: "s1", name: "IMG_2041.jpg", modified: dec(12, 9), who: "Tomas", size: 5.2e6, shape: 1.47, picture: <Quay /> },
  { id: "s2", name: "IMG_2042.jpg", modified: dec(12, 16), who: "Tomas", size: 5.4e6, shape: 1.47, picture: <Quay dusk /> },
  { id: "s3", name: "where the stalls go.png", modified: dec(13), who: "you", size: 900e3, shape: 1.33, picture: <Stalls /> },
  { id: "s4", name: "speech, read aloud.m4a", modified: dec(10, 20), who: "you", size: 2.1e6, shape: 1.32, picture: <Voice /> },
  { id: "s5", name: "guest list.csv", modified: dec(4, 20), who: "Tomas", size: 9e3, shape: 1.33, picture: <Sheet rows={7} tint="#eee9dd" /> },
];

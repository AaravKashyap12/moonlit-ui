"use client";

import { FileImage, FileText, File as FileIcon, X } from "lucide-react";
import { AnimatePresence, motion, useIsPresent, useReducedMotion, type Transition } from "motion/react";
import { Fragment, useCallback, useEffect, useId, useRef, useState } from "react";
import { Button } from "./button";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./file-drop.css";

/*
 * A drop target that breathes.
 *
 * While a file it can take is held over it, an ink hairline draws itself
 * around the edge and the surface inhales a little. A file it can't take
 * gets one small shake and a sentence saying why, in place of the hint.
 * Accepted files slip out under the target as thin cards, newest first, and
 * the stack closes up when one is removed. Browse is always visible; paste
 * works while focus is inside; every outcome is announced.
 */

const easeQuiet = [0.2, 0.8, 0.12, 1] as const; // --moon-ease-quiet
const slip: Transition = { type: "spring", bounce: 0.08, visualDuration: 0.44 };

type Item = { id: string; file: File };

export type FileRejection = { file: File; reason: string };

export type FileDropProps = {
  /** Controlled list of files. */
  value?: File[];
  defaultValue?: File[];
  onValueChange?: (files: File[]) => void;
  /** Called with each file that was turned away and why. */
  onReject?: (rejections: FileRejection[]) => void;
  /** MIME types (`image/png`, `image/*`) and extensions (`.pdf`). Empty takes anything. */
  accept?: string[];
  /** How to say `accept` in a sentence: “PDF, PNG or JPG”. Derived when omitted. */
  acceptLabel?: string;
  /** Largest file in bytes. */
  maxSize?: number;
  /** Most files in the list. 1 makes a new file replace the old one. */
  maxFiles?: number;
  disabled?: boolean;
  /** The line in the target. */
  title?: string;
  className?: string;
};

/** 2.4 MB, 820 KB, 12 B: decimal units, like Finder and Explorer's “size on disk” labels. */
export function formatBytes(n: number) {
  if (n < 1000) return `${n} B`;
  const units = ["KB", "MB", "GB"];
  let v = n / 1000;
  let i = 0;
  while (v >= 1000 && i < units.length - 1) {
    v /= 1000;
    i++;
  }
  return `${v >= 100 ? Math.round(v) : v.toFixed(1).replace(/\.0$/, "")} ${units[i]}`;
}

function describeAccept(accept: string[]) {
  const words = accept.map((a) => {
    if (a.startsWith(".")) return a.slice(1).toUpperCase();
    if (a.endsWith("/*")) return `${a.split("/")[0]} files`;
    const sub = a.split("/")[1] ?? a;
    return (sub === "jpeg" ? "JPG" : sub.replace(/^x-/, "")).toUpperCase();
  });
  const unique = [...new Set(words)];
  return unique.length > 1 ? `${unique.slice(0, -1).join(", ")} or ${unique.at(-1)}` : (unique[0] ?? "");
}

function matches(accept: string[], type: string, name?: string) {
  if (!accept.length) return true;
  return accept.some((a) => {
    if (a.startsWith(".")) return !!name && name.toLowerCase().endsWith(a.toLowerCase());
    if (a.endsWith("/*")) return type.startsWith(a.slice(0, -1));
    return type === a;
  });
}

/**
 * During a drag only the MIME type is known, not the name or size. A drag is
 * turned away only when every file has a known type that can't match.
 */
function dragVerdict(dt: DataTransfer, accept: string[]): "none" | "ok" | "reject" {
  const items = [...dt.items].filter((i) => i.kind === "file");
  if (!items.length) return dt.types.includes("Files") ? "ok" : "none";
  if (!accept.length || accept.some((a) => a.startsWith("."))) return "ok";
  return items.some((i) => !i.type || matches(accept, i.type)) ? "ok" : "reject";
}

/** A long name goes on to its second line after a dash or a space, and not inside a number: browsers differ about “14-15”. */
const seams = (name: string) =>
  (name.match(/[^-_ ]+[-_ ]*|[-_ ]+/g) ?? [name]).map((bit, i) => (
    <Fragment key={i}>
      {i > 0 && <wbr />}
      {bit}
    </Fragment>
  ));
const keyOf = (f: File) => `${f.name}|${f.size}|${f.lastModified}`;

function iconFor(f: File) {
  if (f.type.startsWith("image/")) return FileImage;
  if (f.type === "application/pdf" || f.type.startsWith("text/")) return FileText;
  return FileIcon;
}

/**
 * A file target with a visible Browse button. Drag a file over it and its
 * hairline draws in while the surface inhales; a file it can't take shakes
 * it once and the reason replaces the hint. Accepted files stack below as
 * thin cards with name, size and remove.
 */
export function FileDrop({
  value,
  defaultValue,
  onValueChange,
  onReject,
  accept = [],
  acceptLabel,
  maxSize,
  maxFiles,
  disabled,
  title = "Drop files here",
  className,
}: FileDropProps) {
  const reduced = !!useReducedMotion();
  const ids = useRef(new WeakMap<File, string>());
  const seq = useRef(0);
  const idOf = (f: File) => {
    let id = ids.current.get(f);
    if (!id) ids.current.set(f, (id = `f${++seq.current}`));
    return id;
  };
  const [own, setOwn] = useState<File[]>(defaultValue ?? []);
  const files = value ?? own;
  const items: Item[] = files.map((file) => ({ id: idOf(file), file }));

  const [state, setState] = useState<"idle" | "over" | "reject">("idle");
  const [reason, setReason] = useState<string | null>(null);
  const [said, setSaid] = useState("");
  const depth = useRef(0);
  const zone = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const browse = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const hintId = useId();
  const kinds = acceptLabel ?? describeAccept(accept);
  const hint = [kinds && `${kinds}`, maxSize && `up to ${formatBytes(maxSize)}`].filter(Boolean).join(", ");

  const announce = useCallback((text: string) => setSaid((prev) => (prev === text ? `${text} ` : text)), []);

  const shake = useCallback(() => {
    const el = zone.current;
    if (!el || reduced) return;
    // a true one-shot: restarts cleanly if it fires again
    el.getAnimations().forEach((a) => a.id === "shake" && a.cancel());
    const swing = "cubic-bezier(0.77, 0, 0.175, 1)"; // --moon-ease-in-out, per swing
    const a = el.animate(
      [
        { translate: "0 0", easing: swing },
        { translate: "-4px 0", easing: swing },
        { translate: "3px 0", easing: swing },
        { translate: "-2px 0", easing: swing },
        { translate: "1px 0", easing: swing },
        { translate: "0 0" },
      ],
      { duration: 420, easing: "linear" },
    );
    a.id = "shake";
  }, [reduced]);

  const commit = (next: File[]) => {
    if (value === undefined) setOwn(next);
    onValueChange?.(next);
  };

  const add = (incoming: File[]) => {
    if (disabled || !incoming.length) return;
    const rejected: FileRejection[] = [];
    const ok: File[] = [];
    const present = new Set(files.map(keyOf));
    for (const f of incoming) {
      if (!matches(accept, f.type, f.name)) rejected.push({ file: f, reason: `“${f.name}” isn’t ${kinds.match(/^[AEIOU]/) ? "an" : "a"} ${kinds}.` });
      else if (maxSize && f.size > maxSize)
        rejected.push({ file: f, reason: `“${f.name}” is ${formatBytes(f.size)}. The limit is ${formatBytes(maxSize)}.` });
      else if (!present.has(keyOf(f))) {
        ok.push(f);
        present.add(keyOf(f));
      }
    }
    let next = [...ok.reverse(), ...files];
    if (maxFiles === 1) next = ok.length ? [ok[0]] : files;
    else if (maxFiles && next.length > maxFiles) {
      const over = next.length - maxFiles;
      const dropped = ok.slice(0, over);
      dropped.forEach((f) => rejected.push({ file: f, reason: `You can add up to ${maxFiles} files.` }));
      next = next.filter((f) => !dropped.includes(f));
    }
    const added = next.filter((f) => !files.includes(f));
    if (added.length) commit(next);
    if (rejected.length) {
      const first = rejected[0].reason;
      const text = rejected.length > 1 ? `${first} ${rejected.length - 1} more ${rejected.length === 2 ? "file was" : "files were"} not added.` : first;
      setReason(text);
      shake();
      onReject?.(rejected);
    } else setReason(null);
    const parts = [];
    if (added.length) parts.push(added.length === 1 ? `Added ${added[0].name}, ${formatBytes(added[0].size)}.` : `Added ${added.length} files.`);
    if (rejected.length) parts.push(rejected.length === 1 ? rejected[0].reason : `${rejected.length} files were not added. ${rejected[0].reason}`);
    if (parts.length) announce(parts.join(" "));
  };

  const remove = (id: string) => {
    const at = items.findIndex((i) => i.id === id);
    if (at < 0) return;
    const gone = items[at].file;
    commit(files.filter((f) => f !== gone));
    announce(`Removed ${gone.name}.`);
    // focus moves at once to the card that takes its place, or back to Browse
    const rest = items.filter((i) => i.id !== id);
    const next = rest[Math.min(at, rest.length - 1)];
    const target = next && list.current?.querySelector<HTMLButtonElement>(`[data-file-id="${next.id}"] [data-slot=moon-file-remove]`);
    (target ?? browse.current)?.focus();
  };

  // a stale drag state never outlives the drag (Escape, or leaving the window)
  useEffect(() => {
    const reset = () => {
      depth.current = 0;
      setState("idle");
    };
    window.addEventListener("dragend", reset);
    window.addEventListener("drop", reset);
    return () => {
      window.removeEventListener("dragend", reset);
      window.removeEventListener("drop", reset);
    };
  }, []);

  return (
    <div
      data-slot="moon-file-drop"
      className={cn("flex w-full min-w-0 flex-col", className)}
      onPaste={(e) => {
        const pasted = [...e.clipboardData.files];
        if (pasted.length) {
          e.preventDefault();
          add(pasted);
        }
      }}
    >
      <div
        ref={zone}
        data-slot="moon-file-drop-zone"
        data-state={state}
        data-disabled={disabled ? "" : undefined}
        role="group"
        aria-label={title}
        aria-describedby={hintId}
        className="moon-file-zone"
        onDragEnter={(e) => {
          if (disabled) return;
          e.preventDefault();
          depth.current++;
          if (depth.current > 1) return;
          const v = dragVerdict(e.dataTransfer, accept);
          if (v === "none") return;
          setState(v === "ok" ? "over" : "reject");
          if (v === "reject") {
            setReason(`Only ${kinds} can go here.`);
            shake();
          } else setReason(null);
        }}
        onDragOver={(e) => {
          if (disabled) return;
          e.preventDefault();
          e.dataTransfer.dropEffect = state === "reject" ? "none" : "copy";
        }}
        onDragLeave={() => {
          if (disabled) return;
          depth.current = Math.max(0, depth.current - 1);
          if (depth.current === 0) setState("idle");
        }}
        onDrop={(e) => {
          if (disabled) return;
          e.preventDefault();
          depth.current = 0;
          setState("idle");
          add([...e.dataTransfer.files]);
        }}
        onClick={(e) => {
          // the whole target opens the chooser for a pointer; Browse is the keyboard path
          if (disabled || (e.target as HTMLElement).closest("button")) return;
          input.current?.click();
        }}
      >
        <span aria-hidden data-slot="moon-file-drop-surface" />
        <svg aria-hidden data-slot="moon-file-drop-edge" className="pointer-events-none absolute inset-0 size-full overflow-visible">
          <rect x="0.5" y="0.5" rx="11.5" pathLength={1} />
        </svg>
        <div className="relative flex flex-col items-center gap-1 text-center">
          <p className="text-sm font-medium text-foreground">{title}</p>
          <div className="relative grid min-h-[18px] w-full place-items-center">
            <AnimatePresence initial={false} mode="popLayout">
              <motion.p
                key={reason ?? "hint"}
                id={hintId}
                data-slot={reason ? "moon-file-drop-reason" : "moon-file-drop-hint"}
                initial={reduced ? { opacity: 0 } : { opacity: 0, y: 3, filter: "blur(2px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)", transitionEnd: { filter: "none" }, transition: reduced ? { duration: 0.12 } : { type: "spring", bounce: 0, visualDuration: 0.4 } }}
                exit={{ opacity: 0, scale: reduced ? 1 : 0.985, filter: reduced ? "none" : "blur(2px)", transition: { duration: 0.22, ease: easeQuiet } }}
                className={cn("text-[13px]/[18px] text-pretty", reason ? "font-medium text-(--moon-destructive-text)" : "text-muted-foreground")}
              >
                {reason ?? `${hint ? `${hint[0].toUpperCase()}${hint.slice(1)}. ` : ""}Or paste.`}
              </motion.p>
            </AnimatePresence>
          </div>
          <Button ref={browse} variant="secondary" size="sm" className="mt-3" disabled={disabled} onClick={() => input.current?.click()}>
            Browse files
          </Button>
        </div>
        <input
          ref={input}
          type="file"
          hidden
          tabIndex={-1}
          multiple={maxFiles !== 1}
          accept={accept.join(",") || undefined}
          onChange={(e) => {
            add([...(e.target.files ?? [])]);
            e.target.value = "";
          }}
        />
      </div>

      <ul ref={list} data-slot="moon-file-list" aria-label="Added files" className="flex flex-col empty:hidden">
        <AnimatePresence initial={false}>
          {items.map(({ id, file }, i) => (
            <FileCard key={id} id={id} file={file} index={i} reduced={reduced} disabled={disabled} onRemove={() => remove(id)} />
          ))}
        </AnimatePresence>
      </ul>

      <span aria-live="polite" aria-atomic className="sr-only">
        {said}
      </span>
    </div>
  );
}

/** The picture itself, for files a browser can draw; the icon until it is ready, and if it never is. */
function Thumb({ file }: { file: File }) {
  const Icon = iconFor(file);
  const [src, setSrc] = useState<string>();
  const [ready, setReady] = useState(false);
  const image = file.type.startsWith("image/");
  useEffect(() => {
    if (!image) return;
    const url = URL.createObjectURL(file);
    setSrc(url);
    setReady(false);
    return () => URL.revokeObjectURL(url);
  }, [file, image]);
  return (
    <span aria-hidden data-slot="moon-file-thumb" data-ready={ready ? "" : undefined} className="moon-file-thumb">
      <Icon className="size-4 text-muted-foreground" strokeWidth={1.75} />
      {image && src && <img src={src} alt="" draggable={false} onLoad={() => setReady(true)} />}
    </span>
  );
}

function FileCard({ id, file, index, reduced, disabled, onRemove }: { id: string; file: File; index: number; reduced: boolean; disabled?: boolean; onRemove: () => void }) {
  const present = useIsPresent();
  return (
    // the place opens and folds away; the card slides within it
    <motion.li
      data-file-id={id}
      aria-hidden={present ? undefined : true}
      inert={!present}
      style={{ overflow: present ? undefined : "clip", overflowClipMargin: 2 }}
      initial={reduced ? false : { height: 0 }}
      animate={{ height: "auto" }}
      exit={reduced ? { opacity: 0, transition: { duration: 0 } } : { height: 0 }}
      transition={{ ...slip, bounce: 0, delay: present ? Math.min(index, 5) * 0.045 : 0 }}
      className="pt-1.5"
    >
      <motion.div
        data-slot="moon-file-card"
        className="moon-file-card"
        // slips out from under the target: starts tucked 8 px up, settles on a spring
        initial={reduced ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.98 }}
        animate={{
          opacity: 1,
          y: 0,
          scale: 1,
          transition: reduced ? { duration: 0.12 } : { ...slip, delay: Math.min(index, 5) * 0.045, opacity: { duration: 0.34, ease: easeQuiet, delay: Math.min(index, 5) * 0.045 } },
        }}
        exit={{ opacity: 0, scale: reduced ? 1 : 0.985, filter: reduced ? "none" : "blur(2px)", transition: { duration: 0.22, ease: easeQuiet } }}
      >
        <Thumb file={file} />
        <span className="line-clamp-2 min-w-0 flex-1 text-sm/[18px] text-foreground [overflow-wrap:anywhere]">{seams(file.name)}</span>
        <span className="shrink-0 text-[13px]/[18px] text-muted-foreground tabular-nums">{formatBytes(file.size)}</span>
        <button type="button" data-slot="moon-file-remove" aria-label={`Remove ${file.name}`} disabled={disabled} onClick={onRemove} className="moon-file-remove moon-target">
          <X aria-hidden className="size-3.5" />
        </button>
      </motion.div>
    </motion.li>
  );
}

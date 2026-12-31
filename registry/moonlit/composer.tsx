"use client";

import { ArrowUp, CircleAlert, File as FileIcon, FileImage, FileText, Paperclip, RotateCcw, X } from "lucide-react";
import { AnimatePresence, motion, useIsPresent, useReducedMotion, type Transition } from "motion/react";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Button } from "./button";
import { KbdShortcut } from "./kbd";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./composer.css";

/*
 * A ruled sheet to write on.
 *
 * The draft sits on a native textarea printed with faint rules, one per line.
 * It grows a rule at a time as you write, up to `maxRows`, then scrolls with
 * its rules. Below it a fixed row holds Attach, the shortcut and character
 * hints, and Send. Enter sends and Shift+Enter starts a new line; nothing is
 * sent while an IME is composing. While a message is on its way the draft
 * stays put and read-only. If sending fails it stays, with the reason and a
 * Retry beside it; once it lands, the words lift off the sheet and the sheet
 * is clean again. Attachments sit above the draft as removable chips.
 */

/** --moon-ease-quiet, for motion: most of the change at once, then a long settle. */
const quiet = [0.2, 0.8, 0.12, 1] as const;
/** --moon-tempo-swap, as a spring: a chip arriving, and its neighbours closing up. */
const chipSpring: Transition = { type: "spring", bounce: 0, visualDuration: 0.4 };
const LINE = 24; // px per ruled line; matches the CSS
const PAD_Y = 10; // px above and below the lines

export type ComposerMessage = { text: string; files: File[] };

export type ComposerProps = {
  /** Controlled draft. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Controlled attachments. */
  files?: File[];
  defaultFiles?: File[];
  onFilesChange?: (files: File[]) => void;
  /**
   * Called with the trimmed text and the attachments. Return a promise to hold the draft
   * while it is sent; if it rejects, the draft is kept and the error shown with Retry.
   */
  onSend: (message: ComposerMessage) => void | Promise<unknown>;
  /** Accessible name of the draft field. Default "Message". */
  label?: string;
  placeholder?: string;
  /** A soft limit: typing past it is allowed, sending is not, and the hint says by how much. */
  maxLength?: number;
  /** Ruled lines shown when empty. Default 2. */
  minRows?: number;
  /** Lines before the draft scrolls. Default 8. */
  maxRows?: number;
  /** "enter" (default): Enter sends, Shift+Enter is a new line. "mod-enter": ⌘/Ctrl+Enter sends. */
  sendOn?: "enter" | "mod-enter";
  /** Show Attach. Default true. Pasted files are taken either way when this is on. */
  attach?: boolean;
  /** MIME types (`image/*`) and extensions (`.pdf`). Empty takes anything. */
  accept?: string[];
  /** Largest file in bytes. */
  maxSize?: number;
  /** Most attachments. Default 10. */
  maxFiles?: number;
  /** Turns a rejected send into the sentence shown. Default: the error's message, or "Couldn't send." */
  errorMessage?: (error: unknown) => string;
  disabled?: boolean;
  autoFocus?: boolean;
  className?: string;
};

/** 2.4 MB, 820 KB: decimal units, like the file drop. */
function formatBytes(n: number) {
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

function accepts(accept: string[], f: File) {
  if (!accept.length) return true;
  return accept.some((a) => {
    if (a.startsWith(".")) return f.name.toLowerCase().endsWith(a.toLowerCase());
    if (a.endsWith("/*")) return f.type.startsWith(a.slice(0, -1));
    return f.type === a;
  });
}

function iconFor(f: File) {
  if (f.type.startsWith("image/")) return FileImage;
  if (f.type === "application/pdf" || f.type.startsWith("text/")) return FileText;
  return FileIcon;
}

const keyOf = (f: File) => `${f.name}|${f.size}|${f.lastModified}`;

function defaultError(e: unknown) {
  return e instanceof Error && e.message ? e.message : "Couldn’t send.";
}

type Notice = { kind: "failed" | "refused"; text: string };
type Ghost = { key: number; text: string; height: number; scroll: number };

/**
 * A message composer on a ruled sheet. The textarea grows a line at a time up to
 * `maxRows`, then scrolls. Enter sends (never mid-IME), Shift+Enter breaks the line.
 * A failed send keeps the draft and offers Retry; a sent draft lifts off the sheet.
 */
export function Composer({
  value,
  defaultValue = "",
  onValueChange,
  files: filesProp,
  defaultFiles,
  onFilesChange,
  onSend,
  label = "Message",
  placeholder = "Write a message…",
  maxLength,
  minRows = 2,
  maxRows = 8,
  sendOn = "enter",
  attach = true,
  accept = [],
  maxSize,
  maxFiles = 10,
  errorMessage = defaultError,
  disabled,
  autoFocus,
  className,
}: ComposerProps) {
  const reduced = !!useReducedMotion();
  const [ownText, setOwnText] = useState(defaultValue);
  const text = value ?? ownText;
  const [ownFiles, setOwnFiles] = useState<File[]>(defaultFiles ?? []);
  const files = filesProp ?? ownFiles;

  const [status, setStatus] = useState<"idle" | "sending">("idle");
  const [notice, setNotice] = useState<Notice | null>(null);
  const [ghost, setGhost] = useState<Ghost | null>(null);
  const [said, setSaid] = useState("");

  const area = useRef<HTMLTextAreaElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const chipList = useRef<HTMLUListElement>(null);
  const mounted = useRef(true);
  const ghostSeq = useRef(0);
  const ids = useRef(new WeakMap<File, string>());
  const fileSeq = useRef(0);
  const idOf = (f: File) => {
    let id = ids.current.get(f);
    if (!id) ids.current.set(f, (id = `a${++fileSeq.current}`));
    return id;
  };

  const hintId = useId();
  const countId = useId();
  const noticeId = useId();

  const sending = status === "sending";
  const length = text.length;
  const over = maxLength !== undefined && length > maxLength;
  const empty = text.trim() === "" && files.length === 0;
  const canSend = !empty && !over && !sending && !disabled;

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const announce = useCallback((t: string) => setSaid((p) => (p === t ? `${t} ` : t)), []);

  const setText = (next: string) => {
    if (value === undefined) setOwnText(next);
    onValueChange?.(next);
  };
  const setFiles = (next: File[]) => {
    if (filesProp === undefined) setOwnFiles(next);
    onFilesChange?.(next);
  };

  // Grow a ruled line at a time; past maxRows the sheet scrolls. No animation: this follows typing.
  const fit = useCallback(() => {
    const el = area.current;
    if (!el) return;
    const min = minRows * LINE + PAD_Y * 2;
    const max = maxRows * LINE + PAD_Y * 2;
    el.style.height = "0px";
    const need = el.scrollHeight;
    el.style.height = `${Math.min(Math.max(need, min), max)}px`;
    el.style.overflowY = need > max ? "auto" : "hidden";
  }, [minRows, maxRows]);
  useLayoutEffect(fit, [text, fit]);
  useEffect(() => {
    const el = surface.current;
    if (!el) return;
    let w = el.clientWidth;
    const ro = new ResizeObserver(() => {
      if (el.clientWidth !== w) {
        w = el.clientWidth;
        fit();
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [fit]);

  // Crossing the limit is said once, not on every key.
  const wasOver = useRef(false);
  useEffect(() => {
    if (maxLength === undefined || over === wasOver.current) return;
    wasOver.current = over;
    announce(over ? `${length - maxLength} characters over the limit of ${maxLength}.` : "Back within the limit.");
  }, [over, length, maxLength, announce]);

  const addFiles = (incoming: File[]) => {
    if (!incoming.length || disabled) return;
    const present = new Set(files.map(keyOf));
    const ok: File[] = [];
    const refused: string[] = [];
    for (const f of incoming) {
      if (!accepts(accept, f)) refused.push(`“${f.name}” can’t be attached here.`);
      else if (maxSize && f.size > maxSize) refused.push(`“${f.name}” is ${formatBytes(f.size)}. The limit is ${formatBytes(maxSize)}.`);
      else if (files.length + ok.length >= maxFiles) refused.push(`You can attach up to ${maxFiles} files.`);
      else if (!present.has(keyOf(f))) {
        ok.push(f);
        present.add(keyOf(f));
      }
    }
    if (ok.length) setFiles([...files, ...ok]);
    if (refused.length) {
      const t = refused.length > 1 ? `${refused[0]} ${refused.length - 1} more not attached.` : refused[0];
      setNotice({ kind: "refused", text: t });
    } else if (notice?.kind === "refused") setNotice(null);
    const parts = [];
    if (ok.length) parts.push(ok.length === 1 ? `Attached ${ok[0].name}.` : `Attached ${ok.length} files.`);
    if (refused.length) parts.push(refused[0]);
    if (parts.length) announce(parts.join(" "));
  };

  const removeFile = (f: File) => {
    const at = files.indexOf(f);
    const rest = files.filter((x) => x !== f);
    setFiles(rest);
    announce(`Removed ${f.name}.`);
    // focus moves to the chip that takes its place, or back to the draft
    const next = rest[Math.min(at, rest.length - 1)];
    const target = next && chipList.current?.querySelector<HTMLButtonElement>(`[data-chip-id="${idOf(next)}"] button`);
    (target ?? area.current)?.focus();
  };

  const send = async () => {
    if (!canSend) return;
    const el = area.current;
    const focusWasInside = !!el?.closest("[data-slot=moon-composer]")?.contains(document.activeElement);
    const message = { text: text.trim(), files };
    setStatus("sending");
    if (notice) setNotice(null);
    try {
      await onSend(message);
    } catch (e) {
      if (!mounted.current) return;
      setStatus("idle");
      const t = errorMessage(e);
      setNotice({ kind: "failed", text: t });
      return;
    }
    if (!mounted.current) return;
    // the words lift off the sheet while it is cleared underneath them
    if (el && text) setGhost({ key: ++ghostSeq.current, text, height: el.clientHeight, scroll: el.scrollTop });
    setText("");
    setFiles([]);
    setStatus("idle");
    announce("Sent.");
    if (focusWasInside) el?.focus();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== "Enter") return;
    // never during IME composition; Safari reports the committing Enter as keyCode 229
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    const mod = e.metaKey || e.ctrlKey;
    // in "enter" mode ⌘/Ctrl+Enter sends too, as people expect from chat apps
    const sends = sendOn === "enter" ? !e.shiftKey && !e.altKey : mod;
    if (!sends) return;
    e.preventDefault();
    if (e.repeat) return;
    void send();
  };

  const nearLimit = maxLength !== undefined && length >= maxLength * 0.9;

  return (
    <form
      data-slot="moon-composer"
      data-sending={sending ? "" : undefined}
      data-disabled={disabled ? "" : undefined}
      aria-busy={sending || undefined}
      className={cn("flex w-full min-w-0 flex-col", className)}
      onSubmit={(e) => {
        e.preventDefault();
        void send();
      }}
    >
      <div className="moon-composer-sheet" onClick={(e) => e.target === e.currentTarget && area.current?.focus()}>
        <span aria-hidden data-slot="moon-composer-edge" />

        <ul ref={chipList} data-slot="moon-composer-attachments" aria-label="Attachments" className="moon-composer-chips empty:hidden">
          <AnimatePresence initial={false} mode="popLayout">
            {files.map((f) => (
              <Chip key={idOf(f)} id={idOf(f)} file={f} reduced={reduced} disabled={disabled || sending} onRemove={() => removeFile(f)} />
            ))}
          </AnimatePresence>
        </ul>

        <div ref={surface} data-slot="moon-composer-surface" data-lifting={ghost ? "" : undefined} className="moon-composer-surface">
          <textarea
            ref={area}
            data-slot="moon-composer-input"
            className="moon-composer-input"
            rows={minRows}
            value={text}
            placeholder={placeholder}
            aria-label={label}
            aria-describedby={[hintId, maxLength !== undefined && countId, notice && noticeId].filter(Boolean).join(" ")}
            aria-invalid={over || undefined}
            readOnly={sending}
            disabled={disabled}
            autoFocus={autoFocus}
            spellCheck
            onChange={(e) => setText(e.target.value)}
            onKeyDown={onKeyDown}
            onPaste={(e) => {
              if (!attach) return;
              const pasted = [...e.clipboardData.files];
              if (pasted.length && !e.clipboardData.getData("text/plain")) {
                e.preventDefault();
                addFiles(pasted);
              }
            }}
          />
          {ghost && (
            <motion.div
              key={ghost.key}
              aria-hidden
              data-slot="moon-composer-ghost"
              className="moon-composer-ghost"
              style={{ height: ghost.height }}
              initial={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              animate={
                reduced
                  ? { opacity: 0, transition: { duration: 0.12, ease: quiet } }
                  : { opacity: 0, y: -8, filter: "blur(2px)", transition: { duration: 0.52, ease: quiet } }
              }
              onAnimationComplete={() => setGhost((g) => (g?.key === ghost.key ? null : g))}
            >
              <div style={{ transform: `translateY(${-ghost.scroll}px)` }}>{ghost.text}</div>
            </motion.div>
          )}
        </div>

        <div data-slot="moon-composer-actions" className="moon-composer-row">
          {attach && (
            <>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Attach files"
                disabled={disabled || sending}
                onClick={() => fileInput.current?.click()}
                className="text-muted-foreground"
              >
                <Paperclip aria-hidden strokeWidth={1.75} />
              </Button>
              <input
                ref={fileInput}
                type="file"
                hidden
                tabIndex={-1}
                multiple={maxFiles > 1}
                accept={accept.join(",") || undefined}
                onChange={(e) => {
                  addFiles([...(e.target.files ?? [])]);
                  e.target.value = "";
                }}
              />
            </>
          )}

          {/* the outer span is the row's spacer; the keys hide on touch screens and narrow sheets */}
          <span data-slot="moon-composer-hint" className="moon-composer-hint">
            <span id={hintId} className="moon-composer-hint-keys">
              {sendOn === "enter" ? (
                <>
                  <span className="moon-composer-hint-group">
                    <KbdShortcut static size="sm" keys={["enter"]} /> to send
                  </span>
                  <span className="moon-composer-hint-group" data-secondary="">
                    <KbdShortcut static size="sm" keys={["shift", "enter"]} /> new line
                  </span>
                </>
              ) : (
                <span className="moon-composer-hint-group">
                  <KbdShortcut static size="sm" keys={["mod", "enter"]} /> to send
                </span>
              )}
            </span>
          </span>

          {maxLength !== undefined && (
            <span
              id={countId}
              data-slot="moon-composer-count"
              data-near={nearLimit && !over ? "" : undefined}
              data-over={over ? "" : undefined}
              className="moon-composer-count tabular-nums"
            >
              <span aria-hidden>{over ? `−${length - maxLength}` : `${length} / ${maxLength}`}</span>
              <span className="sr-only">{over ? `${length - maxLength} characters over the limit of ${maxLength}` : `${length} of ${maxLength} characters`}</span>
            </span>
          )}

          <Button
            type="submit"
            size="icon"
            aria-label="Send"
            loading={sending}
            disabled={!sending && !canSend}
            className="composer-send"
          >
            <ArrowUp aria-hidden strokeWidth={2} />
          </Button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {notice && (
          <motion.div
            key={notice.kind}
            data-slot="moon-composer-notice"
            data-kind={notice.kind}
            className="overflow-hidden"
            initial={reduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
            animate={{
              opacity: 1,
              height: "auto",
              transition: reduced ? { duration: 0.12 } : { height: { type: "spring", bounce: 0, visualDuration: 0.4 }, opacity: { duration: 0.4, ease: quiet } },
            }}
            exit={reduced ? { opacity: 0, transition: { duration: 0.1 } } : { opacity: 0, height: 0, transition: { duration: 0.28, ease: quiet } }}
          >
            <div id={noticeId} role={notice.kind === "failed" ? "alert" : undefined} className="moon-composer-notice">
              <CircleAlert aria-hidden data-slot="moon-composer-notice-icon" className="size-4 shrink-0" strokeWidth={1.75} />
              <p className="min-w-0 flex-1 text-pretty">
                <span className="font-medium">{notice.text}</span>
                {notice.kind === "failed" && <span className="text-muted-foreground"> Your draft is kept.</span>}
              </p>
              {notice.kind === "failed" ? (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={!canSend}
                  onClick={() => {
                    // Retry leaves with the notice, so the draft takes focus first
                    area.current?.focus();
                    void send();
                  }}
                >
                  <RotateCcw aria-hidden strokeWidth={1.75} />
                  Retry
                </Button>
              ) : (
                <button type="button" aria-label="Dismiss" className="moon-composer-chip-remove moon-target" onClick={() => setNotice(null)}>
                  <X aria-hidden className="size-3.5" />
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <span aria-live="polite" aria-atomic className="sr-only">
        {said}
      </span>
    </form>
  );
}

function Chip({ id, file, reduced, disabled, onRemove }: { id: string; file: File; reduced: boolean; disabled?: boolean; onRemove: () => void }) {
  const Icon = iconFor(file);
  const present = useIsPresent();
  return (
    <motion.li
      data-chip-id={id}
      data-slot="moon-composer-chip"
      aria-hidden={present ? undefined : true}
      layout={reduced ? false : "position"}
      className="moon-composer-chip"
      initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1, transition: reduced ? { duration: 0.12 } : { ...chipSpring, opacity: { duration: 0.34, ease: quiet } } }}
      exit={{ opacity: 0, scale: reduced ? 1 : 0.96, filter: reduced ? "none" : "blur(2px)", transition: { duration: reduced ? 0.12 : 0.22, ease: quiet } }}
      transition={{ layout: chipSpring }}
    >
      <Icon aria-hidden className="size-3.5 shrink-0 text-muted-foreground" strokeWidth={1.75} />
      <span className="min-w-0 truncate text-foreground" title={file.name}>
        {file.name}
      </span>
      <span className="shrink-0 text-muted-foreground tabular-nums">{formatBytes(file.size)}</span>
      <button type="button" aria-label={`Remove ${file.name}`} disabled={disabled} onClick={onRemove} className="moon-composer-chip-remove moon-target">
        <X aria-hidden className="size-3" />
      </button>
    </motion.li>
  );
}

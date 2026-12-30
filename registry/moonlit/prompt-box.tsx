"use client";

import { Select } from "@base-ui/react/select";
import { ArrowUp, Check, ChevronDown, File as FileIcon, FileText, Image as ImageIcon, Plus, Square, X } from "lucide-react";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./prompt-box.css";

/*
 * Prompt box: where a question for an AI is written.
 *
 * Its switches read what you write. Say "latest" and Search comes on, and the
 * word that did it lights up in the same blue at the same moment, so it's
 * never a mystery why something is on. Point at a switch and only its own
 * words stay lit. Turn one off by hand and it stays off, whatever you write.
 *
 * The words are a plain textarea. The marks are on a copy of them underneath,
 * so typing, undo, dictation and spelling all work as they always do.
 */

export type PromptTool = {
  id: string;
  label: string;
  icon?: React.ReactNode;
  /** Words that switch it on: "latest", "today", or a pattern. Whole words, in any case, and not as owners: "today's paper" isn't "today". */
  cues?: (string | RegExp)[];
};
export type PromptModel = { id: string; label: string; /** When to choose it, in a few words. */ note?: string };
export type PromptMessage = { text: string; files: File[]; tools: string[]; model?: string };

type Words = { label: string; placeholder: string; attach: string; remove: (name: string) => string; model: string; send: string; stop: string; because: (words: string) => string; pasted: (lines: number) => string; failed: string };
const WORDS: Words = {
  label: "Ask a question",
  placeholder: "Ask anything",
  attach: "Add files",
  remove: (name) => `Remove ${name}`,
  model: "Model",
  send: "Send",
  stop: "Stop",
  because: (words) => `On because of ${words}`,
  pasted: (lines) => `Pasted text, ${lines} lines`,
  failed: "It wasn’t sent.",
};

export type PromptBoxProps = Omit<React.ComponentProps<"form">, "onSubmit"> & {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Send it. Reject the promise to keep what was written and say why. */
  onSend: (message: PromptMessage) => void | Promise<unknown>;
  /** A reply is being written: Send becomes Stop. */
  busy?: boolean;
  onStop?: () => void;
  tools?: PromptTool[];
  /** The switches that start on. */
  defaultTools?: string[];
  onToolsChange?: (on: string[]) => void;
  models?: PromptModel[];
  model?: string;
  defaultModel?: string;
  onModelChange?: (id: string) => void;
  /** Files can be added, pasted and dropped. On by default. */
  attach?: boolean;
  accept?: string;
  defaultFiles?: File[];
  /** Text pasted longer than this many characters becomes a file. 0 never does. */
  pasteAsFile?: number;
  words?: Partial<Words>;
};

type Lit = { from: number; to: number; tools: string[] };

/** Where each switch's words stand in the text. */
function cuesIn(text: string, tools: PromptTool[]): Lit[] {
  const all: Lit[] = [];
  for (const tool of tools)
    for (const cue of tool.cues ?? []) {
      const shape = typeof cue === "string" ? new RegExp(`(?<![\\p{L}\\p{N}])${cue.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+")}(?![\\p{L}\\p{N}]|['’]\\p{L})`, "giu") : new RegExp(cue.source, [...new Set(`${cue.flags}g`)].join(""));
      for (const m of text.matchAll(shape)) if (m[0]) all.push({ from: m.index, to: m.index + m[0].length, tools: [tool.id] });
    }
  // where two switches want the same words, the words belong to both
  return all
    .sort((a, b) => a.from - b.from || b.to - a.to)
    .reduce<Lit[]>((out, next) => {
      const last = out[out.length - 1];
      if (last && next.from < last.to) last.tools = [...new Set([...last.tools, ...next.tools])];
      else out.push({ ...next });
      return out;
    }, []);
}

const iconOf = (f: File) => (f.type.startsWith("image/") ? ImageIcon : f.type.startsWith("text/") || f.type.includes("pdf") ? FileText : FileIcon);
const sizeOf = (n: number) => (n < 1000 ? `${n} B` : n < 1e6 ? `${Math.round(n / 1000)} KB` : `${(n / 1e6).toFixed(1)} MB`);

/** A question for an AI: the words, files, switches that answer to the words, and the model. */
export function PromptBox({
  value: valueProp,
  defaultValue = "",
  onValueChange,
  onSend,
  busy,
  onStop,
  tools = [],
  defaultTools = [],
  onToolsChange,
  models = [],
  model: modelProp,
  defaultModel,
  onModelChange,
  attach = true,
  accept,
  defaultFiles = [],
  pasteAsFile = 2000,
  words: wordsProp,
  className,
  ...props
}: PromptBoxProps) {
  const uid = useId();
  const words = { ...WORDS, ...wordsProp };
  const [own, setOwn] = useState(defaultValue);
  const text = valueProp ?? own;
  const [files, setFiles] = useState(defaultFiles);
  // what the person set by hand: it always wins over what the words say
  const [byHand, setByHand] = useState<Record<string, boolean>>(() => Object.fromEntries(defaultTools.map((id) => [id, true])));
  const [ownModel, setOwnModel] = useState(defaultModel ?? models[0]?.id);
  const model = modelProp ?? ownModel;
  const [looking, setLooking] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [over, setOver] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const composing = useRef(false);

  const cues = useMemo(() => cuesIn(text, tools), [text, tools]);
  const called = (id: string) => cues.filter((c) => c.tools.includes(id));
  const isOn = (id: string) => byHand[id] ?? called(id).length > 0;
  const on = tools.filter((t) => isOn(t.id)).map((t) => t.id);
  const said = on.join("|");
  const tell = useRef(onToolsChange);
  tell.current = onToolsChange;
  const first = useRef(true);
  useEffect(() => {
    if (first.current) first.current = false;
    else tell.current?.(said ? said.split("|") : []);
  }, [said]);

  const setText = useCallback(
    (next: string) => {
      setOwn(next);
      onValueChange?.(next);
      setError("");
    },
    [onValueChange],
  );
  const add = (list: Iterable<File>) => {
    const more = [...list];
    if (more.length) setFiles((f) => [...f, ...more]);
  };

  const ready = (text.trim() !== "" || files.length > 0) && !sending && !busy;
  const send = async () => {
    if (!ready) return;
    const message = { text: text.trim(), files, tools: on, model };
    const work = onSend(message);
    if (work instanceof Promise) {
      setSending(true);
      try {
        await work;
      } catch (e) {
        setError(e instanceof Error && e.message ? e.message : words.failed);
        return;
      } finally {
        setSending(false);
      }
    }
    setText("");
    setFiles([]);
    setByHand(Object.fromEntries(defaultTools.map((id) => [id, true])));
    field.current?.focus();
  };

  const pieces: React.ReactNode[] = [];
  let at = 0;
  for (const cue of cues) {
    if (cue.from > at) pieces.push(text.slice(at, cue.from));
    const live = cue.tools.some(isOn);
    pieces.push(
      <span key={cue.from} className="moon-prompt-cue" data-on={live || undefined} data-dim={(looking && !cue.tools.includes(looking)) || undefined}>
        {text.slice(cue.from, cue.to)}
      </span>,
    );
    at = cue.to;
  }
  pieces.push(text.slice(at), "\u200b");
  const chosen = models.find((m) => m.id === model);

  return (
    <form
      data-slot="moon-prompt"
      data-over={over || undefined}
      className={cn("moon-prompt", className)}
      onSubmit={(e) => {
        e.preventDefault();
        void send();
      }}
      onDragOver={(e) => {
        if (!attach || !e.dataTransfer.types.includes("Files")) return;
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setOver(false)}
      onDrop={(e) => {
        if (!attach) return;
        e.preventDefault();
        setOver(false);
        add(e.dataTransfer.files);
      }}
      {...props}
    >
      {/* a press anywhere on the sheet is a press on the words */}
      <div
        className="moon-prompt-sheet"
        onPointerDown={(e) => {
          if ((e.target as Element).closest("button, textarea")) return;
          e.preventDefault();
          field.current?.focus();
        }}
      >
        {files.length > 0 && (
          <ul className="moon-prompt-files">
            {files.map((f, i) => {
              const Icon = iconOf(f);
              return (
                <li key={`${f.name}-${f.size}-${i}`}>
                  <Icon aria-hidden />
                  <span>{f.name}</span>
                  <small>{sizeOf(f.size)}</small>
                  <button type="button" className="moon-target" aria-label={words.remove(f.name)} onClick={() => (setFiles((all) => all.filter((x) => x !== f)), field.current?.focus())}>
                    <X aria-hidden />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        <div className="moon-prompt-scroll">
          <div className="moon-prompt-writing" dir="auto">
            <div aria-hidden className="moon-prompt-copy">
              {pieces}
            </div>
            <textarea
              ref={field}
              rows={1}
              value={text}
              aria-label={words.label}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? `${uid}-error` : undefined}
              placeholder={words.placeholder}
              readOnly={sending}
              onChange={(e) => setText(e.target.value)}
              onCompositionStart={() => (composing.current = true)}
              onCompositionEnd={() => (composing.current = false)}
              onKeyDown={(e) => {
                if (e.key !== "Enter" || e.shiftKey || composing.current || e.nativeEvent.isComposing) return;
                e.preventDefault();
                void send();
              }}
              onPaste={(e) => {
                if (!attach) return;
                if (e.clipboardData.files.length) {
                  e.preventDefault();
                  return add(e.clipboardData.files);
                }
                const pasted = e.clipboardData.getData("text/plain");
                if (!pasteAsFile || pasted.length < pasteAsFile) return;
                e.preventDefault();
                add([new File([pasted], words.pasted(pasted.split("\n").length), { type: "text/plain" })]);
              }}
            />
          </div>
        </div>
        {error && (
          <p id={`${uid}-error`} role="alert" className="moon-prompt-error">
            {error}
          </p>
        )}
      </div>

      <div className="moon-prompt-row">
        {attach && (
          <>
            <button type="button" className="moon-prompt-tool moon-target" data-square aria-label={words.attach} onClick={() => picker.current?.click()}>
              <Plus aria-hidden />
            </button>
            <input ref={picker} type="file" multiple accept={accept} hidden onChange={(e) => (add(e.target.files ?? []), (e.target.value = ""), field.current?.focus())} />
          </>
        )}
        {tools.length > 0 && (
          <div role="group" className="moon-prompt-tools">
            {tools.map((t) => {
              const live = isOn(t.id);
              const why = byHand[t.id] === undefined && live ? [...new Set(called(t.id).map((c) => `“${text.slice(c.from, c.to)}”`))].join(", ") : "";
              return (
                <button
                  key={t.id}
                  type="button"
                  className="moon-prompt-tool moon-target"
                  aria-pressed={live}
                  aria-label={t.label}
                  aria-description={why ? words.because(why) : undefined}
                  title={why ? words.because(why) : t.label}
                  onPointerEnter={(e) => e.pointerType === "mouse" && setLooking(live ? t.id : null)}
                  onPointerLeave={() => setLooking(null)}
                  onFocus={(e) => e.currentTarget.matches(":focus-visible") && setLooking(live ? t.id : null)}
                  onBlur={() => setLooking(null)}
                  onClick={() => {
                    setLooking(null);
                    setByHand((h) => ({ ...h, [t.id]: !live }));
                  }}
                >
                  {t.icon}
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        )}
        <span className="moon-prompt-space" />
        {models.length > 0 && (
          <Select.Root value={model ?? null} onValueChange={(id) => id && (setOwnModel(id), onModelChange?.(id))} items={models.map((m) => ({ value: m.id, label: m.label }))}>
            <Select.Trigger aria-label={words.model} className="moon-prompt-tool moon-prompt-model moon-target">
              <span>{chosen?.label}</span>
              <ChevronDown aria-hidden />
            </Select.Trigger>
            <Select.Portal>
              <Select.Positioner side="top" align="end" sideOffset={8} alignItemWithTrigger={false} className="moon-prompt-positioner">
                <Select.Popup className="moon-prompt-popup">
                  {models.map((m) => (
                    <Select.Item key={m.id} value={m.id} className="moon-prompt-option">
                      <span>
                        <Select.ItemText>{m.label}</Select.ItemText>
                        {m.note && <small>{m.note}</small>}
                      </span>
                      <Select.ItemIndicator>
                        <Check aria-hidden />
                      </Select.ItemIndicator>
                    </Select.Item>
                  ))}
                </Select.Popup>
              </Select.Positioner>
            </Select.Portal>
          </Select.Root>
        )}
        {busy && onStop ? (
          <button type="button" className="moon-prompt-send moon-target" aria-label={words.stop} onClick={onStop}>
            <Square aria-hidden fill="currentColor" strokeWidth={0} data-stop />
          </button>
        ) : (
          <button type="submit" className="moon-prompt-send moon-target" aria-label={words.send} disabled={!ready}>
            <ArrowUp aria-hidden />
          </button>
        )}
      </div>
    </form>
  );
}

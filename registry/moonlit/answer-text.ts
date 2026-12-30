/*
 * Reads a reply that is still being written.
 *
 * It knows the marks models use: paragraphs, headings, lists, quotes, code,
 * tables, bold, italics, code in a line and links. What makes it different is
 * the end of the text: a mark that hasn't been closed is taken at its word,
 * and one that can't be read yet is held back, so asterisks and pipes never
 * show and nothing already on the page changes its mind.
 *
 * Every piece remembers where it stood in the text, which is how the words a
 * source stands behind are found again after the marks have gone.
 */

export type Run = { from: number; to: number; strong?: boolean; em?: boolean; code?: boolean; href?: string };
export type Block =
  | { kind: "p" | "quote"; from: number; to: number; runs: Run[] }
  | { kind: "heading"; from: number; to: number; level: number; runs: Run[] }
  | { kind: "list"; from: number; to: number; ordered: boolean; start: number; items: { from: number; depth: number; runs: Run[] }[] }
  | { kind: "code"; from: number; to: number; lang: string; body: [number, number]; open: boolean }
  | { kind: "table"; from: number; to: number; align: ("start" | "center" | "end")[]; head: Run[][]; rows: Run[][][] }
  | { kind: "rule"; from: number; to: number };

const safe = (href: string) => (/^(https?:|mailto:|\/|#)/i.test(href) ? href : undefined);

/** The marks inside a line. `open` says more may still come after it. */
export function readLine(src: string, from: number, to: number, open: boolean, is: Omit<Run, "from" | "to"> = {}): Run[] {
  const out: Run[] = [];
  let plain = from;
  let i = from;
  const flush = (end: number) => {
    if (end > plain) out.push({ from: plain, to: end, ...is });
  };
  while (i < to) {
    const c = src[i]!;
    if (c === "\\" && i + 1 < to && /[\\`*_[\]#|]/.test(src[i + 1]!)) {
      flush(i);
      plain = i + 1;
      i += 2;
      continue;
    }
    if (c === "`") {
      const end = src.indexOf("`", i + 1);
      const closed = end > 0 && end < to;
      if (closed || open) {
        flush(i);
        if ((closed ? end : to) > i + 1) out.push({ from: i + 1, to: closed ? end : to, ...is, code: true });
        i = plain = closed ? end + 1 : to;
        continue;
      }
    }
    if (c === "*" || c === "_") {
      const two = src[i + 1] === c;
      const mark = two ? c + c : c;
      const inside = i + mark.length;
      // an underscore inside a word is part of its name
      const starts = inside < to && /\S/.test(src[inside]!) && (c === "*" || i === from || !/\w/.test(src[i - 1]!));
      if (starts && !(two ? is.strong : is.em)) {
        let end = src.indexOf(mark, inside);
        while (end > 0 && end < to && !two && src[end + 1] === c) end = src.indexOf(mark, end + 2);
        const closed = end > inside && end < to;
        if (closed || open) {
          flush(i);
          const stop = closed ? end : to;
          // half of a closing pair may have come
          const trim = !closed && two && src[to - 1] === c ? to - 1 : stop;
          out.push(...readLine(src, inside, trim, open && !closed, { ...is, [two ? "strong" : "em"]: true }));
          i = plain = closed ? end + mark.length : to;
          continue;
        }
      }
      if (inside >= to && open) {
        flush(i);
        plain = to;
        break;
      }
      i += mark.length;
      continue;
    }
    if (c === "[" && !is.href) {
      const link = /^\[([^\]\n]*)\]\(([^)\s]*)\)/.exec(src.slice(i, to));
      if (link) {
        flush(i);
        out.push(...readLine(src, i + 1, i + 1 + link[1]!.length, false, { ...is, href: safe(link[2]!) }));
        i = plain = i + link[0].length;
        continue;
      }
      const half = open && /^\[([^\]\n]*)(\]?|\]\([^)\s]*)$/.exec(src.slice(i, to));
      if (half) {
        flush(i);
        out.push(...readLine(src, i + 1, i + 1 + half[1]!.length, false, is));
        plain = to;
        break;
      }
    }
    i++;
  }
  flush(to);
  return out;
}

const cells = (src: string, from: number, to: number): [number, number][] => {
  const out: [number, number][] = [];
  let a = src[from] === "|" ? from + 1 : from;
  for (let i = a; i <= to; i++) {
    if (i < to && !(src[i] === "|" && src[i - 1] !== "\\")) continue;
    if (i === to && !src.slice(a, i).trim()) break;
    let [x, y] = [a, i];
    while (x < y && /\s/.test(src[x]!)) x++;
    while (y > x && /\s/.test(src[y - 1]!)) y--;
    out.push([x, y]);
    a = i + 1;
  }
  return out;
};
const RULED = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/;

/** The reply as blocks. `open` says it's still being written. */
export function readBlocks(src: string, open: boolean): Block[] {
  const lines: [number, number][] = [];
  for (let a = 0; a <= src.length; ) {
    const n = src.indexOf("\n", a);
    lines.push([a, n < 0 ? src.length : n]);
    if (n < 0) break;
    a = n + 1;
  }
  const out: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const [a, b] = lines[i]!;
    const text = src.slice(a, b);
    const last = i === lines.length - 1;
    if (!text.trim()) {
      i++;
      continue;
    }
    // a line that so far is only a mark doesn't say what it is yet
    if (last && open && /^\s*([#>\-*_+`|]+|\d+[.)]?)\s*$/.test(text) && !/^\s*```/.test(text)) break;
    const fence = /^\s*(```|~~~)\s*([\w+#.-]*)/.exec(text);
    if (fence) {
      let j = i + 1;
      while (j < lines.length && !src.slice(...lines[j]!).trim().startsWith(fence[1]!)) j++;
      const closed = j < lines.length;
      const from = lines[i + 1]?.[0] ?? b;
      let to = closed ? Math.max(from, lines[j]![0] - 1) : src.length;
      if (!closed && open) while (to > from && src[to - 1] === "`") to--;
      out.push({ kind: "code", from: a, to: closed ? lines[j]![1] : src.length, lang: fence[2] ?? "", body: [from, to], open: !closed && open });
      i = j + 1;
      continue;
    }
    const heading = /^(#{1,6})\s+/.exec(text);
    if (heading) {
      out.push({ kind: "heading", from: a, to: b, level: heading[1]!.length, runs: readLine(src, a + heading[0].length, b, last && open) });
      i++;
      continue;
    }
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(text)) {
      out.push({ kind: "rule", from: a, to: b });
      i++;
      continue;
    }
    if (/^\s*\|/.test(text)) {
      const under = lines[i + 1];
      if (open && (last || i + 1 === lines.length - 1)) {
        // a table shows once its head and its rule are both there and whole, as the rule says how the columns lie
        break;
      } else if (!under || !RULED.test(src.slice(...under))) {
        // only a line that begins with a bar
      } else {
        const rule = src.slice(...under).trim().replace(/^\||\|$/g, "").split("|");
        const rows: Run[][][] = [];
        let j = i + 2;
        while (j < lines.length && /^\s*\|/.test(src.slice(...lines[j]!))) {
          // and a row once it's whole
          if (j === lines.length - 1 && open) break;
          rows.push(cells(src, ...lines[j]!).map(([x, y]) => readLine(src, x, y, false)));
          j++;
        }
        out.push({
          kind: "table",
          from: a,
          to: lines[j - 1]![1],
          align: rule.map((r) => (/^\s*:-+:\s*$/.test(r) ? "center" : /-:\s*$/.test(r) ? "end" : "start")),
          head: cells(src, a, b).map(([x, y]) => readLine(src, x, y, false)),
          rows,
        });
        if (j === lines.length - 1 && open && /^\s*\|/.test(src.slice(...lines[j]!))) break;
        i = j;
        continue;
      }
    }
    const bullet = /^(\s*)([-*+]|(\d+)[.)])\s+/;
    const first = bullet.exec(text);
    if (first) {
      const items: { from: number; depth: number; runs: Run[] }[] = [];
      const ordered = !!first[3];
      let j = i;
      let end = b;
      for (; j < lines.length; j++) {
        const [x, y] = lines[j]!;
        const one = src.slice(x, y);
        const m = bullet.exec(one);
        const tail = j === lines.length - 1 && open;
        // a number waits for its first word
        if (tail && m && !one.slice(m[0].length).trim()) break;
        if (m && (m[1]!.length > 1 || !!m[3] === ordered)) items.push({ from: x, depth: Math.min(3, Math.floor(m[1]!.length / 2)), runs: readLine(src, x + m[0].length, y, tail) });
        else if (one.trim() && /^\s{2,}/.test(one) && items.length) items[items.length - 1]!.runs.push({ from: x, to: x }, ...readLine(src, x + /^\s*/.exec(one)![0].length, y, tail));
        else if (!one.trim() && bullet.test(src.slice(...(lines[j + 1] ?? [0, 0])))) continue;
        else break;
        end = y;
      }
      out.push({ kind: "list", from: a, to: end, ordered, start: Number(first[3] ?? 1), items });
      i = j;
      continue;
    }
    // everything else runs on to the next blank line, or to a line that starts something of its own
    const quote = /^\s*>\s?/.exec(text);
    const runs: Run[] = [];
    let j = i;
    for (; j < lines.length; j++) {
      const [x, y] = lines[j]!;
      const one = src.slice(x, y);
      if (!one.trim() || (j > i && (/^\s*(#{1,6}\s|```|~~~|\|)/.test(one) || (!quote && bullet.test(one)))) || !!quote !== /^\s*>/.test(one)) break;
      const skip = quote ? /^\s*>\s?/.exec(one)![0].length : 0;
      if (runs.length) runs.push({ from: x, to: x });
      runs.push(...readLine(src, x + skip, y, j === lines.length - 1 && open));
    }
    out.push({ kind: quote ? "quote" : "p", from: a, to: lines[j - 1]![1], runs });
    i = j;
  }
  return out;
}

/** As far as the last whole word, so that no word is ever seen half written. */
export function wholeWords(text: string, upTo = text.length) {
  if (upTo >= text.length && /\s$/.test(text)) return text.length;
  let i = Math.min(upTo, text.length);
  while (i > 0 && !/\s/.test(text[i - 1]!)) i--;
  return i;
}

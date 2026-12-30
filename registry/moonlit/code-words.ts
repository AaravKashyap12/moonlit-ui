/*
 * Reads code well enough to colour it.
 *
 * It isn't a parser. It knows what comments, strings, numbers and the words of
 * a language look like, for the languages people paste most, and leaves the
 * rest as it is. That keeps it small, and right about code that isn't finished:
 * a string still being written is a string to the end of its line, and nothing
 * further up changes its mind when more arrives.
 */

export type CodeKind = "comment" | "string" | "number" | "keyword" | "name" | "type" | "tag" | "added" | "removed";
export type CodeToken = { text: string; kind?: CodeKind };

const set = (words: string) => new Set(words.split(" "));
const JS = set("as async await break case catch class const continue debugger default delete do else enum export extends finally for from function get if implements import in infer instanceof interface keyof let new of private protected public readonly return satisfies set static super switch throw try type typeof var void while with yield");
const FIXED = set("true false null undefined None True False nil NULL NaN Infinity this self super iota");
const WORDS: Record<string, Set<string>> = {
  js: JS,
  python: set("and as assert async await break case class continue def del elif else except finally for from global if import in is lambda match nonlocal not or pass raise return try while with yield"),
  sql: set("add all alter analyze and as asc begin between by cascade case check column commit conflict constraint create cross database default delete desc distinct do drop else end except exists explain foreign from full grant group having if in index inner insert intersect into is join key lateral left like limit not nothing offset on or order outer over partition primary references returning revoke right rollback row rows select set table then to transaction trigger truncate union unique update using values view when where window with"),
  go: set("break case chan const continue default defer else fallthrough for func go goto if import interface map package range return select struct switch type var"),
  rust: set("as async await break const continue crate dyn else enum extern fn for if impl in let loop match mod move mut pub ref return static struct trait type unsafe use where while"),
  c: set("abstract auto break case catch class const constexpr continue default delete do else enum explicit export extends extern final finally for foreach func fun friend goto if implements import in include inline instanceof interface internal let namespace new operator out override package private protected public readonly record ref return sealed static struct switch synchronized template throw throws try typedef typename union using val var virtual void volatile while yield"),
  ruby: set("alias and begin break case class def do else elsif end ensure for if in module next not or redo require rescue retry return then undef unless until when while yield"),
  shell: set("case do done elif else esac export fi for function if in local return then until while"),
};
/** What people write after the three backticks, and what it's read as. */
const NAMES: Record<string, string> = {
  js: "js", javascript: "js", mjs: "js", cjs: "js", jsx: "js", ts: "js", typescript: "js", tsx: "js",
  py: "python", python: "python", sql: "sql", postgres: "sql", postgresql: "sql", mysql: "sql", sqlite: "sql",
  go: "go", golang: "go", rs: "rust", rust: "rust",
  c: "c", h: "c", cpp: "c", "c++": "c", cs: "c", csharp: "c", java: "c", kt: "c", kotlin: "c", swift: "c", php: "c", dart: "c",
  rb: "ruby", ruby: "ruby", sh: "shell", bash: "shell", zsh: "shell", shell: "shell", console: "shell",
  json: "json", jsonc: "json", yaml: "yaml", yml: "yaml", toml: "yaml", ini: "yaml", env: "yaml",
  css: "css", scss: "css", less: "css", html: "html", xml: "html", svg: "html", vue: "html", svelte: "html", diff: "diff", patch: "diff",
};

type Rule = [RegExp, CodeKind | ((text: string, before: string, after: string) => CodeKind | undefined)];
const NUMBER: Rule = [/(?<![\w$])(?:0[xob][\da-f_]+|\d[\d_]*(?:\.\d+)?(?:e[+-]?\d+)?)(?:n|px|r?em|vh|vw|ms|s|fr|deg|%)?(?![\w$])/iy, "number"];
const STRINGS: Rule = [/"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?/y, "string"];
const SLASHES: Rule = [/\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)/y, "comment"];
const HASH: Rule = [/#[^\n]*/y, "comment"];

const word = (words: Set<string>, any = false): Rule => [
  /[A-Za-z_$][\w$]*/y,
  (text, before, after) => {
    if (/\.\s*$/.test(before)) return /^\s*\(/.test(after) ? "name" : undefined;
    if (FIXED.has(text)) return "number";
    // get, set, from and the like are ordinary names when they're called
    if (words.has(any ? text.toLowerCase() : text) && !/^\s*:(?!:)/.test(after) && !(/^(?:get|set|from|of|type|as|match)$/.test(text) && /^\(/.test(after))) return "keyword";
    if (/^\s*\(/.test(after)) return "name";
    return !any && /^[A-Z]/.test(text) && /[a-z]/.test(text) ? "type" : undefined;
  },
];
/** `<Name` where a value could start, and not `a < b` or `Array<string>`. */
const JSX: Rule = [/<\/?[A-Za-z][\w.:-]*|\/>/y, (text, before) => (text === "/>" || text.startsWith("</") || (text.startsWith("<") && (!/[\w$)\]]\s*$/.test(before) || /\b(?:return|yield|default)\s*$/.test(before))) ? "tag" : undefined)];

const RULES: Record<string, Rule[]> = {
  js: [SLASHES, STRINGS, JSX, [/@[\w.]+/y, "name"], NUMBER, word(JS)],
  python: [HASH, [/[rbf]{0,2}("""|\'\'\')[\s\S]*?(?:\1|$)/iy, "string"], [/[rbf]{0,2}(?:"(?:\\.|[^"\\\n])*"?|\'(?:\\.|[^\'\\\n])*\'?)/iy, "string"], [/@[\w.]+/y, "name"], NUMBER, word(WORDS.python!)],
  sql: [[/--[^\n]*|\/\*[\s\S]*?(?:\*\/|$)/y, "comment"], [/'(?:''|[^'])*'?/y, "string"], [/"[^"\n]*"?/y, "type"], [/\$\d+|:\w+/y, "number"], NUMBER, word(WORDS.sql!, true)],
  go: [SLASHES, STRINGS, [/`[^`]*`?/y, "string"], NUMBER, word(WORDS.go!)],
  rust: [SLASHES, [/"(?:\\.|[^"\\])*"?/y, "string"], [/#!?\[[^\]\n]*\]?/y, "name"], [/'[a-z_]\w*(?!')/y, "type"], [/'(?:\\.|[^'\\\n])'/y, "string"], NUMBER, word(WORDS.rust!)],
  c: [SLASHES, STRINGS, [/#\w+[^\n]*|@\w+/y, "name"], NUMBER, word(WORDS.c!)],
  ruby: [HASH, STRINGS, [/:\w+/y, "number"], NUMBER, word(WORDS.ruby!)],
  shell: [
    [/(?<![\w$])#[^\n]*/y, "comment"],
    STRINGS,
    [/\$\{[^}\n]*\}?|\$\w+/y, "number"],
    [/(?<=\s)--?[\w-]+/y, "type"],
    [/[\w./@-]+/y, (text, before) => (WORDS.shell!.has(text) ? "keyword" : /(?:^|[\n;|&(]|&&|\|\||\$)\s*$/.test(before) && !/^[\d./-]+$/.test(text) ? "name" : undefined)],
  ],
  json: [SLASHES, [/"(?:\\.|[^"\\\n])*"?/y, (_, _before, after) => (/^\s*:/.test(after) ? "type" : "string")], NUMBER, word(new Set())],
  yaml: [[/(?<!\S)[#;][^\n]*/y, "comment"], [/^[ \t]*\[[^\]\n]*\]?/my, "name"], [/[\w.-]+(?=\s*[:=](?:\s|$))/y, "type"], STRINGS, NUMBER, word(new Set())],
  css: [SLASHES, STRINGS, [/@[\w-]+/y, "keyword"], [/--[\w-]+/y, "name"], [/#[\da-f]{3,8}(?![\w-])/iy, "number"], NUMBER, [/[\w-]+(?=\s*:\s*[^;{}]*(?:[;}\n]|$))/y, "type"], [/[.#&:]?:?[A-Za-z][\w-]*/y, (text, before, after) => (/^\(/.test(after) ? "name" : /[.#&]/.test(text[0]!) && !/:[^;{}]*$/.test(before) ? "tag" : undefined)]],
  html: [[/<!--[\s\S]*?(?:-->|$)/y, "comment"], [/<\/?[A-Za-z][\w:-]*|\/?>/y, "tag"], [/(?<=\s)[@:\w-]+(?==)/y, "type"], [/(?<==)(?:"[^"]*"?|'[^']*'?)/y, "string"]],
  diff: [[/^(?:@@[^\n]*|diff [^\n]*|index [^\n]*|--- [^\n]*|\+\+\+ [^\n]*)/my, "comment"], [/^\+[^\n]*/my, "added"], [/^-[^\n]*/my, "removed"]],
};

/** The language something is read as, or null for one it doesn't know. */
export const codeName = (lang: string) => NAMES[lang.trim().toLowerCase()] ?? null;

function read(code: string, name: string): CodeToken[] {
  const rules = RULES[name]!;
  const out: CodeToken[] = [];
  const add = (text: string, kind?: CodeKind) => {
    const last = out[out.length - 1];
    if (last && last.kind === kind) last.text += text;
    else out.push({ text, kind });
  };
  let i = 0;
  while (i < code.length) {
    // words in a template string, with real code between them
    if (name === "js" && code[i] === "`") {
      let from = i++;
      while (i < code.length && code[i] !== "`") {
        if (code[i] === "\\") i += 2;
        else if (code[i] === "$" && code[i + 1] === "{") {
          add(code.slice(from, i), "string");
          let deep = 1;
          let to = i + 2;
          while (to < code.length && deep) deep += code[to] === "{" ? 1 : code[to] === "}" ? -1 : 0, to++;
          const shut = deep ? to : to - 1;
          add("${");
          for (const t of read(code.slice(i + 2, shut), name)) add(t.text, t.kind);
          if (!deep) add("}");
          from = i = to;
        } else i++;
      }
      i = Math.min(code.length, i + 1);
      add(code.slice(from, i), "string");
      continue;
    }
    let took = 0;
    for (const [shape, kind] of rules) {
      shape.lastIndex = i;
      const text = shape.exec(code)?.[0];
      if (!text) continue;
      const is = typeof kind === "string" ? kind : kind(text, code.slice(Math.max(0, i - 80), i), code.slice(i + text.length, i + text.length + 40));
      // a shape that isn't what it looked like leaves the text for the next rule
      if (!is && shape === JSX[0]) continue;
      add(text, is);
      took = text.length;
      break;
    }
    if (!took) add(code[i]!);
    i += took || 1;
  }
  return out;
}

/** Code as pieces of one kind each. Joined together they are exactly what went in. */
export function readCode(code: string, lang = ""): CodeToken[] {
  const name = codeName(lang);
  return name && code ? read(code, name) : code ? [{ text: code }] : [];
}

/** The same, a line at a time. */
export function readCodeLines(code: string, lang = ""): CodeToken[][] {
  const lines: CodeToken[][] = [[]];
  for (const { text, kind } of readCode(code, lang))
    text.split("\n").forEach((part, i) => {
      if (i) lines.push([]);
      if (part) lines[lines.length - 1]!.push({ text: part, kind });
    });
  return lines;
}

/**
 * A small TSX highlighter: comments, strings, keywords, JSX tags and
 * attributes, numbers. One ink at a few tints on the paper.
 * Good enough to read source on a proof page; not a parser.
 */

const KEYWORDS = new Set(
  "import export from const let var function return if else for of in as type interface extends default new typeof keyof true false null undefined async await switch case break satisfies".split(
    " ",
  ),
);

type Token = { t: "plain" | "comment" | "string" | "keyword" | "tag" | "attr" | "number" | "punct"; v: string };

function tokenize(src: string): Token[] {
  const out: Token[] = [];
  const re =
    /(\/\*[\s\S]*?\*\/|\/\/[^\n]*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|(<\/?[A-Za-z][\w.]*)|([A-Za-z_$][\w$-]*)(?==)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_$][\w$]*)|([{}()[\];,.<>/=+\-*!?:|&@#]+)|(\s+)/g;
  let m: RegExpExecArray | null;
  let last = 0;
  while ((m = re.exec(src))) {
    if (m.index > last) out.push({ t: "plain", v: src.slice(last, m.index) });
    last = re.lastIndex;
    if (m[1]) out.push({ t: "comment", v: m[1] });
    else if (m[2]) out.push({ t: "string", v: m[2] });
    else if (m[3]) out.push({ t: "tag", v: m[3] });
    else if (m[4]) out.push({ t: "attr", v: m[4] });
    else if (m[5]) out.push({ t: "number", v: m[5] });
    else if (m[6]) out.push({ t: KEYWORDS.has(m[6]) ? "keyword" : "plain", v: m[6] });
    else if (m[7]) out.push({ t: "punct", v: m[7] });
    else out.push({ t: "plain", v: m[0] });
  }
  if (last < src.length) out.push({ t: "plain", v: src.slice(last) });
  return out;
}

const ink: Record<Token["t"], string> = {
  plain: "text-foreground",
  comment: "text-muted-foreground italic",
  string: "text-muted-foreground",
  keyword: "text-foreground font-medium",
  tag: "text-foreground font-medium",
  attr: "text-muted-foreground",
  number: "text-muted-foreground",
  punct: "text-muted-foreground",
};

export function Code({ source, className }: { source: string; className?: string }) {
  const lines = source.replace(/\s+$/, "").split("\n");
  return (
    <pre className={className}>
      <code className="grid font-mono text-[12.5px] leading-[20px]">
        {lines.map((line, i) => (
          <span key={i} className="grid grid-cols-[2.5rem_1fr]">
            <span aria-hidden className="pr-4 text-right text-subtle-foreground/70 select-none">
              {i + 1}
            </span>
            <span className="whitespace-pre">
              {tokenize(line).map((tok, j) => (
                <span key={j} className={ink[tok.t]}>
                  {tok.v}
                </span>
              ))}
              {line.length === 0 && " "}
            </span>
          </span>
        ))}
      </code>
    </pre>
  );
}

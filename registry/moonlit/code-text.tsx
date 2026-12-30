import { memo } from "react";
import { readCode, type CodeToken } from "./code-words";
import "./moonlit.css";
import "./code-text.css";

/** Pieces of code, each in the colour of what it is. */
export const CodePieces = ({ of }: { of: CodeToken[] }) =>
  of.map(({ text, kind }, i) =>
    kind ? (
      <span key={i} className="moon-code" data-kind={kind}>
        {text}
      </span>
    ) : (
      text
    ),
  );

/** Code in colour, to put inside a `<code>` of your own. */
export const CodeText = memo(function CodeText({ code, lang }: { code: string; lang?: string }) {
  return <CodePieces of={readCode(code, lang)} />;
});

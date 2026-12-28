/**
 * One word in a heading, set as it will read. It used to rise into place on
 * scroll, which left it invisible until JavaScript ran and made the reader
 * wait for a title. Headings now render whole from the first paint; the
 * component stays so the word can be styled on its own.
 */
export function LiftWord({ children }: { children: string; delay?: number }) {
  return <span className="inline-block">{children}</span>;
}

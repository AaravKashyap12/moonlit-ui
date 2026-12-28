/** A hint in the reader's own terms: one sentence for a mouse and keys, another for a finger. */
export function Tip({ touch, children }: { touch: React.ReactNode; children: React.ReactNode }) {
  return (
    <>
      <span className="pointer-coarse:hidden">{children}</span>
      <span className="hidden pointer-coarse:inline">{touch}</span>
    </>
  );
}

import type { PartMeta } from "@/site/parts/types";

/**
 * Demo files are client modules. Their `part` metadata lives in site/parts/<id>.ts,
 * which stays server-safe so pages and agents.md can read it.
 *
 * One file per part in site/demos/<id>.tsx exports `demo: Demo`.
 * The catalogue, the component page and the command menu are built from these.
 */
export type Demo = {
  /** Catalogue metadata. `no` is assigned from the order in site/demos/index.ts. */
  part: PartMeta;
  /** The full specimen on the component page. `state` is one of part.states[].id. */
  Proof: (props: { state: string }) => React.ReactNode;
  /**
   * The catalogue tile: a small, quiet specimen about 260 × 150 px.
   * It is inert (no focus, no pointer). Every time `run` increases, play the
   * part's signature motion once, so the tile can be "pressed" like a key.
   * run = 0 means the resting state, which must already look finished.
   */
  Tile: (props: { run: number }) => React.ReactNode;
  /** Optional: what a generic agent would ship, plain Tailwind gray, for the compare toggle. */
  Default?: (props: { state: string }) => React.ReactNode;
};

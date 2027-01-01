/** What site/demos/<id>.tsx exports as `demo`: one file for each part. What is written about the part is in site/parts/<id>.ts. */
export type Demo = {
  /** An example on the part's page. `state` is the id of one of the part's states. */
  Proof: (props: { state: string }) => React.ReactNode;
  /**
   * The tile in the catalogue: a small, quiet specimen about 260 × 150 px.
   * It is inert (no focus, no pointer). Every time `run` increases, play the
   * part's signature motion once, so the tile can be "pressed" like a key.
   * run = 0 means the resting state, which must already look finished.
   */
  Tile: (props: { run: number }) => React.ReactNode;
};

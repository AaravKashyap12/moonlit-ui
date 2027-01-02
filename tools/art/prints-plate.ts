/* Draws one picture on a plate and prints it. */

import { Plate } from "./prints-ink";
import { heads, type Head } from "./prints-heads";
import { views, type View } from "./prints-views";

export type Picture = View | Head;
const drawings: Record<Picture, (p: Plate) => void> = { ...views, ...heads };

export async function draw(name: Picture): Promise<Blob> {
  const p = new Plate(Object.keys(drawings).indexOf(name));
  drawings[name](p);
  const c = p.print();
  if ("convertToBlob" in c) return c.convertToBlob();
  return new Promise((done, no) => c.toBlob((b) => (b ? done(b) : no(new Error("The plate could not be printed.")))));
}

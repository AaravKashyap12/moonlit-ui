import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { partById, parts } from "@/site/catalogue";
import { PreviewStage } from "@/site/preview-stage";

export const metadata: Metadata = { robots: { index: false } };

export const generateStaticParams = () => parts.flatMap((p) => p.states.map((s) => ({ id: p.id, state: s.id })));

/**
 * One example of one part, alone on the page, for the measured previews (loaded in an iframe). Each is made when the
 * site is built, so the first frame is already the right one and a reader's visit asks nothing of a server.
 * /preview/<part>?state=<example> comes here too (next.config.ts).
 */
export default async function Example({ params }: { params: Promise<{ id: string; state: string }> }) {
  const { id, state } = await params;
  if (!partById[id]) notFound();
  return <PreviewStage id={id} state={partById[id].states.some((s) => s.id === state) ? state : undefined} />;
}

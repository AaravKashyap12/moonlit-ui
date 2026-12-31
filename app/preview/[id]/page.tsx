import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { partById, parts } from "@/site/catalogue";
import { PreviewStage } from "@/site/preview-stage";

export const metadata: Metadata = { robots: { index: false } };

export const generateStaticParams = () => parts.map((p) => ({ id: p.id }));

/** One part alone on the page, in its first example. */
export default async function Preview({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!partById[id]) notFound();
  return <PreviewStage id={id} />;
}

import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { partById, parts } from "@/site/catalogue";
import { PreviewStage } from "@/site/preview-stage";

export const metadata: Metadata = { robots: { index: false } };

export function generateStaticParams() {
  return parts.map((p) => ({ id: p.id }));
}

/**
 * One part alone on the page, for the measured previews (loaded in an iframe).
 * The state comes from the URL on the server, so the first frame is already
 * the right example: no default flash, no remount after hydration.
 */
export default async function Preview({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const part = partById[(await params).id];
  if (!part) notFound();
  const s = (await searchParams).state;
  const state = typeof s === "string" && part.states.some((x) => x.id === s) ? s : undefined;
  return <PreviewStage id={part.id} state={state} />;
}

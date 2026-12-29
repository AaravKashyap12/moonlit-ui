import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { partById, parts } from "@/site/catalogue";
import { LIBRARY_NAME } from "@/site/config";
import { PartPage } from "@/site/part-page";
import { filesOf } from "@/site/registry";
import { SiteHeader } from "@/site/shell";
import { HomeFooter } from "@/site/home/footer";

export function generateStaticParams() {
  return parts.map((p) => ({ id: p.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const part = partById[(await params).id];
  return { title: part ? `${part.name} · ${LIBRARY_NAME}` : LIBRARY_NAME, description: part?.behaviour, ...(part && { alternates: { types: { "text/markdown": `/components/${part.id}.md` } } }) };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const part = partById[(await params).id];
  if (!part) notFound();
  const { files } = await filesOf(part);
  return (
    <>
      <SiteHeader current="components" />
      <main>
        <PartPage id={part.id} files={files} />
      </main>
      <HomeFooter />
    </>
  );
}

import type { NextRequest } from "next/server";
import { partDoc } from "@/site/agents-doc";
import { partById } from "@/site/catalogue";
import { SITE_URL } from "@/site/config";

/** One part in plain text, served at /components/<part>.md (next.config.ts sends it here). */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const part = partById[(await params).id];
  if (!part) return new Response(`No part has that name. Every part is listed at ${request.nextUrl.origin}/llms.txt\n`, { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
  return new Response(partDoc(part, request.nextUrl.origin), { headers: { "content-type": "text/markdown; charset=utf-8", link: `<${SITE_URL}/components/${part.id}>; rel="canonical"` } });
}

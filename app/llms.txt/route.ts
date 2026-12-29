import type { NextRequest } from "next/server";
import { llmsTxt } from "@/site/agents-doc";

/** The library's index for language models (llmstxt.org), with absolute addresses on the origin it was asked for. */
export const GET = (request: NextRequest) => new Response(llmsTxt(request.nextUrl.origin), { headers: { "content-type": "text/plain; charset=utf-8" } });

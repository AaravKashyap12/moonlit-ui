import type { NextRequest } from "next/server";
import { wholeDoc } from "@/site/agents-doc";

/** Every part in one long file, for an agent that can't open links. */
export const GET = (request: NextRequest) => new Response(wholeDoc(request.nextUrl.origin), { headers: { "content-type": "text/plain; charset=utf-8" } });

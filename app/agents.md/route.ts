import type { NextRequest } from "next/server";
import { agentsDoc } from "@/site/agents-doc";

/**
 * The whole library as one plain-text file, for coding agents. Built per
 * request so every source address in it is absolute on the origin the agent
 * fetched it from.
 */
export function GET(request: NextRequest) {
  return new Response(agentsDoc(request.nextUrl.origin), { headers: { "content-type": "text/markdown; charset=utf-8" } });
}

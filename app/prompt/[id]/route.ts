import type { NextRequest } from "next/server";
import { partById } from "@/site/catalogue";
import { agentPrompt, landsIn } from "@/site/prompt";

/** What an agent is told about one part, for the desk on /agents: the browser asks for the one it wants instead of carrying them all. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const part = partById[(await params).id];
  if (!part) return Response.json({ error: "No part has that name." }, { status: 404 });
  return Response.json({ id: part.id, prompt: agentPrompt(part, request.nextUrl.origin), lands: landsIn(part) }, { headers: { "cache-control": "public, max-age=600" } });
}

import { NextResponse } from "next/server";
import { buildRenderBundle } from "@/lib/render-bundle";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// The text of the public pages, read by scripts/pull-content.mjs before a build.
// Everything here already appears on the public site.
export async function GET() {
  const { content, extras } = await buildRenderBundle();
  return NextResponse.json({ content, extras }, { headers: { "Cache-Control": "no-store" } });
}

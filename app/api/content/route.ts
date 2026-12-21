import { NextResponse } from "next/server";
import { applyContentUpdate } from "@/lib/content-policy";
import { getContent, publishStaticFiles, saveContent } from "@/lib/content-store";
import { jsonError, requireEditor, requireUser } from "@/lib/http";
import { invalidateRenderCache } from "@/lib/render-public";

export const runtime = "nodejs";

export async function GET() {
  const { user, response } = await requireUser();
  if (!user) return response;
  const stored = await getContent();
  return NextResponse.json({ ...stored, role: user.role });
}

export async function PUT(request: Request) {
  const { user, response } = await requireEditor(request);
  if (!user) return response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("The form could not be read.", 400);
  }

  const current = await getContent();
  const result = applyContentUpdate(current.content, body, user.role);
  if (!result.ok) return jsonError(result.error, 400, result.fieldErrors);

  const saved = await saveContent(result.content, user.email);
  invalidateRenderCache();

  let warning = "";
  try {
    await publishStaticFiles(saved.content);
  } catch (error) {
    console.error(error);
    warning = "Saved on the live site. The static HTML files were not rewritten.";
  }

  return NextResponse.json({ ...saved, role: user.role, warning });
}

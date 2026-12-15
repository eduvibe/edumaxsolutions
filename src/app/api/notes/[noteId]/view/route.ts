import { incrementNoteViews } from "@/lib/platform/store";
import { checkRateLimit, getClientIp } from "@/app/api/_lib/rateLimit";
import { NextRequest, NextResponse } from "next/server";

export async function POST(
  _req: NextRequest,
  ctx: { params: Promise<{ noteId: string }> }
) {
  const limit = checkRateLimit(`note-view:${getClientIp(_req)}`, 120, 60_000);
  if (!limit.ok) return NextResponse.json({ error: "Too many view updates" }, { status: 429 });

  const { noteId } = await ctx.params;
  const note = await incrementNoteViews(noteId);
  if (!note) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true, views: note.views });
}

import { NextResponse } from "next/server";
import { getOfficialTopicNoteContent } from "@/lib/platform/store";

function toPlainText(html: string) {
  return html
    .replace(/<\s*br\s*\/?>/gi, "\n")
    .replace(/<\/\s*(p|div|h[1-6]|li|tr)\s*>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function GET(_request: Request, context: { params: Promise<{ topicSlug: string; lessonNumber: string }> }) {
  const { topicSlug, lessonNumber: rawNumber } = await context.params;
  const lessonNumber = Number.parseInt(rawNumber, 10);
  if (!/^[a-z0-9-]{2,120}$/i.test(topicSlug) || !Number.isSafeInteger(lessonNumber) || lessonNumber <= 0) {
    return NextResponse.json({ error: "Invalid note request" }, { status: 400 });
  }

  try {
    const content = await getOfficialTopicNoteContent(topicSlug, lessonNumber);
    if (!content) return NextResponse.json({ error: "Note not found" }, { status: 404 });
    const filenameSlug = topicSlug.toLowerCase().replace(/[^a-z0-9-]+/g, "-");
    return new NextResponse(toPlainText(content), {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filenameSlug}-lesson-${lessonNumber}-note.txt"`,
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      },
    });
  } catch {
    return NextResponse.json({ error: "Notes are temporarily unavailable" }, { status: 503 });
  }
}

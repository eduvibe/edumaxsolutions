import { getPlatformRoleFromRequest, hasTutorAccess } from "@/lib/platform/session";
import { getSchemeWeekDetailsById } from "@/lib/platform/store";
import { canonicalSchemeSubjectSlug, displaySchemeSubjectName } from "@/lib/platform/scheme-subjects";
import JSZip from "jszip";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest, context: { params: Promise<{ weekId: string }> }) {
  if (!hasTutorAccess(getPlatformRoleFromRequest(request))) {
    return NextResponse.json({ error: "Teacher sign-in required to download unit resources", signInUrl: "/learn/teacher/login" }, { status: 401 });
  }
  const { weekId } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(weekId)) return NextResponse.json({ error: "Invalid topic id" }, { status: 400 });
  const week = await getSchemeWeekDetailsById(weekId);
  if (!week) return NextResponse.json({ error: "Topic not found" }, { status: 404 });

  const title = week.topic.trim() || `Week ${week.weekNumber ?? week.sequenceNumber}`;
  const subjectName = displaySchemeSubjectName(week.subjectSlug, week.subjectName);
  const subjectSlug = canonicalSchemeSubjectSlug(week.subjectSlug);
  const zip = new JSZip();
  zip.file("unit.json", JSON.stringify({
    subject: subjectName,
    class: week.classLevel,
    term: week.term,
    week: week.weekNumber ?? week.sequenceNumber,
    topic: title,
    content: week.subtopics,
    sourcePage: week.sourcePage,
  }, null, 2));
  zip.file("curriculum-outline.txt", [
    `${subjectName} — ${title}`,
    `${week.classLevel} · ${week.term} · Week ${week.weekNumber ?? week.sequenceNumber}`,
    "",
    "Imported topic content:",
    ...(week.subtopics.length ? week.subtopics.map((item, index) => `${index + 1}. ${item}`) : [week.content || "No detailed breakdown was included."]),
    "",
    week.sourcePage ? `Source document page ${week.sourcePage}` : "",
  ].filter(Boolean).join("\n"));
  const content = await zip.generateAsync({ type: "uint8array" });
  const filename = `${subjectSlug}-week-${week.weekNumber ?? week.sequenceNumber}.zip`.replace(/[^a-z0-9._-]/gi, "-");
  return new Response(content as BodyInit, {
    status: 200,
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}

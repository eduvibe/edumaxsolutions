import { getTopicResources, listNotesByTopicAndLesson, listQuestionsByTopicAndLesson } from "@/lib/platform/store";
import JSZip from "jszip";
import { formatAnswerKey, formatAssessmentSheet } from "@/lib/platform/resourcePack";
import { fetchCloudinaryAsset, isCloudinaryAssetUrl } from "@/lib/platform/cloudinaryAsset";
import { NextRequest, NextResponse } from "next/server";
import { getPlatformRoleFromRequest, hasTutorAccess } from "@/lib/platform/session";

function safeSlug(value: string) {
  return value.replace(/[^\w-]+/g, "-").replace(/-+/g, "-").replace(/(^-|-$)/g, "").toLowerCase();
}

export async function GET(_req: NextRequest, context: { params: Promise<{ topicSlug: string; lessonNumber: string }> }) {
  if (!hasTutorAccess(getPlatformRoleFromRequest(_req))) {
    return NextResponse.json({ error: "Teacher sign-in required to download resource packs", signInUrl: "/learn/teacher/login" }, { status: 401 });
  }
  const { topicSlug, lessonNumber: lessonNumberRaw } = await context.params;
  const lessonNumber = Number.parseInt(lessonNumberRaw, 10);

  if (!Number.isFinite(lessonNumber) || lessonNumber <= 0) {
    return NextResponse.json({ error: "Invalid lesson number" }, { status: 400 });
  }

  const resources = await getTopicResources(topicSlug);
  if (!resources) {
    return NextResponse.json({ error: "Topic not found" }, { status: 404 });
  }

  const { subject, topic, templates } = resources;

  const zip = new JSZip();
  const root = zip.folder(`${subject.slug}/${topic.slug}/lesson-${String(lessonNumber).padStart(2, "0")}`) ?? zip;

  const [notes, questions] = await Promise.all([
    listNotesByTopicAndLesson(topic.slug, lessonNumber),
    listQuestionsByTopicAndLesson(topic.slug, lessonNumber),
  ]);
  const lessonTemplates = templates.filter((t) => (t.lessonNumber ?? null) === lessonNumber);

  root.file(
    "manifest.json",
    JSON.stringify(
      {
        packFormatVersion: 1,
        resourceGroups: ["lesson-notes", "assessments", "teaching-resources"],
        subject: { id: subject.id, slug: subject.slug, name: subject.name },
        topic: { id: topic.id, slug: topic.slug, name: topic.name, yearGroup: topic.yearGroup ?? null },
        lessonNumber,
        generatedAt: new Date().toISOString(),
      },
      null,
      2
    )
  );
  root.file("PACK-README.txt", 'EduMax Learn topic pack (format version 1)\n\nThis archive groups the available material for the selected topic. Each lesson folder may contain:\n- notes/: editable plain-text lesson notes\n- quizzes/: structured assessment questions and answer information\n- resources/: original teaching resource files, including editable slide decks when provided\n\nOnly material currently available for this topic is included. Missing resource types are omitted.\nOpen manifest.json for the topic and lesson index. The original source files are preserved where the host permits a direct copy.\n');

  const notesFolder = root.folder("notes") ?? root;
  for (const n of notes) {
    notesFolder.file(`${n.id}.txt`, `${n.title}\n\n${n.content}\n`);
    if (n.featuredImageUrl && isCloudinaryAssetUrl(n.featuredImageUrl)) {
      try {
        const file = await fetchCloudinaryAsset(n.featuredImageUrl);
        notesFolder.file(`${n.id}-image-${file.filename}`, file.bytes, { binary: true });
      } catch {
        notesFolder.file(`${n.id}-image.url.txt`, `${n.featuredImageUrl}\n`);
      }
    } else if (n.featuredImageUrl) {
      notesFolder.file(`${n.id}-image.url.txt`, `${n.featuredImageUrl}\n`);
    }
  }

  const quizFolder = root.folder("quizzes") ?? root;
  for (const q of questions) {
    quizFolder.file(`${q.id}.json`, JSON.stringify(q, null, 2));
    if (q.questionImageUrl && isCloudinaryAssetUrl(q.questionImageUrl)) {
      try {
        const file = await fetchCloudinaryAsset(q.questionImageUrl);
        quizFolder.file(`${q.id}-image-${file.filename}`, file.bytes, { binary: true });
      } catch {
        quizFolder.file(`${q.id}-image.url.txt`, `${q.questionImageUrl}\n`);
      }
    } else if (q.questionImageUrl) {
      quizFolder.file(`${q.id}-image.url.txt`, `${q.questionImageUrl}\n`);
    }
  }

  if (questions.length > 0) {
    root.file("assessment.txt", formatAssessmentSheet(topic.name, questions));
    root.file("teacher-answer-key.txt", formatAnswerKey(topic.name, questions));
  }

  const resourcesFolder = root.folder("resources") ?? root;
  for (const t of lessonTemplates) {
    const ext = t.fileUrl.split("?")[0].split(".").pop();
    const fallbackName = `${t.id}-${safeSlug(t.title)}.${ext && ext.length <= 8 ? ext : "bin"}`;
    if (isCloudinaryAssetUrl(t.fileUrl)) {
      try {
        const file = await fetchCloudinaryAsset(t.fileUrl);
        resourcesFolder.file(`${t.resourceType ?? "slides"}/${file.filename || fallbackName}`, file.bytes, { binary: true });
      } catch {
        resourcesFolder.file(`${t.id}.${(t.resourceType ?? "slides")}.url.txt`, `${t.title}\n${t.description}\n\n${t.fileUrl}\n`);
      }
    } else {
      resourcesFolder.file(`${t.id}.${(t.resourceType ?? "slides")}.url.txt`, `${t.title}\n${t.description}\n\n${t.fileUrl}\n`);
    }
  }

  const content = await zip.generateAsync({ type: "uint8array" });
  const filename = `${topic.slug}-lesson-${lessonNumber}.zip`;
  const buf = content.buffer as ArrayBuffer;
  const body = buf.slice(content.byteOffset, content.byteOffset + content.byteLength);

  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}

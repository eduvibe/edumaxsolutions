import { publicServiceError } from "@/app/api/_lib/publicError";
import { createTopic } from "@/lib/platform/store";
import { NextRequest, NextResponse } from "next/server";
import { getPlatformPublicEnv } from "@/lib/platform/env";
import { requireTutor } from "@/app/api/_lib/supabaseAuth";
import { rejectProductionDemoWrite } from "@/app/api/_lib/demoWrites";
import { readBoundedJsonObject } from "@/app/api/_lib/boundedRequestBody";

export async function POST(req: NextRequest) {
  const env = getPlatformPublicEnv();
  if (env.platformMode === "supabase" && env.supabaseConfigured) {
    const auth = await requireTutor(req);
    if ("error" in auth) return auth.error;
    return NextResponse.json({ error: "Curriculum topics are not writable yet in Supabase mode" }, { status: 501 });
  }

  const demoWriteError = rejectProductionDemoWrite();
  if (demoWriteError) return demoWriteError;

  const boundedBody = await readBoundedJsonObject(req, 16 * 1024);
  if (!boundedBody.ok) return NextResponse.json({ error: "Invalid request body" }, { status: boundedBody.reason === "too_large" ? 413 : 400 });
  const body = boundedBody.value as {
    subjectSlug?: string;
    name?: string;
    description?: string | null;
    yearGroup?: string | null;
    thread?: string | null;
    lessonCount?: number | null;
    schoolSection?: "primary" | "jss" | "sss" | null;
  };

  if (!body.subjectSlug || !body.name) {
    return NextResponse.json({ error: "Missing subjectSlug or name" }, { status: 400 });
  }

  try {
    const topic = createTopic({
      subjectSlug: body.subjectSlug,
      name: body.name,
      description: body.description ?? null,
      yearGroup: body.yearGroup ?? null,
      thread: body.thread ?? null,
      lessonCount: typeof body.lessonCount === "number" ? body.lessonCount : null,
      schoolSection: body.schoolSection ?? null,
    });
    return NextResponse.json({ topic });
  } catch (error) {
    return NextResponse.json({ error: publicServiceError(error, "topics.create") }, { status: 500 });
  }
}

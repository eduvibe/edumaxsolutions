import { publicServiceError } from "@/app/api/_lib/publicError";
import { NextResponse } from "next/server";
import { readBoundedJsonObject } from "@/app/api/_lib/boundedRequestBody";
import { z } from "zod";
import { getPlatformPublicEnv } from "@/lib/platform/env";
import { requireTutor } from "@/app/api/_lib/supabaseAuth";
import { revalidateTag } from "next/cache";
import { listCurriculumTopics } from "@/lib/platform/store";

const createSchema = z.object({
  subjectSlug: z.string().min(2).max(80),
  name: z.string().min(2).max(120),
  slug: z.string().min(2).max(120),
  description: z.string().max(500).nullable().optional(),
  yearGroup: z.string().max(40).nullable().optional(),
  yearOrder: z.number().int().positive().nullable().optional(),
  thread: z.string().max(60).nullable().optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
  schoolSection: z.enum(["primary", "jss", "sss"]).nullable().optional(),
  lessonCount: z.number().int().positive().nullable().optional(),
});

function deriveYearOrder(yearGroup: string | null | undefined) {
  if (!yearGroup) return null;
  const m = yearGroup.trim().match(/(\d{1,2})/);
  if (!m) return null;
  const n = Number.parseInt(m[1], 10);
  if (!Number.isFinite(n) || n <= 0 || n > 20) return null;
  return n;
}

export async function GET(req: Request) {
  const env = getPlatformPublicEnv();
  if (!(env.platformMode === "supabase" && env.supabaseConfigured)) {
    return NextResponse.json({ topics: [] }, { status: 200 });
  }
  const url = new URL(req.url);
  const subjectSlug = url.searchParams.get("subjectSlug") ?? undefined;
  const section = url.searchParams.get("schoolSection");
  const yearGroup = url.searchParams.get("yearGroup") ?? undefined;
  if (section && !["primary", "jss", "sss"].includes(section)) {
    return NextResponse.json({ error: "Invalid school section" }, { status: 400 });
  }
  if (!subjectSlug && !section && !yearGroup) {
    return NextResponse.json({ topics: [] }, { status: 200 });
  }

  try {
    const topics = await listCurriculumTopics({
      subjectSlug,
      schoolSection: section as "primary" | "jss" | "sss" | null ?? undefined,
      yearGroup,
    });
    return NextResponse.json({ topics }, {
      status: 200,
      headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" },
    });
  } catch (error) {
    return NextResponse.json({ error: publicServiceError(error, "curriculum.topics") }, { status: 400 });
  }
}

export async function POST(req: Request) {
  const env = getPlatformPublicEnv();
  if (!(env.platformMode === "supabase" && env.supabaseConfigured)) {
    return NextResponse.json({ error: "Not supported in demo mode" }, { status: 501 });
  }

  const auth = await requireTutor(req);
  if ("error" in auth) return auth.error;
  const { supabase } = auth;

  const boundedBody = await readBoundedJsonObject(req, 16 * 1024);
  if (!boundedBody.ok) return NextResponse.json({ error: "Invalid request body" }, { status: boundedBody.reason === "too_large" ? 413 : 400 });
  const body = boundedBody.value;
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input", details: parsed.error.flatten() }, { status: 400 });

  const { data: subj, error: subjErr } = await supabase.from("curriculum_subjects").select("id").eq("slug", parsed.data.subjectSlug).single();
  if (subjErr || !subj) return NextResponse.json({ error: "Invalid subject" }, { status: 400 });

  const t = parsed.data;
  const { data, error } = await supabase
    .from("curriculum_topics")
    .insert({
      subject_id: subj.id,
      name: t.name.trim(),
      slug: t.slug.trim(),
      description: t.description ?? null,
      year_group: t.yearGroup ?? null,
      year_order: t.yearOrder ?? deriveYearOrder(t.yearGroup),
      thread: t.thread ?? null,
      metadata: t.metadata ?? {},
      school_section: t.schoolSection ?? null,
      lesson_count: t.lessonCount ?? null,
    })
    .select("id")
    .single();
  if (error) return NextResponse.json({ error: publicServiceError(error, "curriculum.topics") }, { status: 400 });
  revalidateTag("curriculum-topics");
  return NextResponse.json({ ok: true, id: data.id }, { status: 201 });
}

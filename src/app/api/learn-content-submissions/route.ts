import { requireAdmin } from "@/app/api/_lib/supabaseAuth";
import { readBoundedJsonObject } from "@/app/api/_lib/boundedRequestBody";
import { publicServiceError } from "@/app/api/_lib/publicError";
import { getClientIp, checkRateLimit } from "@/app/api/_lib/rateLimit";
import { getPlatformPublicEnv, getPlatformServerEnv } from "@/lib/platform/env";
import { getSupabaseServerClient } from "@/lib/platform/supabase";
import { NextResponse } from "next/server";
import { z } from "zod";
import { contributionTypes } from "@/lib/platform/contributionTemplates";

const schoolLevels = ["Primary 1","Primary 2","Primary 3","Primary 4","Primary 5","Primary 6","JSS 1","JSS 2","JSS 3","SSS 1","SSS 2","SSS 3"] as const;
const submissionSchema = z.object({
  contributorName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  schoolName: z.string().trim().max(160).optional().default(""),
  schoolLevel: z.enum(schoolLevels),
  subject: z.string().trim().min(2).max(120),
  topic: z.string().trim().min(2).max(180),
  resourceType: z.enum(contributionTypes).default("lesson_note"),
  subtopic: z.string().trim().max(180).optional().default(""),
  learningObjectives: z.string().trim().min(10).max(4000),
  lessonNotes: z.string().trim().min(20).max(12000),
  classroomActivities: z.string().trim().max(6000).optional().default(""),
  assessmentQuestions: z.string().trim().max(6000).optional().default(""),
  answerKey: z.string().trim().max(6000).optional().default(""),
  sourceReferences: z.string().trim().max(3000).optional().default(""),
  creditName: z.string().trim().max(120).optional().default(""),
  creditPermission: z.boolean().default(false),
  rightsConfirmed: z.literal(true),
  website: z.string().max(200).optional().default(""),
});

function storageReady() {
  const publicEnv = getPlatformPublicEnv();
  const serverEnv = getPlatformServerEnv();
  return publicEnv.platformMode === "supabase" && publicEnv.supabaseConfigured && Boolean(serverEnv.supabase.serviceRoleKey);
}

export async function POST(req: Request) {
  if (!storageReady()) {
    return NextResponse.json({ error: "The contribution form is temporarily unavailable." }, { status: 503 });
  }
  if (!req.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return NextResponse.json({ error: "Invalid request." }, { status: 415 });
  }
  const ip = getClientIp(req);
  const rate = checkRateLimit(`learn-content-submission:${ip}`, 5, 60 * 60 * 1000);
  if (!rate.ok) {
    return NextResponse.json({ error: "Please wait before sending another submission." }, { status: 429, headers: { "Retry-After": String(Math.max(1, Math.ceil((rate.resetAt - Date.now()) / 1000))) } });
  }
  const bounded = await readBoundedJsonObject(req, 48 * 1024);
  if (!bounded.ok) return NextResponse.json({ error: "Submission is invalid or too large." }, { status: bounded.reason === "too_large" ? 413 : 400 });
  const parsed = submissionSchema.safeParse(bounded.value);
  if (!parsed.success) return NextResponse.json({ error: "Please check the required fields and try again." }, { status: 400 });

  // Quietly accept honeypot submissions without storing them.
  if (parsed.data.website) return NextResponse.json({ ok: true }, { status: 201 });

  const submission = parsed.data;
  const { error } = await getSupabaseServerClient().from("learn_content_submissions").insert({
    contributor_name: submission.contributorName,
    email: submission.email,
    school_name: submission.schoolName || null,
    school_level: submission.schoolLevel,
    subject: submission.subject,
    topic: submission.topic,
    resource_type: submission.resourceType,
    subtopic: submission.subtopic || null,
    learning_objectives: submission.learningObjectives,
    lesson_notes: submission.lessonNotes,
    classroom_activities: submission.classroomActivities || null,
    assessment_questions: submission.assessmentQuestions || null,
    answer_key: submission.answerKey || null,
    source_references: submission.sourceReferences || null,
    credit_name: submission.creditName || null,
    credit_permission: submission.creditPermission,
    rights_confirmed: true,
  });
  if (error) {
    console.error("[api] learn-content-submissions.create failed", { code: error.code ?? "unknown" });
    return NextResponse.json({ error: "We could not save your submission. Please try again later." }, { status: 503 });
  }
  return NextResponse.json({ ok: true }, { status: 201 });
}

const updateSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["pending", "reviewing", "accepted", "declined"]),
  reviewerNotes: z.string().trim().max(2000).optional().default(""),
});

export async function GET(req: Request) {
  const auth = await requireAdmin(req);
  if ("error" in auth) return auth.error;
  const url = new URL(req.url);
  const status = url.searchParams.get("status") ?? "pending";
  if (!(["pending", "reviewing", "accepted", "declined", "all"] as const).includes(status as "pending" | "reviewing" | "accepted" | "declined" | "all")) {
    return NextResponse.json({ error: "Invalid status." }, { status: 400 });
  }
  let query = auth.supabase.from("learn_content_submissions").select("*").order("created_at", { ascending: false }).limit(100);
  if (status !== "all") query = query.eq("status", status);
  const { data, error } = await query;
  if (error) return NextResponse.json({ error: publicServiceError(error, "learn-content-submissions.list") }, { status: 503 });
  return NextResponse.json({ submissions: data ?? [] });
}

export async function PATCH(req: Request) {
  const auth = await requireAdmin(req);
  if ("error" in auth) return auth.error;
  const bounded = await readBoundedJsonObject(req, 8 * 1024);
  if (!bounded.ok) return NextResponse.json({ error: "Invalid request." }, { status: bounded.reason === "too_large" ? 413 : 400 });
  const parsed = updateSchema.safeParse(bounded.value);
  if (!parsed.success) return NextResponse.json({ error: "Invalid submission update." }, { status: 400 });
  const { data, error } = await auth.supabase.from("learn_content_submissions").update({
    status: parsed.data.status,
    reviewer_notes: parsed.data.reviewerNotes || null,
    reviewed_by: auth.user.id,
    reviewed_at: new Date().toISOString(),
  }).eq("id", parsed.data.id).select("id").maybeSingle();
  if (error) return NextResponse.json({ error: publicServiceError(error, "learn-content-submissions.update") }, { status: 400 });
  if (!data) return NextResponse.json({ error: "Submission not found." }, { status: 404 });
  return NextResponse.json({ ok: true });
}

const deleteSchema = z.object({ id: z.string().uuid() });

export async function DELETE(req: Request) {
  const auth = await requireAdmin(req);
  if ("error" in auth) return auth.error;
  const bounded = await readBoundedJsonObject(req, 2 * 1024);
  if (!bounded.ok) return NextResponse.json({ error: "Invalid request." }, { status: bounded.reason === "too_large" ? 413 : 400 });
  const parsed = deleteSchema.safeParse(bounded.value);
  if (!parsed.success) return NextResponse.json({ error: "Invalid submission." }, { status: 400 });
  const { data, error } = await auth.supabase.from("learn_content_submissions").delete().eq("id", parsed.data.id).select("id").maybeSingle();
  if (error) return NextResponse.json({ error: publicServiceError(error, "learn-content-submissions.delete") }, { status: 400 });
  if (!data) return NextResponse.json({ error: "Submission not found." }, { status: 404 });
  return NextResponse.json({ ok: true });
}

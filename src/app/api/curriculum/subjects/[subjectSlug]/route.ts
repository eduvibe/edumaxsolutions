import { publicServiceError } from "@/app/api/_lib/publicError";
import { NextResponse } from "next/server";
import { readBoundedJsonObject } from "@/app/api/_lib/boundedRequestBody";
import { z } from "zod";
import { getPlatformPublicEnv } from "@/lib/platform/env";
import { requireEditorial } from "@/app/api/_lib/supabaseAuth";

const patchSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  keyStages: z.array(z.string().min(2).max(10)).optional(),
  isNew: z.boolean().nullable().optional(),
});

export async function PATCH(req: Request, ctx: { params: Promise<{ subjectSlug: string }> }) {
  const env = getPlatformPublicEnv();
  if (!(env.platformMode === "supabase" && env.supabaseConfigured)) {
    return NextResponse.json({ error: "Not supported in demo mode" }, { status: 501 });
  }

  const auth = await requireEditorial(req);
  if ("error" in auth) return auth.error;
  const { supabase } = auth;
  const { subjectSlug } = await ctx.params;

  const boundedBody = await readBoundedJsonObject(req, 16 * 1024);
  if (!boundedBody.ok) return NextResponse.json({ error: "Invalid request body" }, { status: boundedBody.reason === "too_large" ? 413 : 400 });
  const body = boundedBody.value;
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input", details: parsed.error.flatten() }, { status: 400 });

  const update: Record<string, unknown> = {};
  if (typeof parsed.data.name === "string") update.name = parsed.data.name.trim();
  if (Array.isArray(parsed.data.keyStages)) update.key_stages = parsed.data.keyStages;
  if ("isNew" in parsed.data) update.is_new = parsed.data.isNew ?? null;
  if (Object.keys(update).length === 0) return NextResponse.json({ ok: true }, { status: 200 });

  const { error } = await supabase.from("curriculum_subjects").update(update).eq("slug", subjectSlug);
  if (error) return NextResponse.json({ error: publicServiceError(error, "curriculum.subjects.[subjectSlug]") }, { status: 400 });
  return NextResponse.json({ ok: true }, { status: 200 });
}

export async function DELETE(req: Request, ctx: { params: Promise<{ subjectSlug: string }> }) {
  const env = getPlatformPublicEnv();
  if (!(env.platformMode === "supabase" && env.supabaseConfigured)) {
    return NextResponse.json({ error: "Not supported in demo mode" }, { status: 501 });
  }

  const auth = await requireEditorial(req);
  if ("error" in auth) return auth.error;
  const { supabase } = auth;
  const { subjectSlug } = await ctx.params;

  const { error } = await supabase.from("curriculum_subjects").delete().eq("slug", subjectSlug);
  if (error) return NextResponse.json({ error: publicServiceError(error, "curriculum.subjects.[subjectSlug]") }, { status: 400 });
  return NextResponse.json({ ok: true }, { status: 200 });
}

import { NextResponse } from "next/server";
import { getPlatformPublicEnv } from "@/lib/platform/env";
import { listSchemeOfWorkWeekPage } from "@/lib/platform/store";
import type { SchemeClassLevel, SchemeTerm } from "@/lib/platform/types";
import { publicServiceError } from "@/app/api/_lib/publicError";

const classes: SchemeClassLevel[] = ["JSS1", "JSS2", "JSS3", "SS1", "SS2", "SS3"];
const terms: SchemeTerm[] = ["First Term", "Second Term", "Third Term", "Term not specified"];

export async function GET(request: Request) {
  const env = getPlatformPublicEnv();
  if (!(env.platformMode === "supabase" && env.supabaseConfigured)) {
    return NextResponse.json({ weeks: [], total: 0 }, { status: 200 });
  }

  const params = new URL(request.url).searchParams;
  const classLevel = params.get("classLevel") ?? "";
  const term = params.get("term") ?? "";
  const subjectSlug = params.get("subjectSlug") ?? "";
  const page = Number.parseInt(params.get("page") ?? "0", 10);
  if (!classes.includes(classLevel as SchemeClassLevel) || !terms.includes(term as SchemeTerm) || !/^[a-z0-9-]{2,120}$/i.test(subjectSlug) || !Number.isSafeInteger(page) || page < 0) {
    return NextResponse.json({ error: "Invalid scheme query" }, { status: 400 });
  }

  try {
    const result = await listSchemeOfWorkWeekPage(classLevel as SchemeClassLevel, term as SchemeTerm, subjectSlug, page);
    return NextResponse.json(result, {
      status: 200,
      headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" },
    });
  } catch (error) {
    return NextResponse.json({ error: publicServiceError(error, "curriculum.scheme-weeks") }, { status: 400 });
  }
}

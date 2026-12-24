import { publicServiceError } from "@/app/api/_lib/publicError";
import { listSchemeSubjects } from "@/lib/platform/store";
import type { SchemeTerm } from "@/lib/platform/types";
import { NextResponse } from "next/server";

const terms: SchemeTerm[] = ["First Term", "Second Term", "Third Term", "Term not specified"];

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const section = params.get("section");
  const term = params.get("term");
  if ((section !== "jss" && section !== "sss") || !terms.includes(term as SchemeTerm)) {
    return NextResponse.json({ error: "Invalid scheme subject query" }, { status: 400 });
  }
  try {
    const subjects = await listSchemeSubjects(section, term as SchemeTerm);
    return NextResponse.json({ subjects }, {
      status: 200,
      headers: { "Cache-Control": "public, s-maxage=900, stale-while-revalidate=3600" },
    });
  } catch (error) {
    return NextResponse.json({ error: publicServiceError(error, "curriculum.scheme-subjects") }, { status: 400 });
  }
}

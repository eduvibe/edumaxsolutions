import { publicServiceError } from "@/app/api/_lib/publicError";
import { listSchemeSubjects } from "@/lib/platform/store";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const section = params.get("section");
  if (section !== "jss" && section !== "sss") {
    return NextResponse.json({ error: "Invalid scheme subject query" }, { status: 400 });
  }
  try {
    const subjects = await listSchemeSubjects(section);
    return NextResponse.json({ subjects }, {
      status: 200,
      headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" },
    });
  } catch (error) {
    return NextResponse.json({ error: publicServiceError(error, "curriculum.scheme-subjects") }, { status: 400 });
  }
}

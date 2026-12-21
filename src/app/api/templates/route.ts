import { listTemplates } from "@/lib/platform/store";
import { NextResponse } from "next/server";
import { getPlatformRoleFromRequest, hasTutorAccess } from "@/lib/platform/session";

export async function GET(request: Request) {
  if (!hasTutorAccess(getPlatformRoleFromRequest(request))) {
    return NextResponse.json({ error: "Teacher sign-in required to access teaching resources", signInUrl: "/learn/teacher/login" }, { status: 401 });
  }
  const templates = await listTemplates();
  return NextResponse.json({ templates });
}

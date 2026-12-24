import { getTemplateById, incrementTemplateDownloads } from "@/lib/platform/store";
import { NextRequest, NextResponse } from "next/server";
import { safeHttpsUrl } from "@/lib/platform/safeHttpsUrl";
import { checkRateLimit, getClientIp } from "@/app/api/_lib/rateLimit";

export async function GET(
  _req: NextRequest,
  ctx: { params: Promise<{ templateId: string }> }
) {
  const limit = checkRateLimit(`template-download:${getClientIp(_req)}`, 120, 60_000);
  if (!limit.ok) return NextResponse.json({ error: "Too many downloads" }, { status: 429 });

  const { templateId } = await ctx.params;
  const tpl = await getTemplateById(templateId);
  if (!tpl) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const destination = safeHttpsUrl(tpl.fileUrl);
  if (!destination) {
    return NextResponse.json({ error: "Template URL is invalid or uses an unsupported scheme" }, { status: 400 });
  }

  await incrementTemplateDownloads(tpl.id);
  const response = NextResponse.redirect(destination, 302);
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}

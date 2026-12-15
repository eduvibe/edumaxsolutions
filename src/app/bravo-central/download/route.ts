// Stable public download URL for the latest Bravo Central Windows installer.
// GitHub resolves /releases/latest/download to its newest published stable release.
import { NextResponse } from "next/server";
import { latestGithubDownloadUrl } from "@/lib/bravo/github-release";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const url = latestGithubDownloadUrl();
  if (!url) {
    return NextResponse.json(
      { error: "download_not_available", message: "The Bravo Central installer is not available yet." },
      { status: 503, headers: { "Cache-Control": "no-store, max-age=0" } },
    );
  }
  return NextResponse.redirect(url, { status: 302, headers: { "Cache-Control": "public, max-age=60" } });
}

// GET /bravo/android-download — stable public download entry point for the Bravo Android app (.apk).
// Redirects to BRAVO_ANDROID_DOWNLOAD_URL, independent of the Windows download destination.
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const url = process.env.BRAVO_ANDROID_DOWNLOAD_URL?.trim();
  if (!url || !/^https:\/\//.test(url)) {
    return NextResponse.json(
      { error: "download_not_available", message: "The Bravo Android app download is coming soon." },
      { status: 503, headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  }
  return NextResponse.redirect(url, { status: 302 });
}

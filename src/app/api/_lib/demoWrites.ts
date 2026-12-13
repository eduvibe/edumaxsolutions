import { NextResponse } from "next/server";

/**
 * The demo store is process-local and has no authenticated owner. It is useful for
 * local development, but must never accept public mutations in a production build.
 */
export function rejectProductionDemoWrite() {
  if (process.env.NODE_ENV !== "production") return null;
  return NextResponse.json(
    { error: "Demo mode is read-only in production" },
    { status: 503, headers: { "Cache-Control": "no-store" } }
  );
}

import { NextResponse } from "next/server";
import { BravoServiceError } from "./orders";
import { BravoConfigError } from "./config";

const NO_STORE = {
  "Cache-Control": "no-store, max-age=0",
  // Lets us verify which git commit a deployment is serving (Vercel injects this at build time).
  ...(process.env.VERCEL_GIT_COMMIT_SHA ? { "X-Deploy-Sha": process.env.VERCEL_GIT_COMMIT_SHA.slice(0, 7) } : {}),
};

export function jsonNoStore(body: unknown, status = 200, extraHeaders: Record<string, string> = {}) {
  return NextResponse.json(body, { status, headers: { ...NO_STORE, ...extraHeaders } });
}

/** Maps service errors to JSON responses. Internal details are logged, never returned. */
export function bravoErrorResponse(error: unknown) {
  if (error instanceof BravoServiceError) {
    return jsonNoStore({ error: error.code, message: error.message }, error.status);
  }
  if (error instanceof BravoConfigError) {
    console.error("[bravo] configuration error:", error.message);
    return jsonNoStore({ error: "not_configured", message: "Online payment is temporarily unavailable." }, 503);
  }
  console.error("[bravo] unexpected error:", error instanceof Error ? error.message : error);
  return jsonNoStore({ error: "internal_error", message: "Something went wrong. Please try again." }, 500);
}

// CORS for public student endpoints called from the browser (Bravo web build / local origins).
// The Electron main-process transport does not need CORS, but browser fetch does.
export const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "content-type, authorization",
};

export function corsPreflight() {
  return new NextResponse(null, { status: 204, headers: { ...CORS_HEADERS, "Access-Control-Max-Age": "86400" } });
}

const MAX_JSON_BODY_BYTES = 64 * 1024;

export async function readJsonObject(req: Request): Promise<Record<string, unknown> | null> {
  const declaredLength = Number(req.headers.get("content-length"));
  if (Number.isFinite(declaredLength) && declaredLength > MAX_JSON_BODY_BYTES) return null;
  if (!req.body) return null;

  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_JSON_BODY_BYTES) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
    const bytes = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    const body = JSON.parse(new TextDecoder().decode(bytes)) as unknown;
    return body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

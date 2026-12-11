import { NextResponse } from "next/server";
import { getBravoDb } from "@/lib/bravo/db";
import { requireBravoStaff } from "@/lib/bravo/staff";
import { forwardVendorRequest, vendorEdgeError } from "@/lib/bravo/vendor-edge";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "no-store, max-age=0", "X-Content-Type-Options": "nosniff" };

async function readLimitedObject(req: Request, limit: number): Promise<Record<string, unknown> | null> {
  if (req.headers.get("content-type")?.split(";")[0] !== "application/json") return null;
  const reader = req.body?.getReader();
  if (!reader) return null;
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > limit) {
        await reader.cancel();
        throw new Error("body_too_large");
      }
      chunks.push(value);
    }
    const bytes = new Uint8Array(length);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    const parsed: unknown = JSON.parse(new TextDecoder().decode(bytes));
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed as Record<string, unknown> : null;
  } catch (error) {
    if (error instanceof Error && error.message === "body_too_large") throw error;
    return null;
  } finally {
    reader.releaseLock();
  }
}

type Context = { params: Promise<{ operation: string }> };

export async function GET(_req: Request, context: Context) {
  try {
    const { operation } = await context.params;
    if (operation !== "app") return NextResponse.json({ error: "Not found." }, { status: 404, headers: noStore });
    return await forwardVendorRequest("app", null);
  } catch (error) {
    return vendorEdgeError(error);
  }
}

export async function POST(req: Request, context: Context) {
  try {
    const { operation } = await context.params;
    if (operation !== "state" && operation !== "action") {
      return NextResponse.json({ error: "Not found." }, { status: 404, headers: noStore });
    }
    const auth = await requireBravoStaff(req, getBravoDb(), "registry_manage");
    if ("error" in auth) {
      auth.error.headers.set("Cache-Control", "no-store, max-age=0");
      auth.error.headers.set("X-Content-Type-Options", "nosniff");
      return auth.error;
    }

    const length = Number(req.headers.get("content-length") || 0);
    if (length > 180_000) return NextResponse.json({ error: "Request is too large." }, { status: 413, headers: noStore });
    let body: Record<string, unknown> | null;
    try {
      body = await readLimitedObject(req, 180_000);
    } catch {
      return NextResponse.json({ error: "Request is too large." }, { status: 413, headers: noStore });
    }
    if (!body) return NextResponse.json({ error: "Send a JSON object." }, { status: 400, headers: noStore });
    return await forwardVendorRequest(operation, auth.ctx, body);
  } catch (error) {
    return vendorEdgeError(error);
  }
}

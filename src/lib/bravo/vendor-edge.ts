import { createHmac } from "node:crypto";
import type { StaffContext } from "@/lib/bravo/staff";

const ALLOWED = new Set(["app", "state", "action"]);

export class VendorEdgeError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function registryBaseUrl(): URL {
  const raw = process.env.BRAVO_REGISTRY_API_URL?.trim();
  if (!raw) throw new VendorEdgeError(503, "The vendor registry is not configured.");
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new VendorEdgeError(503, "The vendor registry is not configured.");
  }
  if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash || url.pathname !== "/") {
    throw new VendorEdgeError(503, "The vendor registry URL must be an HTTPS origin.");
  }
  return url;
}

function operatorAssertion(staff: StaffContext, now = Math.floor(Date.now() / 1000)): string {
  const secret = process.env.BRAVO_OPERATOR_SECRET || "";
  if (secret.length < 32) throw new VendorEdgeError(503, "The vendor registry is not configured.");
  const encoded = Buffer.from(staff.staffId, "utf8").toString("base64url");
  const at = String(now);
  const payload = `${encoded}.${at}`;
  const mac = createHmac("sha256", secret).update(payload).digest("hex");
  return `${payload}.${mac}`;
}

export async function forwardVendorRequest(
  operation: string,
  staff: StaffContext | null,
  body?: unknown,
): Promise<Response> {
  if (!ALLOWED.has(operation)) throw new VendorEdgeError(404, "Not found.");
  if (operation !== "app" && !staff) throw new VendorEdgeError(401, "Staff access is required.");

  const base = registryBaseUrl();
  const url = new URL(`/api/${operation}`, base);
  const headers = new Headers({ accept: "application/json" });
  const init: RequestInit = { method: operation === "app" ? "GET" : "POST", cache: "no-store", headers };
  if (staff) headers.set("x-bravo-operator", operatorAssertion(staff));
  if (operation !== "app") {
    headers.set("content-type", "application/json");
    init.body = JSON.stringify(body ?? {});
  }

  let upstream: Response;
  try {
    upstream = await fetch(url, { ...init, redirect: "error", signal: AbortSignal.timeout(12_000) });
  } catch {
    throw new VendorEdgeError(503, "The vendor registry could not be reached. Retry shortly.");
  }
  const text = await upstream.text();
  let payload: unknown;
  try {
    payload = JSON.parse(text);
  } catch {
    throw new VendorEdgeError(503, "The vendor registry returned an invalid response.");
  }
  // Never forward upstream headers, cookies, or arbitrary HTML through the auth edge.
  return Response.json(payload, {
    status: upstream.status,
    headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
  });
}

export function vendorEdgeError(error: unknown): Response {
  if (error instanceof VendorEdgeError) {
    return Response.json({ error: error.message }, { status: error.status, headers: { "Cache-Control": "no-store" } });
  }
  return Response.json({ error: "The vendor registry could not answer. Retry shortly." }, {
    status: 503,
    headers: { "Cache-Control": "no-store" },
  });
}

import { withRegistry } from "@/lib/bravo/registry-runtime";

export type RawBodyResult =
  | { ok: true; raw: Buffer }
  | { ok: false; reason: "too_large" | "invalid" };

export async function readBoundedRawBody(req: Request, maxBytes: number): Promise<RawBodyResult> {
  const declaredLength = Number(req.headers.get("content-length"));
  if (Number.isFinite(declaredLength) && declaredLength > maxBytes) return { ok: false, reason: "too_large" };
  if (!req.body) return { ok: false, reason: "invalid" };
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        return { ok: false, reason: "too_large" };
      }
      chunks.push(value);
    }
    return { ok: true, raw: Buffer.concat(chunks.map((chunk) => Buffer.from(chunk)), size) };
  } catch {
    return { ok: false, reason: "invalid" };
  } finally {
    reader.releaseLock();
  }
}

/** Verify Paystack's exact-body HMAC, then verify the charge with Paystack before granting a term. */
export async function handleRegistryPaystackWebhook(raw: Buffer, signature: string | null) {
  try {
    await withRegistry(async ({ reg }) => {
      if (!reg.billing.signature(raw, signature || "")) {
        throw Object.assign(Error("Unverified notification."), { status: 403 });
      }
      let event: { event?: unknown; data?: { reference?: unknown } };
      try {
        event = JSON.parse(raw.toString("utf8"));
      } catch {
        throw Object.assign(Error("Malformed notification."), { status: 400 });
      }
      const reference = event?.data?.reference;
      if (event?.event === "charge.success" && typeof reference === "string" && /^REN-[0-9A-F]{16}$/.test(reference)) {
        await reg.billing.verifyPayment(reference);
        await reg.settled();
        if (!reg.health().ok) throw Object.assign(Error("Registry persistence unavailable."), { status: 503 });
      }
    });
    return { status: 200, body: { received: true } };
  } catch (error) {
    const status = Number((error as { status?: number } | null)?.status);
    if ([400, 403].includes(status)) return { status, body: { received: false } };
    // Keep persistence/provider errors retryable; do not expose registry or provider details.
    return { status: 503, body: { received: false } };
  }
}

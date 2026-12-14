// Paystack posts both public activation orders and Bravo Central school renewals here.
// Route by the untrusted reference prefix only; each fulfillment path verifies the same raw
// webhook signature and independently confirms the transaction with Paystack.
import { handlePaystackWebhook } from "@/lib/bravo/orders";
import { getBravoDeps } from "@/lib/bravo/service";
import { bravoErrorResponse, jsonNoStore } from "@/lib/bravo/http";
import { readBoundedRawBody, handleRegistryPaystackWebhook } from "@/lib/bravo/registry-paystack-webhook";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const bounded = await readBoundedRawBody(req, 256 * 1024);
  if (!bounded.ok) {
    return jsonNoStore(
      { error: bounded.reason === "too_large" ? "payload_too_large" : "invalid_body", message: "Invalid webhook payload" },
      bounded.reason === "too_large" ? 413 : 400,
    );
  }
  const raw = bounded.raw;
  const signature = req.headers.get("x-paystack-signature");
  let reference: unknown;
  try {
    reference = (JSON.parse(raw.toString("utf8")) as { data?: { reference?: unknown } })?.data?.reference;
  } catch {
    // Let the selected validator return its normal malformed/invalid-signature response.
  }

  if (typeof reference === "string" && /^REN-[0-9A-F]{16}$/.test(reference)) {
    const result = await handleRegistryPaystackWebhook(raw, signature);
    return jsonNoStore(result.body, result.status);
  }

  try {
    const result = await handlePaystackWebhook(getBravoDeps(), raw.toString("utf8"), signature);
    return jsonNoStore(result.body, result.status);
  } catch (error) {
    return bravoErrorResponse(error);
  }
}

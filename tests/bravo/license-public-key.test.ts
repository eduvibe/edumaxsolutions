import { afterEach, describe, expect, it, vi } from "vitest";
import { createPublicKey } from "node:crypto";
import { GET, HEAD, POST } from "@/app/license/public-key/route";

afterEach(() => vi.unstubAllEnvs());

describe("public issuer key route", () => {
  it("publishes only the stable public Ed25519 key with no-store headers", async () => {
    vi.stubEnv("BRAVO_OPERATOR_SECRET", "public-key-test-secret-with-more-than-32-characters");
    vi.stubEnv("VERCEL_ENV", "preview");
    vi.stubEnv("BRAVO_REGISTRY_SIGNING_KEY", "");

    const response = await GET();
    const pem = await response.text();
    expect(response.status).toBe(200);
    expect(pem).toContain("BEGIN PUBLIC KEY");
    expect(pem).not.toContain("PRIVATE KEY");
    expect(createPublicKey(pem).asymmetricKeyType).toBe("ed25519");
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");

    const head = await HEAD();
    expect(head.status).toBe(200);
    expect(await head.text()).toBe("");
    expect(head.headers.get("content-type")).toBe("application/x-pem-file; charset=utf-8");
  });

  it("does not turn POST on the key path into a public-key response", async () => {
    const response = await POST();
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: "Not a licensing operation." });
  });
});

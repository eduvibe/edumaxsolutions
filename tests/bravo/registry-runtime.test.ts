import { afterEach, describe, expect, it } from "vitest";
import { createPrivateKey, createPublicKey, generateKeyPairSync } from "node:crypto";
import { registryBillingEncryptionKey, registrySigningPair } from "@/lib/bravo/registry-runtime";

const secretEnv = process.env.BRAVO_OPERATOR_SECRET;
const signingEnv = process.env.BRAVO_REGISTRY_SIGNING_KEY;
const billingEnv = process.env.BRAVO_REGISTRY_BILLING_KEY;
const vercelEnv = process.env.VERCEL_ENV;

afterEach(() => {
  if (secretEnv === undefined) delete process.env.BRAVO_OPERATOR_SECRET;
  else process.env.BRAVO_OPERATOR_SECRET = secretEnv;
  if (signingEnv === undefined) delete process.env.BRAVO_REGISTRY_SIGNING_KEY;
  else process.env.BRAVO_REGISTRY_SIGNING_KEY = signingEnv;
  if (billingEnv === undefined) delete process.env.BRAVO_REGISTRY_BILLING_KEY;
  else process.env.BRAVO_REGISTRY_BILLING_KEY = billingEnv;
  if (vercelEnv === undefined) delete process.env.VERCEL_ENV;
  else process.env.VERCEL_ENV = vercelEnv;
});

describe("Vercel registry key bootstrap", () => {
  it("derives stable, domain-separated Ed25519 and billing keys from the operator secret", () => {
    process.env.BRAVO_OPERATOR_SECRET = "test-only-operator-secret-with-strong-entropy-123456";
    process.env.VERCEL_ENV = "preview";
    delete process.env.BRAVO_REGISTRY_SIGNING_KEY;
    delete process.env.BRAVO_REGISTRY_BILLING_KEY;

    const firstPair = registrySigningPair();
    const firstBillingKey = registryBillingEncryptionKey();
    const secondPair = registrySigningPair();
    const secondBillingKey = registryBillingEncryptionKey();

    expect(firstPair).toEqual(secondPair);
    expect(firstBillingKey).toBe(secondBillingKey);
    expect(firstBillingKey).toMatch(/^[a-f0-9]{64}$/);
    expect(createPrivateKey(firstPair.privatePem).asymmetricKeyType).toBe("ed25519");
    expect(createPublicKey(firstPair.privatePem).export({ format: "pem", type: "spki" }).toString()).toBe(firstPair.publicPem);
    expect(firstBillingKey).not.toBe(Buffer.from(firstPair.privatePem).toString("hex").slice(0, 64));
  });

  it("prefers explicitly configured persistent key overrides", () => {
    process.env.BRAVO_OPERATOR_SECRET = "test-only-operator-secret-with-strong-entropy-123456";
    process.env.VERCEL_ENV = "production";
    const generated = generateKeyPairSync("ed25519");
    const privatePem = generated.privateKey.export({ format: "pem", type: "pkcs8" }).toString();
    const billingKey = "a".repeat(64);
    process.env.BRAVO_REGISTRY_SIGNING_KEY = privatePem;
    process.env.BRAVO_REGISTRY_BILLING_KEY = billingKey;

    expect(registrySigningPair().publicPem).toBe(generated.publicKey.export({ format: "pem", type: "spki" }).toString());
    expect(registryBillingEncryptionKey()).toBe(billingKey);
  });

  it("accepts PEM variants and base64-encoded PKCS#8 DER values", () => {
    process.env.BRAVO_OPERATOR_SECRET = "test-only-operator-secret-with-strong-entropy-123456";
    process.env.VERCEL_ENV = "production";
    const generated = generateKeyPairSync("ed25519");
    const privatePem = generated.privateKey.export({ format: "pem", type: "pkcs8" }).toString();
    const expectedPublicPem = generated.publicKey.export({ format: "pem", type: "spki" }).toString();
    const variants = [
      privatePem.replace(/\n/g, "\\n"),
      privatePem.replace(/\n/g, "\\r\\n"),
      JSON.stringify(privatePem),
      generated.privateKey.export({ format: "der", type: "pkcs8" }).toString("base64"),
    ];

    for (const value of variants) {
      process.env.BRAVO_REGISTRY_SIGNING_KEY = value;
      expect(registrySigningPair().publicPem).toBe(expectedPublicPem);
    }
  });

  it("fails closed when operator secret is absent or too short", () => {
    process.env.VERCEL_ENV = "preview";
    delete process.env.BRAVO_OPERATOR_SECRET;
    expect(() => registrySigningPair()).toThrow(/authentication is not configured/i);
    process.env.BRAVO_OPERATOR_SECRET = "short";
    expect(() => registryBillingEncryptionKey()).toThrow(/authentication is not configured/i);
  });

  it("never falls back to a derived identity in Vercel Production", () => {
    process.env.VERCEL_ENV = "production";
    process.env.BRAVO_OPERATOR_SECRET = "test-only-operator-secret-with-strong-entropy-123456";
    delete process.env.BRAVO_REGISTRY_SIGNING_KEY;
    expect(() => registrySigningPair()).toThrow(/production registry signing key is not configured/i);
  });
});

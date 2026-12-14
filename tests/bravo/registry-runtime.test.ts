import { afterEach, describe, expect, it } from "vitest";
import { createPrivateKey, createPublicKey, generateKeyPairSync, hkdfSync } from "node:crypto";
import { registryBillingEncryptionKey, registrySigningPair } from "@/lib/bravo/registry-runtime";

const secretEnv = process.env.BRAVO_OPERATOR_SECRET;
const signingEnv = process.env.BRAVO_REGISTRY_SIGNING_KEY;
const vercelEnv = process.env.VERCEL_ENV;

afterEach(() => {
  if (secretEnv === undefined) delete process.env.BRAVO_OPERATOR_SECRET;
  else process.env.BRAVO_OPERATOR_SECRET = secretEnv;
  if (signingEnv === undefined) delete process.env.BRAVO_REGISTRY_SIGNING_KEY;
  else process.env.BRAVO_REGISTRY_SIGNING_KEY = signingEnv;
  if (vercelEnv === undefined) delete process.env.VERCEL_ENV;
  else process.env.VERCEL_ENV = vercelEnv;
});

describe("Vercel registry key bootstrap", () => {
  it("derives stable Ed25519 and outbox keys from the development operator secret via separate domains", () => {
    process.env.BRAVO_OPERATOR_SECRET = "test-only-operator-secret-with-strong-entropy-123456";
    process.env.VERCEL_ENV = "preview";
    delete process.env.BRAVO_REGISTRY_SIGNING_KEY;

    const firstPair = registrySigningPair();
    const firstBillingKey = registryBillingEncryptionKey(firstPair.privatePem);
    const secondPair = registrySigningPair();
    const secondBillingKey = registryBillingEncryptionKey(secondPair.privatePem);

    expect(firstPair).toEqual(secondPair);
    expect(firstBillingKey).toBe(secondBillingKey);
    const seed = Buffer.from(createPrivateKey(firstPair.privatePem).export({ format: "jwk" }).d!, "base64url");
    // Node's hkdfSync argument order: salt=bravo-billing-outbox, info=v1.
    const archiveCompatibleKey = Buffer.from(hkdfSync("sha256", seed, "bravo-billing-outbox", "v1", 32)).toString("hex");
    expect(firstBillingKey).toBe(archiveCompatibleKey);
    expect(firstBillingKey).toMatch(/^[a-f0-9]{64}$/);
    expect(createPrivateKey(firstPair.privatePem).asymmetricKeyType).toBe("ed25519");
    expect(createPublicKey(firstPair.privatePem).export({ format: "pem", type: "spki" }).toString()).toBe(firstPair.publicPem);
    expect(firstBillingKey).not.toBe(Buffer.from(firstPair.privatePem).toString("hex").slice(0, 64));
  });

  it("derives the outbox key from the signing seed, unaffected by operator-secret rotation", () => {
    process.env.VERCEL_ENV = "production";
    const generated = generateKeyPairSync("ed25519");
    const privatePem = generated.privateKey.export({ format: "pem", type: "pkcs8" }).toString();
    process.env.BRAVO_REGISTRY_SIGNING_KEY = privatePem;
    process.env.BRAVO_OPERATOR_SECRET = "operator-secret-before-rotation-0123456789abcdef";
    const before = registryBillingEncryptionKey(privatePem);

    process.env.BRAVO_OPERATOR_SECRET = "operator-secret-after-rotation-0123456789abcdef";
    expect(registryBillingEncryptionKey(privatePem)).toBe(before);

    const replacement = generateKeyPairSync("ed25519").privateKey.export({ format: "pem", type: "pkcs8" }).toString();
    expect(registryBillingEncryptionKey(replacement)).not.toBe(before);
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
      const pair = registrySigningPair();
      expect(pair.publicPem).toBe(expectedPublicPem);
      expect(registryBillingEncryptionKey(pair.privatePem)).toMatch(/^[a-f0-9]{64}$/);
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

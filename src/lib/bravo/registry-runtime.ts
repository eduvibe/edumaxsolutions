import { createClient } from "@libsql/client";
import { createHash, createHmac, createPrivateKey, createPublicKey, hkdfSync, randomUUID } from "node:crypto";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { openStore } from "../../../services/bravo-central/licensing/src/store-libsql.mjs";
import { registry } from "../../../services/bravo-central/licensing/src/registry.mjs";
import { vendorPayments } from "../../../services/bravo-central/licensing/src/billing-provider.mjs";
import { operatorIdentity } from "../../../services/bravo-central/licensing/src/store-libsql.mjs";

const UPSERT_LOCK = `CREATE TABLE IF NOT EXISTS bravo_registry_mutex (
  id INTEGER PRIMARY KEY CHECK (id = 1), owner TEXT, expires_at INTEGER NOT NULL DEFAULT 0
)`;
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function databaseConfig() {
  const url = process.env.BRAVO_TURSO_URL?.trim() || "";
  const authToken = process.env.BRAVO_TURSO_TOKEN?.trim() || "";
  if (!/^libsql:|^https:|^wss:/.test(url) || authToken.length < 20) {
    throw Object.assign(Error("Registry Turso settings are missing or invalid."), { status: 503 });
  }
  return { url, authToken };
}

const ED25519_PKCS8_PREFIX = Buffer.from("302e020100300506032b657004220420", "hex");

function operatorSecret() {
  const secret = process.env.BRAVO_OPERATOR_SECRET || "";
  if (secret.length < 32) throw Object.assign(Error("Registry authentication is not configured."), { status: 503 });
  return secret;
}

function deriveRegistryKey(info: string) {
  return Buffer.from(hkdfSync(
    "sha256",
    Buffer.from(operatorSecret(), "utf8"),
    "edumax-bravo-central-registry-v1",
    info,
    32,
  ));
}

export function registryBillingEncryptionKey(signingPrivatePem = registrySigningPair().privatePem) {
  // The sealed renewal-key copy must be readable across fresh serverless invocations. Derive
  // it from the permanent Ed25519 signing seed, using its own HKDF domain; do not add a second
  // deployment secret that can drift from the signing identity.
  const privateKey = createPrivateKey(signingPrivatePem);
  const seed = privateKey.export({ format: "jwk" }).d;
  if (!seed || privateKey.asymmetricKeyType !== "ed25519") {
    throw Object.assign(Error("Registry signing key cannot derive the billing outbox key."), { status: 503 });
  }
  return Buffer.from(
    hkdfSync("sha256", Buffer.from(seed, "base64url"), "bravo-billing-outbox", "v1", 32),
  ).toString("hex");
}

function normalizePrivatePem(input: string) {
  let pem = input.trim();
  if ((pem.startsWith('"') && pem.endsWith('"')) || (pem.startsWith("'") && pem.endsWith("'"))) {
    pem = pem.slice(1, -1).trim();
  }
  // Support PEM pasted as real newlines, Windows CRLF, or dotenv-style escaped newlines.
  return pem.replace(/(?:\\r)?\\n/g, "\n").replace(/\r\n?/g, "\n").trim();
}

function parseConfiguredPrivateKey(configured: string) {
  if (configured.startsWith("-----BEGIN ")) return createPrivateKey(configured);

  // Base64 DER is a reliable single-line Vercel secret representation. It contains the same
  // PKCS#8 bytes as the PEM file, just without the armor and line-wrapping.
  const compact = configured.replace(/\s+/g, "");
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(compact) || compact.length > 16_384) {
    throw Error("Unsupported key encoding.");
  }
  const der = Buffer.from(compact, "base64");
  if (!der.length || der.toString("base64").replace(/=+$/, "") !== compact.replace(/=+$/, "")) {
    throw Error("Invalid base64 key encoding.");
  }
  if (der.subarray(0, 10).toString("ascii").startsWith("-----BEGIN")) {
    return createPrivateKey(der.toString("utf8"));
  }
  return createPrivateKey({ key: der, format: "der", type: "pkcs8" });
}

export function registrySigningPair() {
  const configured = normalizePrivatePem(process.env.BRAVO_REGISTRY_SIGNING_KEY || "");
  let privateKey;
  if (!configured) {
    if (process.env.VERCEL_ENV === "production") {
      throw Object.assign(Error("Production registry signing key is not configured."), { status: 503 });
    }
    const seed = deriveRegistryKey("registry-signing-ed25519");
    privateKey = createPrivateKey({ key: Buffer.concat([ED25519_PKCS8_PREFIX, seed]), format: "der", type: "pkcs8" });
  } else {
    try { privateKey = parseConfiguredPrivateKey(configured); } catch {
      throw Object.assign(Error("Registry signing key is invalid."), { status: 503 });
    }
  }
  if (privateKey.asymmetricKeyType !== "ed25519") {
    throw Object.assign(Error("Registry signing key must be Ed25519."), { status: 503 });
  }
  // In local development/Preview, this identity is deterministic from the high-entropy operator
  // secret, keeping it stable across instances without putting private material in Turso.
  // Vercel Production fails closed unless the explicit permanent Ed25519 key is present.
  const privatePem = privateKey.export({ format: "pem", type: "pkcs8" }).toString();
  const publicPem = createPublicKey(privateKey).export({ format: "pem", type: "spki" }).toString();
  return { privatePem, publicPem };
}

async function acquire(client: ReturnType<typeof createClient>, owner: string) {
  await client.execute(UPSERT_LOCK);
  await client.execute("INSERT OR IGNORE INTO bravo_registry_mutex (id, owner, expires_at) VALUES (1, NULL, 0)");
  const deadline = Date.now() + 12_000;
  while (Date.now() < deadline) {
    const now = Date.now();
    const result = await client.execute({
      sql: "UPDATE bravo_registry_mutex SET owner=?, expires_at=? WHERE id=1 AND (owner IS NULL OR expires_at < ?)",
      args: [owner, now + 30_000, now],
    });
    if (Number(result.rowsAffected) === 1) return;
    await delay(80);
  }
  throw Object.assign(Error("Registry is busy; retry shortly."), { status: 503 });
}

/** Run one registry operation against a fresh Turso snapshot under a cross-instance write lock. */
export async function withRegistry<T>(work: (context: { reg: ReturnType<typeof registry> }) => Promise<T> | T): Promise<T> {
  const { url, authToken } = databaseConfig();
  const keys = registrySigningPair();
  const billingKey = registryBillingEncryptionKey(keys.privatePem);
  const lockClient = createClient({ url, authToken });
  const owner = randomUUID();
  let heartbeat: ReturnType<typeof setInterval> | undefined;
  let dataDir: string | undefined;
  let opened: { store: unknown } | undefined;
  let reg: ReturnType<typeof registry> | undefined;
  let acquired = false;
  try {
    await acquire(lockClient, owner);
    acquired = true;
    heartbeat = setInterval(() => {
      const now = Date.now();
      void lockClient.execute({
        sql: "UPDATE bravo_registry_mutex SET expires_at=? WHERE id=1 AND owner=?",
        args: [now + 30_000, owner],
      }).catch(() => {});
    }, 8_000);
    heartbeat.unref?.();

    dataDir = mkdtempSync(path.join(tmpdir(), "bravo-central-registry-"));
    writeFileSync(path.join(dataDir, "registry.signing.key"), keys.privatePem, { mode: 0o600, flag: "wx" });
    writeFileSync(path.join(dataDir, "registry.public.pem"), keys.publicPem, { mode: 0o600, flag: "wx" });
    writeFileSync(path.join(dataDir, "billing-outbox.key"), billingKey, { mode: 0o600, flag: "wx" });
    opened = await (openStore as unknown as (
      dir: string,
      env: Record<string, string>,
      options: { loadClient: () => Promise<{ createClient: typeof createClient }> },
    ) => Promise<{ store: unknown }>)(dataDir, {
      ...process.env as Record<string, string>,
      BRAVO_STORE: "libsql",
      BRAVO_TURSO_URL: url,
      BRAVO_TURSO_TOKEN: authToken,
    }, { loadClient: async () => ({ createClient }) });
    // The same registry core serves both the staff dashboard and school-side licensing routes.
    // Vercel has no listener bind address, so explicitly enable the registry billing provider
    // for this hosted runtime instead of depending on BRAVO_ISSUER_BIND from the standalone host.
    const payments = vendorPayments({
      ...process.env,
      BRAVO_INSTALL_MODE: "registry",
      BRAVO_HOSTED_ISSUER: "true",
    });
    reg = registry(dataDir, { store: opened.store as null, payments });
    const result = await work({ reg });
    await reg.settled();
    if (!reg.health().ok) throw Object.assign(Error("Registry write was not durable."), { status: 503 });
    return result;
  } finally {
    clearInterval(heartbeat);
    try { await reg?.settled(); } catch {}
    try { reg?.close(); } catch {}
    if (dataDir) rmSync(dataDir, { recursive: true, force: true });
    if (acquired) {
      try {
        await lockClient.execute({ sql: "UPDATE bravo_registry_mutex SET owner=NULL, expires_at=0 WHERE id=1 AND owner=?", args: [owner] });
      } catch {}
    }
    lockClient.close();
  }
}

export function registryOperator(assertion: string) {
  const identity = operatorIdentity as unknown as (options: { secret: string }) => { verify: (value: string) => string };
  return identity({ secret: process.env.BRAVO_OPERATOR_SECRET || "" }).verify(assertion);
}
export function makeRegistryAssertion(staffId: string) {
  const secret = process.env.BRAVO_OPERATOR_SECRET || "";
  if (secret.length < 32) throw Object.assign(Error("Registry authentication is not configured."), { status: 503 });
  const encoded = Buffer.from(staffId, "utf8").toString("base64url");
  const payload = `${encoded}.${Math.floor(Date.now() / 1000)}`;
  return `${payload}.${createHmac("sha256", secret).update(payload).digest("hex")}`;
}
export const registryWorkspace = (operator: string) => createHash("sha256").update(`vendor:${operator}`).digest("hex");

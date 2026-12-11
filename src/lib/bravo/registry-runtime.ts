import { createClient } from "@libsql/client";
import { createHash, createHmac, createPrivateKey, createPublicKey, randomUUID } from "node:crypto";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { openStore } from "../../../services/bravo-central/licensing/src/store-libsql.mjs";
import { registry } from "../../../services/bravo-central/licensing/src/registry.mjs";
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

function billingEncryptionKey() {
  const key = process.env.BRAVO_REGISTRY_BILLING_KEY?.trim() || "";
  if (!/^[a-fA-F0-9]{64}$/.test(key)) {
    throw Object.assign(Error("Registry billing encryption key is missing or invalid."), { status: 503 });
  }
  return key.toLowerCase();
}

function signingPair() {
  const secret = process.env.BRAVO_OPERATOR_SECRET || "";
  if (secret.length < 32) throw Object.assign(Error("Registry signing is not configured."), { status: 503 });
  // A private key must remain a server secret; do not put it in Turso or depend on Vercel's
  // ephemeral filesystem. Deploy the existing registry private key as this encrypted env secret.
  const privatePem = (process.env.BRAVO_REGISTRY_SIGNING_KEY || "").replace(/\\n/g, "\n");
  if (!privatePem) throw Object.assign(Error("Registry signing key is not configured."), { status: 503 });
  let privateKey;
  try { privateKey = createPrivateKey(privatePem); } catch {
    throw Object.assign(Error("Registry signing key is invalid."), { status: 503 });
  }
  if (privateKey.asymmetricKeyType !== "ed25519") {
    throw Object.assign(Error("Registry signing key must be Ed25519."), { status: 503 });
  }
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
  const keys = signingPair();
  const billingKey = billingEncryptionKey();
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
    opened = await (openStore as unknown as (dir: string, env: Record<string, string>) => Promise<{ store: unknown }>)(dataDir, {
      ...process.env as Record<string, string>,
      BRAVO_STORE: "libsql",
      BRAVO_TURSO_URL: url,
      BRAVO_TURSO_TOKEN: authToken,
    });
    reg = registry(dataDir, { store: opened.store as null });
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

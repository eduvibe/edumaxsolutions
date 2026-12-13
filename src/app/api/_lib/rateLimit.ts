import { isIP } from "node:net";

export function getClientIp(req: Request) {
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp && isIP(realIp)) return realIp;
  const forwarded = req.headers.get("x-forwarded-for") ?? "";
  const first = forwarded.split(",")[0]?.trim();
  if (first && isIP(first)) return first;
  return "unknown";
}

type Bucket = {
  count: number;
  resetAt: number;
};

const MAX_BUCKETS = 10_000;

function getBuckets() {
  const g = globalThis as unknown as { __edumax_rate_limit_buckets?: Map<string, Bucket> };
  if (!g.__edumax_rate_limit_buckets) g.__edumax_rate_limit_buckets = new Map();
  return g.__edumax_rate_limit_buckets;
}

export function checkRateLimit(key: string, limit: number, windowMs: number) {
  const buckets = getBuckets();
  const now = Date.now();
  const b = buckets.get(key);
  // Bound process memory when callers can choose many distinct keys (e.g. emails).
  // At capacity, expire stale entries; if still full, fail closed for new keys.
  if (!b && buckets.size >= MAX_BUCKETS) {
    for (const [bucketKey, bucket] of buckets) {
      if (now >= bucket.resetAt) buckets.delete(bucketKey);
    }
    if (buckets.size >= MAX_BUCKETS) {
      let resetAt = now + windowMs;
      for (const bucket of buckets.values()) resetAt = Math.min(resetAt, bucket.resetAt);
      return { ok: false, remaining: 0, resetAt };
    }
  }
  if (!b || now >= b.resetAt) {
    const next: Bucket = { count: 1, resetAt: now + windowMs };
    buckets.set(key, next);
    return { ok: true, remaining: Math.max(0, limit - next.count), resetAt: next.resetAt };
  }
  b.count += 1;
  buckets.set(key, b);
  if (b.count > limit) {
    return { ok: false, remaining: 0, resetAt: b.resetAt };
  }
  return { ok: true, remaining: Math.max(0, limit - b.count), resetAt: b.resetAt };
}


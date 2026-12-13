export const MAX_CLOUDINARY_ASSET_BYTES = 8 * 1024 * 1024;
const CLOUDINARY_HOST = "res.cloudinary.com";

export function isCloudinaryAssetUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname.toLowerCase() === CLOUDINARY_HOST && !url.port && !url.username && !url.password;
  } catch {
    return false;
  }
}

/** Fetches only canonical Cloudinary HTTPS asset URLs, without following redirects. */
export async function fetchCloudinaryAsset(value: string, maxBytes = MAX_CLOUDINARY_ASSET_BYTES) {
  if (!isCloudinaryAssetUrl(value)) throw new Error("Unsupported asset URL");
  const url = new URL(value);
  const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(10_000) });
  if (!response.ok) throw new Error(`Cloudinary returned ${response.status}`);

  const declaredSize = Number(response.headers.get("content-length"));
  if (Number.isFinite(declaredSize) && declaredSize > maxBytes) {
    await response.body?.cancel();
    throw new Error("Cloudinary asset exceeds the size limit");
  }

  const chunks: Uint8Array[] = [];
  let total = 0;
  const reader = response.body?.getReader();
  if (!reader) return { bytes: new Uint8Array(), filename: safeAssetFilename(url.pathname) };

  try {
    while (true) {
      const { done, value: chunk } = await reader.read();
      if (done) break;
      total += chunk.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        throw new Error("Cloudinary asset exceeds the size limit");
      }
      chunks.push(chunk);
    }
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { bytes, filename: safeAssetFilename(url.pathname) };
}

function safeAssetFilename(pathname: string) {
  let base = pathname.split("/").pop() || "file";
  try {
    base = decodeURIComponent(base);
  } catch {
    base = "file";
  }
  return base.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 160) || "file";
}

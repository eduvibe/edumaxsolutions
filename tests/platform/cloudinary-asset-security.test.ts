import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchCloudinaryAsset, isCloudinaryAssetUrl } from "@/lib/platform/cloudinaryAsset";

afterEach(() => vi.unstubAllGlobals());

describe("Cloudinary asset fetching", () => {
  it("accepts only HTTPS URLs on the exact Cloudinary asset host", () => {
    expect(isCloudinaryAssetUrl("https://res.cloudinary.com/demo/image/upload/a.png")).toBe(true);
    expect(isCloudinaryAssetUrl("http://res.cloudinary.com/demo/a.png")).toBe(false);
    expect(isCloudinaryAssetUrl("https://evilres.cloudinary.com/demo/a.png")).toBe(false);
    expect(isCloudinaryAssetUrl("https://res.cloudinary.com.attacker.test/demo/a.png")).toBe(false);
    expect(isCloudinaryAssetUrl("https://res.cloudinary.com:8443/demo/a.png")).toBe(false);
    expect(isCloudinaryAssetUrl("https://user:pass@res.cloudinary.com/demo/a.png")).toBe(false);
  });

  it("disables redirects and returns bounded, safely named bytes", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(new Uint8Array([1, 2, 3]), {
      headers: { "content-length": "3" },
    }));
    vi.stubGlobal("fetch", fetchMock);

    const asset = await fetchCloudinaryAsset("https://res.cloudinary.com/demo/image/upload/<unsafe>.png");

    expect(fetchMock).toHaveBeenCalledWith(
      new URL("https://res.cloudinary.com/demo/image/upload/<unsafe>.png"),
      expect.objectContaining({ redirect: "error" })
    );
    expect([...asset.bytes]).toEqual([1, 2, 3]);
    expect(asset.filename).toBe("_unsafe_.png");
  });

  it("rejects content larger than the caller's cap even without a content-length header", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(new Uint8Array([1, 2, 3, 4]))));

    await expect(fetchCloudinaryAsset("https://res.cloudinary.com/demo/a.bin", 3)).rejects.toThrow(/size limit/i);
  });

  it("rejects redirects without following them", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed")));

    await expect(fetchCloudinaryAsset("https://res.cloudinary.com/demo/a.bin")).rejects.toThrow("fetch failed");
  });
});

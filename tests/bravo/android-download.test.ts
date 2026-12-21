import { afterEach, describe, expect, it } from "vitest";

const ORIGINAL = process.env.BRAVO_ANDROID_DOWNLOAD_URL;
afterEach(() => {
  if (ORIGINAL === undefined) delete process.env.BRAVO_ANDROID_DOWNLOAD_URL;
  else process.env.BRAVO_ANDROID_DOWNLOAD_URL = ORIGINAL;
});

describe("GET /bravo/android-download", () => {
  it("returns 503 coming soon when BRAVO_ANDROID_DOWNLOAD_URL is not set", async () => {
    delete process.env.BRAVO_ANDROID_DOWNLOAD_URL;
    const { GET } = await import("@/app/bravo/android-download/route");
    const res = await GET();
    expect(res.status).toBe(503);
    expect((await res.json()).error).toBe("download_not_available");
  });

  it("302-redirects to the configured Android download URL", async () => {
    process.env.BRAVO_ANDROID_DOWNLOAD_URL = "https://downloads.example.com/bravo-cbt.apk";
    const { GET } = await import("@/app/bravo/android-download/route");
    const res = await GET();
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("https://downloads.example.com/bravo-cbt.apk");
  });

  it("rejects non-https values", async () => {
    process.env.BRAVO_ANDROID_DOWNLOAD_URL = "http://evil.example/bravo.apk";
    const { GET } = await import("@/app/bravo/android-download/route");
    expect((await GET()).status).toBe(503);
  });
});

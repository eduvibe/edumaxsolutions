import { describe, expect, it } from "vitest";
import { validateImageUpload } from "@/lib/platform/imageUpload";

describe("image upload limits", () => {
  it("accepts a non-empty PNG whose signature matches its declared type", async () => {
    const pngSignature = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    expect(await validateImageUpload(new Blob([pngSignature], { type: "image/png" }))).toBeNull();
  });

  it("rejects empty, oversized, active, unsupported, and MIME-spoofed files", async () => {
    expect(await validateImageUpload(new Blob([], { type: "image/png" }))).toBe("size");
    expect(await validateImageUpload(new Blob([new Uint8Array(8 * 1024 * 1024 + 1)], { type: "image/png" }))).toBe("size");
    expect(await validateImageUpload(new Blob(["<svg onload=alert(1) />"], { type: "image/svg+xml" }))).toBe("type");
    expect(await validateImageUpload(new Blob(["text"], { type: "text/html" }))).toBe("type");
    expect(await validateImageUpload(new Blob(["not a PNG"], { type: "image/png" }))).toBe("type");
  });
});

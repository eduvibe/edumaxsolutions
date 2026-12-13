import { describe, expect, it } from "vitest";
import { templateUploadSchema } from "@/lib/schemas";
import { safeHttpsUrl } from "@/lib/platform/safeHttpsUrl";

const templateInput = {
  title: "A useful template",
  subjectSlug: "mathematics",
  description: "A sufficiently detailed description",
  fileUrl: "https://files.example.test/template.pptx",
};

describe("untrusted external URL handling", () => {
  it("accepts and normalizes HTTPS URLs without credentials", () => {
    expect(safeHttpsUrl("https://example.test/path")).toBe("https://example.test/path");
    expect(safeHttpsUrl("http://example.test/path")).toBeNull();
    expect(safeHttpsUrl("javascript:alert(1)")).toBeNull();
    expect(safeHttpsUrl("https://user:pass@example.test/path")).toBeNull();
  });

  it("requires HTTPS for stored template destinations and preview images", () => {
    expect(templateUploadSchema.safeParse(templateInput).success).toBe(true);
    expect(templateUploadSchema.safeParse({ ...templateInput, fileUrl: "javascript:alert(1)" }).success).toBe(false);
    expect(templateUploadSchema.safeParse({ ...templateInput, fileUrl: "http://files.example.test/file.pptx" }).success).toBe(false);
    expect(templateUploadSchema.safeParse({ ...templateInput, previewImageUrl: "javascript:alert(1)" }).success).toBe(false);
  });
});

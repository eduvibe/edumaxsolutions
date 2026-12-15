import { describe, expect, it } from "vitest";
import { readBoundedFormData, readBoundedJsonObject, readBoundedText } from "@/app/api/_lib/boundedRequestBody";

function chunkedRequest(contentType: string, chunks: Uint8Array[]) {
  return new Request("https://example.test/api", {
    method: "POST",
    headers: { "content-type": contentType },
    body: new ReadableStream<Uint8Array>({
      start(controller) {
        for (const chunk of chunks) controller.enqueue(chunk);
        controller.close();
      },
    }),
    duplex: "half",
  } as RequestInit & { duplex: "half" });
}

describe("bounded request body readers", () => {
  it("parses bounded JSON object bodies", async () => {
    const req = new Request("https://example.test/api", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ csv: "topic,math" }),
    });
    await expect(readBoundedJsonObject(req, 1024)).resolves.toEqual({ ok: true, value: { csv: "topic,math" } });
  });

  it("rejects oversized chunked text without Content-Length", async () => {
    const req = chunkedRequest("text/plain", [new Uint8Array(5), new Uint8Array(6)]);
    await expect(readBoundedText(req, 10)).resolves.toEqual({ ok: false, reason: "too_large" });
  });

  it("rejects oversized multipart uploads without Content-Length", async () => {
    const req = chunkedRequest("multipart/form-data; boundary=limit-test", [new Uint8Array(5), new Uint8Array(6)]);
    await expect(readBoundedFormData(req, 10)).resolves.toEqual({ ok: false, reason: "too_large" });
  });

  it("parses a small multipart form", async () => {
    const data = new FormData();
    data.set("csv", "subject,topic");
    const req = new Request("https://example.test/api", { method: "POST", body: data });
    const result = await readBoundedFormData(req, 1024);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.formData.get("csv")).toBe("subject,topic");
  });
});

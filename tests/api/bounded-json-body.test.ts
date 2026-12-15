import { describe, expect, it } from "vitest";
import { readJsonObject } from "@/lib/bravo/http";

describe("bounded JSON request parsing", () => {
  it("parses valid object bodies", async () => {
    const req = new Request("https://example.test/api", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ok: true }),
    });
    await expect(readJsonObject(req)).resolves.toEqual({ ok: true });
  });

  it("rejects oversized bodies based on Content-Length before parsing", async () => {
    const req = new Request("https://example.test/api", {
      method: "POST",
      headers: { "content-type": "application/json", "content-length": String(64 * 1024 + 1) },
      body: "{}",
    });
    await expect(readJsonObject(req)).resolves.toBeNull();
  });

  it("rejects chunked oversized bodies even without Content-Length", async () => {
    const req = new Request("https://example.test/api", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(new Uint8Array(40 * 1024));
          controller.enqueue(new Uint8Array(25 * 1024));
          controller.close();
        },
      }),
      duplex: "half",
    } as RequestInit & { duplex: "half" });
    await expect(readJsonObject(req)).resolves.toBeNull();
  });
});

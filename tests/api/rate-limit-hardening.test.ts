import { describe, expect, it } from "vitest";
import { getClientIp } from "@/app/api/_lib/rateLimit";

describe("client IP normalization for abuse limits", () => {
  it("prefers a valid platform-provided real IP and rejects arbitrary header values", () => {
    const req = new Request("https://example.test", {
      headers: { "x-real-ip": "203.0.113.10", "x-forwarded-for": "198.51.100.9, 10.0.0.1" },
    });
    expect(getClientIp(req)).toBe("203.0.113.10");
    expect(getClientIp(new Request("https://example.test", { headers: { "x-forwarded-for": "spoofed-value" } }))).toBe("unknown");
  });
});

import { beforeEach, describe, expect, it, vi } from "vitest";

const sendEmail = vi.hoisted(() => vi.fn().mockResolvedValue({ success: true }));
vi.mock("@/lib/mail", () => ({ sendEmail }));

import { POST } from "@/app/api/contact/route";

describe("contact endpoint HTML safety", () => {
  beforeEach(() => sendEmail.mockClear());

  it("escapes untrusted inquiry fields before inserting them into email HTML", async () => {
    const response = await POST(new Request("https://example.test/api/contact", {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.44" },
      body: JSON.stringify({
        schoolName: '<img src=x onerror="alert(1)"> School',
        contactPerson: '<svg onload="alert(2)"> Admin',
        email: "person@example.test",
        phone: "08012345678",
        service: "General Inquiry",
        message: "Hello <script>alert(3)</script> please call.",
      }),
    }));

    expect(response.status).toBe(200);
    expect(sendEmail).toHaveBeenCalledTimes(2);
    const adminHtml = sendEmail.mock.calls[0][2] as string;
    const replyHtml = sendEmail.mock.calls[1][2] as string;
    expect(adminHtml).toContain("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;");
    expect(adminHtml).toContain("&lt;script&gt;alert(3)&lt;/script&gt;");
    expect(replyHtml).toContain("&lt;svg onload=&quot;alert(2)&quot;&gt;");
    expect(adminHtml).not.toContain("<script>");
    expect(adminHtml).not.toContain("<img src=x");
  });
});

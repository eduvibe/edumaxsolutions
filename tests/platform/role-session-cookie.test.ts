import { afterEach, describe, expect, it } from "vitest";
import { createPlatformRoleCookieValue, getPlatformRoleFromRequest, verifyPlatformRoleCookieValue } from "@/lib/platform/session";

const previousSecret = process.env.PLATFORM_SESSION_SECRET;

afterEach(() => {
  if (previousSecret === undefined) delete process.env.PLATFORM_SESSION_SECRET;
  else process.env.PLATFORM_SESSION_SECRET = previousSecret;
});

describe("signed EduMax role session cookie", () => {
  it("accepts a valid short-lived role assertion from an HTTP-only cookie", () => {
    process.env.PLATFORM_SESSION_SECRET = "test-only-session-signing-secret";
    const cookieValue = createPlatformRoleCookieValue("teacher");
    expect(cookieValue).toBeTruthy();
    expect(getPlatformRoleFromRequest(new Request("https://example.test/learn", { headers: { cookie: `edumax_role=${cookieValue}` } }))).toBe("teacher");
  });

  it("rejects unsigned, altered, expired, and unconfigured role assertions", () => {
    process.env.PLATFORM_SESSION_SECRET = "test-only-session-signing-secret";
    expect(verifyPlatformRoleCookieValue("admin")).toBeNull();
    const signed = createPlatformRoleCookieValue("admin")!;
    expect(verifyPlatformRoleCookieValue(signed.replace("admin.", "teacher."))).toBeNull();
    expect(verifyPlatformRoleCookieValue(createPlatformRoleCookieValue("admin", 1)!)).toBeNull();
    delete process.env.PLATFORM_SESSION_SECRET;
    expect(verifyPlatformRoleCookieValue(signed)).toBeNull();
  });
});

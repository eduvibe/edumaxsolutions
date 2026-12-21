import { describe, expect, it } from "vitest";
import { getLearnAdminLoginPath, isLearnAdminLoginRoute } from "@/lib/platform/adminLoginPath";

describe("EduMax Learn admin login path", () => {
  it("uses the default route when no environment value is configured", () => {
    expect(getLearnAdminLoginPath({})).toBe("/learn/admin/login");
  });

  it("normalizes a configured absolute path", () => {
    expect(getLearnAdminLoginPath({ LEARN_ADMIN_LOGIN_PATH: " /operations/learn-admin/// " })).toBe("/operations/learn-admin");
  });

  it("falls back for invalid or unsafe route values", () => {
    for (const value of ["", "learn/admin", "//example.test/admin", "/learn/../admin", "/learn/admin?next=/", "/learn\\admin"]) {
      expect(getLearnAdminLoginPath({ LEARN_ADMIN_LOGIN_PATH: value })).toBe("/learn/admin/login");
    }
  });

  it("matches the configured route and tolerates a trailing slash", () => {
    expect(isLearnAdminLoginRoute("/operations/learn-admin/", "/operations/learn-admin")).toBe(true);
    expect(isLearnAdminLoginRoute("/learn/admin/login", "/operations/learn-admin")).toBe(false);
  });
});

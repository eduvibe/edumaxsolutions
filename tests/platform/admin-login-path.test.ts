import { describe, expect, it } from "vitest";
import { getLearnAdminLoginPath, getLearnAdminLoginRewritePath, isLearnAdminLoginRoute, LEARN_ADMIN_LOGIN_PAGE_PATH } from "@/lib/platform/adminLoginPath";

describe("EduMax Learn admin login path", () => {
  it("uses the default route when no environment value is configured", () => {
    expect(getLearnAdminLoginPath({})).toBe("/learn/admin/login");
  });

  it("normalizes configured route values with or without a leading slash", () => {
    expect(getLearnAdminLoginPath({ LEARN_ADMIN_LOGIN_PATH: " /operations/learn-admin/// " })).toBe("/operations/learn-admin");
    expect(getLearnAdminLoginPath({ LEARN_ADMIN_LOGIN_PATH: "edu-learn-admin" })).toBe("/edu-learn-admin");
  });

  it("falls back for invalid, unsafe or reserved route values", () => {
    for (const value of ["", "//example.test/admin", "/learn/../admin", "/learn/admin?next=/", "/learn\\admin", "/learn/teacher/admin"]) {
      expect(getLearnAdminLoginPath({ LEARN_ADMIN_LOGIN_PATH: value })).toBe("/learn/admin/login");
    }
  });

  it("rewrites the configured URL (including the default) to the concrete admin login page", () => {
    expect(isLearnAdminLoginRoute("/operations/learn-admin/", "/operations/learn-admin")).toBe(true);
    expect(isLearnAdminLoginRoute("/learn/admin/login", "/operations/learn-admin")).toBe(false);
    expect(getLearnAdminLoginRewritePath("/operations/learn-admin", "/operations/learn-admin")).toBe(LEARN_ADMIN_LOGIN_PAGE_PATH);
    expect(getLearnAdminLoginRewritePath("/learn/admin/login", "/learn/admin/login")).toBe(LEARN_ADMIN_LOGIN_PAGE_PATH);
    expect(getLearnAdminLoginRewritePath(LEARN_ADMIN_LOGIN_PAGE_PATH, LEARN_ADMIN_LOGIN_PAGE_PATH)).toBeNull();
  });
});

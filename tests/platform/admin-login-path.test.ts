import { describe, expect, it } from "vitest";
import { getLearnAdminLoginDiagnosticPath, getLearnAdminLoginPath, getLearnAdminLoginRewritePath, isLearnAdminLoginRoute, LEARN_ADMIN_LOGIN_PAGE_PATH } from "@/lib/platform/adminLoginPath";

describe("EduMax Learn admin login path", () => {
  it("requires explicit configuration and has a separate diagnostic route", () => {
    expect(getLearnAdminLoginPath({})).toBeNull();
    expect(getLearnAdminLoginDiagnosticPath()).toBe(`${LEARN_ADMIN_LOGIN_PAGE_PATH}?configuration=missing`);
  });

  it("reads the configured path directly from the runtime environment", () => {
    const previous = process.env.LEARN_ADMIN_LOGIN_PATH;
    process.env.LEARN_ADMIN_LOGIN_PATH = "/learn/admin/office";
    try {
      expect(getLearnAdminLoginPath()).toBe("/learn/admin/office");
    } finally {
      if (previous === undefined) delete process.env.LEARN_ADMIN_LOGIN_PATH;
      else process.env.LEARN_ADMIN_LOGIN_PATH = previous;
    }
  });

  it("normalizes configured route values with or without a leading slash", () => {
    expect(getLearnAdminLoginPath({ LEARN_ADMIN_LOGIN_PATH: " /operations/learn-admin/// " })).toBe("/operations/learn-admin");
    expect(getLearnAdminLoginPath({ LEARN_ADMIN_LOGIN_PATH: "edu-learn-admin" })).toBe("/edu-learn-admin");
  });

  it("rejects invalid, unsafe or reserved route values rather than falling back", () => {
    for (const value of ["", "//example.test/admin", "/learn/../admin", "/learn/admin?next=/", "/learn\\admin", "/learn/teacher/admin"]) {
      expect(getLearnAdminLoginPath({ LEARN_ADMIN_LOGIN_PATH: value })).toBeNull();
    }
  });

  it("rewrites only the configured URL to the concrete admin login page", () => {
    expect(isLearnAdminLoginRoute("/operations/learn-admin/", "/operations/learn-admin")).toBe(true);
    expect(isLearnAdminLoginRoute("/learn/admin/login", "/operations/learn-admin")).toBe(false);
    expect(getLearnAdminLoginRewritePath("/operations/learn-admin", "/operations/learn-admin")).toBe(LEARN_ADMIN_LOGIN_PAGE_PATH);
    expect(getLearnAdminLoginRewritePath("/learn/admin/login", null)).toBeNull();
    expect(getLearnAdminLoginRewritePath(LEARN_ADMIN_LOGIN_PAGE_PATH, LEARN_ADMIN_LOGIN_PAGE_PATH)).toBeNull();
  });
});

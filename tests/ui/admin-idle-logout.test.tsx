// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render } from "@testing-library/react";

const mocks = vi.hoisted(() => ({
  role: "admin" as "admin" | "editor" | "teacher",
  replace: vi.fn(),
  refresh: vi.fn(),
  signOut: vi.fn(async () => ({ error: null })),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace, refresh: mocks.refresh }),
}));

vi.mock("@/lib/platform/supabaseBrowser", () => ({
  getSupabaseBrowserClientOrNull: () => ({
    auth: {
      getSession: async () => ({ data: { session: { user: { id: "idle-test-user" } } } }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: vi.fn() } } }),
      signOut: mocks.signOut,
    },
    from: () => ({
      select: () => ({
        eq: () => ({ maybeSingle: async () => ({ data: { role: mocks.role }, error: null }) }),
      }),
    }),
  }),
}));

import { AdminIdleLogout, ADMIN_IDLE_TIMEOUT_MS } from "@/components/platform/AdminIdleLogout";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  mocks.role = "admin";
  mocks.replace.mockClear();
  mocks.refresh.mockClear();
  mocks.signOut.mockClear();
  vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 200 })));
});

async function flushInitialSession() {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
  });
}

describe("admin idle logout", () => {
  it("signs an idle admin out at the ten-minute limit and uses the configured login path", async () => {
    render(<AdminIdleLogout adminLoginPath="/ops/learn-admin" />);
    await flushInitialSession();

    await act(async () => {
      vi.advanceTimersByTime(ADMIN_IDLE_TIMEOUT_MS - 1);
    });
    expect(mocks.signOut).not.toHaveBeenCalled();

    await act(async () => {
      vi.advanceTimersByTime(1);
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(mocks.signOut).toHaveBeenCalledWith({ scope: "local" });
    expect(mocks.replace).toHaveBeenCalledWith("/ops/learn-admin?reason=idle");
  });

  it("applies the same idle timeout to EduMax editors", async () => {
    mocks.role = "editor";
    render(<AdminIdleLogout adminLoginPath="/ops/learn-admin" />);
    await flushInitialSession();

    await act(async () => {
      vi.advanceTimersByTime(ADMIN_IDLE_TIMEOUT_MS);
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(mocks.signOut).toHaveBeenCalledWith({ scope: "local" });
    expect(mocks.replace).toHaveBeenCalledWith("/ops/learn-admin?reason=idle");
  });

  it("does not apply the admin idle timeout to a teacher account", async () => {
    mocks.role = "teacher";
    render(<AdminIdleLogout />);
    await flushInitialSession();

    await act(async () => {
      vi.advanceTimersByTime(ADMIN_IDLE_TIMEOUT_MS + 1);
    });
    expect(mocks.signOut).not.toHaveBeenCalled();
    expect(mocks.replace).not.toHaveBeenCalled();
  });
});

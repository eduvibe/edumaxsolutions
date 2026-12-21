"use client";

import { getSupabaseBrowserClientOrNull } from "@/lib/platform/supabaseBrowser";
import { ADMIN_IDLE_TIMEOUT_MS } from "@/lib/platform/idleTimeout";
import { getLearnAdminLoginDiagnosticPath } from "@/lib/platform/adminLoginPath";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export { ADMIN_IDLE_TIMEOUT_MS } from "@/lib/platform/idleTimeout";
const LAST_ACTIVITY_PREFIX = "edumax_admin_last_activity:";
const ACTIVITY_EVENTS = ["pointerdown", "keydown", "scroll", "touchstart", "mousemove"] as const;

export function AdminIdleLogout({ adminLoginPath = null }: { adminLoginPath?: string | null }) {
  const router = useRouter();

  useEffect(() => {
    const supabase = getSupabaseBrowserClientOrNull();
    if (!supabase) return;

    let disposed = false;
    let isAdmin = false;
    let userId: string | null = null;
    let lastActivityAt = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let logoutStarted = false;

    const storageKey = () => (userId ? `${LAST_ACTIVITY_PREFIX}${userId}` : null);
    const readActivity = () => {
      const key = storageKey();
      if (!key) return lastActivityAt;
      try {
        const saved = Number(window.localStorage.getItem(key));
        if (Number.isFinite(saved) && saved > lastActivityAt) lastActivityAt = saved;
      } catch {
        // Continue with the in-memory activity timestamp if browser storage is unavailable.
      }
      return lastActivityAt;
    };

    const writeActivity = (time: number) => {
      lastActivityAt = time;
      const key = storageKey();
      if (!key) return;
      try {
        window.localStorage.setItem(key, String(time));
      } catch {
        // The idle timer still works in this tab when storage is unavailable.
      }
    };

    const stopTimer = () => {
      if (timer !== undefined) clearTimeout(timer);
      timer = undefined;
    };

    const onIdle = async () => {
      if (!isAdmin || logoutStarted || disposed) return;
      const elapsed = Date.now() - readActivity();
      if (elapsed < ADMIN_IDLE_TIMEOUT_MS) {
        scheduleTimer();
        return;
      }

      logoutStarted = true;
      stopTimer();
      await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
      await fetch("/api/session/role", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: "student" }),
      }).catch(() => undefined);
      if (!disposed) {
        router.replace(adminLoginPath ? `${adminLoginPath}?reason=idle` : `${getLearnAdminLoginDiagnosticPath()}&reason=idle`);
        router.refresh();
      }
    };

    function scheduleTimer() {
      stopTimer();
      if (!isAdmin) return;
      const remaining = ADMIN_IDLE_TIMEOUT_MS - (Date.now() - readActivity());
      timer = setTimeout(() => void onIdle(), Math.max(0, remaining));
    }

    const onActivity = () => {
      if (!isAdmin || logoutStarted) return;
      writeActivity(Date.now());
      scheduleTimer();
    };

    const onStorage = (event: StorageEvent) => {
      const key = storageKey();
      if (!isAdmin || !key || event.key !== key) return;
      const updated = Number(event.newValue);
      if (Number.isFinite(updated)) {
        lastActivityAt = Math.max(lastActivityAt, updated);
        scheduleTimer();
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible" && isAdmin) void onIdle();
    };

    const setAdminSession = async (id: string | null, signedIn: boolean) => {
      stopTimer();
      isAdmin = false;
      if (userId && userId !== id) {
        try {
          window.localStorage.removeItem(`${LAST_ACTIVITY_PREFIX}${userId}`);
        } catch {
          // Ignore storage failures.
        }
      }
      userId = id;
      logoutStarted = false;
      if (!id || !signedIn) {
        if (id) {
          try {
            window.localStorage.removeItem(`${LAST_ACTIVITY_PREFIX}${id}`);
          } catch {
            // Ignore storage failures.
          }
        }
        return;
      }

      const { data, error } = await supabase.from("user_roles").select("role").eq("user_id", id).maybeSingle();
      if (disposed || userId !== id || error) return;
      if (data?.role !== "admin" && data?.role !== "editor") return;

      isAdmin = true;
      const saved = readActivity();
      if (!saved) writeActivity(Date.now());
      scheduleTimer();
    };

    const initialize = async () => {
      const { data } = await supabase.auth.getSession();
      if (!disposed) await setAdminSession(data.session?.user.id ?? null, Boolean(data.session));
    };

    void initialize();
    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        void setAdminSession(session?.user.id ?? userId, false);
      } else if (event === "SIGNED_IN" || event === "INITIAL_SESSION" || event === "USER_UPDATED") {
        void setAdminSession(session?.user.id ?? null, Boolean(session));
      }
    });

    for (const event of ACTIVITY_EVENTS) window.addEventListener(event, onActivity, { passive: true });
    window.addEventListener("storage", onStorage);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      disposed = true;
      stopTimer();
      authListener.subscription.unsubscribe();
      for (const event of ACTIVITY_EVENTS) window.removeEventListener(event, onActivity);
      window.removeEventListener("storage", onStorage);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [adminLoginPath, router]);

  return null;
}

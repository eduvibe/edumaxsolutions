import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { getPlatformPublicEnv, getPlatformServerEnv } from "@/lib/platform/env";

const names = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "NEXT_PUBLIC_PLATFORM_MODE",
  "SUPABASE_URL",
  "SUPABASE_PUBLISHABLE_KEY",
  "SUPABASE_SECRET_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "PLATFORM_MODE",
  "CLOUDINARY_API_KEY",
  "CLOUDINARY_API_SECRET",
  "CLOUDINARY_UPLOAD_FOLDER",
];
const original = new Map<string, string | undefined>();

beforeEach(() => {
  for (const name of names) {
    original.set(name, process.env[name]);
    delete process.env[name];
  }
});

afterEach(() => {
  for (const name of names) {
    const value = original.get(name);
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
  original.clear();
});

describe("Supabase Vercel environment aliases", () => {
  it("maps current server-named public values into the browser build without exposing the secret", async () => {
    const secret = "sb_secret_server_only_test_value";
    process.env.SUPABASE_URL = "https://fresh-project.supabase.co";
    process.env.SUPABASE_PUBLISHABLE_KEY = "sb_publishable_public_test_value";
    process.env.SUPABASE_SECRET_KEY = secret;
    process.env.PLATFORM_MODE = "supabase";

    const configUrl = new URL("../../next.config.mjs", import.meta.url);
    configUrl.searchParams.set("env-test", String(Date.now()));
    const { default: nextConfig } = await import(configUrl.href) as {
      default: { env?: Record<string, string> };
    };

    expect(nextConfig.env).toEqual({
      NEXT_PUBLIC_SUPABASE_URL: "https://fresh-project.supabase.co",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "sb_publishable_public_test_value",
      NEXT_PUBLIC_PLATFORM_MODE: "supabase",
    });
    expect(JSON.stringify(nextConfig.env)).not.toContain(secret);

    // Next inlines this allowlisted map during the build; mirror that exposure for the env reader.
    process.env.NEXT_PUBLIC_SUPABASE_URL = nextConfig.env!.NEXT_PUBLIC_SUPABASE_URL;
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = nextConfig.env!.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    process.env.NEXT_PUBLIC_PLATFORM_MODE = nextConfig.env!.NEXT_PUBLIC_PLATFORM_MODE;
    const publicEnv = getPlatformPublicEnv();
    expect(publicEnv).toMatchObject({
      platformMode: "supabase",
      supabaseConfigured: true,
      supabase: {
        url: "https://fresh-project.supabase.co",
        anonKey: "sb_publishable_public_test_value",
      },
    });
    expect(JSON.stringify(publicEnv)).not.toContain(secret);
    expect(getPlatformServerEnv().supabase.serviceRoleKey).toBe(secret);
  });

  it("keeps legacy aliases working and ignores blank optional environment values", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://legacy-project.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "legacy-anon-key";
    process.env.SUPABASE_SECRET_KEY = "  ";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "legacy-service-role-key";
    process.env.CLOUDINARY_API_KEY = "";

    expect(getPlatformPublicEnv().supabaseConfigured).toBe(true);
    expect(getPlatformServerEnv().supabase.serviceRoleKey).toBe("legacy-service-role-key");
  });
});

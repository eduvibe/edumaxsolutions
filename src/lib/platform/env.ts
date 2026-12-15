import { z } from "zod";

const trimmed = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((v) => {
    if (typeof v !== "string") return v;
    const value = v.trim();
    return value || undefined;
  }, schema.optional());

const publicEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: trimmed(z.string().url()).optional(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: trimmed(z.string().min(1)).optional(),
  NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME: trimmed(z.string().min(1)).optional(),
  NEXT_PUBLIC_PLATFORM_MODE: trimmed(z.enum(["demo", "supabase"])).optional(),
  NEXT_PUBLIC_RESOURCES_STATUS: trimmed(z.enum(["live", "coming_soon"])).optional(),
});

const serverEnvSchema = z.object({
  CLOUDINARY_API_KEY: trimmed(z.string().min(1)).optional(),
  CLOUDINARY_API_SECRET: trimmed(z.string().min(1)).optional(),
  CLOUDINARY_UPLOAD_FOLDER: trimmed(z.string().min(1)).optional(),
  SUPABASE_SECRET_KEY: trimmed(z.string().min(1)).optional(),
  SUPABASE_SERVICE_ROLE_KEY: trimmed(z.string().min(1)).optional(),
});

export function getPlatformPublicEnv() {
  const runtimeConfig = typeof window !== "undefined"
    ? (window as Window & { __EDUMAX_RUNTIME_CONFIG__?: { supabaseUrl?: string; supabasePublishableKey?: string; platformMode?: "demo" | "supabase" } }).__EDUMAX_RUNTIME_CONFIG__
    : undefined;
  const raw = {
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL ?? runtimeConfig?.supabaseUrl,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.SUPABASE_PUBLISHABLE_KEY ?? runtimeConfig?.supabasePublishableKey,
    NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
    NEXT_PUBLIC_PLATFORM_MODE: process.env.NEXT_PUBLIC_PLATFORM_MODE ?? process.env.PLATFORM_MODE ?? runtimeConfig?.platformMode,
    NEXT_PUBLIC_RESOURCES_STATUS: process.env.NEXT_PUBLIC_RESOURCES_STATUS,
  };
  const parsed = publicEnvSchema.safeParse(raw);
  const env = parsed.success ? parsed.data : {};

  const platformMode = env.NEXT_PUBLIC_PLATFORM_MODE ?? "demo";
  const resourcesStatus = env.NEXT_PUBLIC_RESOURCES_STATUS ?? "live";

  const supabaseConfigured = Boolean(
    env.NEXT_PUBLIC_SUPABASE_URL && env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
  const cloudinaryConfigured = Boolean(env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME);

  return {
    platformMode,
    resourcesStatus,
    resourcesComingSoon: resourcesStatus === "coming_soon",
    supabaseConfigured,
    cloudinaryConfigured,
    supabase: {
      url: env.NEXT_PUBLIC_SUPABASE_URL,
      anonKey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    },
    cloudinary: {
      cloudName: env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
    },
  };
}

export function getPlatformServerEnv() {
  const parsed = serverEnvSchema.safeParse({
    CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY,
    CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET,
    CLOUDINARY_UPLOAD_FOLDER: process.env.CLOUDINARY_UPLOAD_FOLDER,
    SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  });
  const env = parsed.success ? parsed.data : {};

  const cloudinaryApiKey = env.CLOUDINARY_API_KEY ?? process.env["API Key"];
  const cloudinarySigningConfigured = Boolean(
    cloudinaryApiKey && env.CLOUDINARY_API_SECRET
  );

  return {
    cloudinarySigningConfigured,
    cloudinary: {
      apiKey: cloudinaryApiKey,
      apiSecret: env.CLOUDINARY_API_SECRET,
      uploadFolder: env.CLOUDINARY_UPLOAD_FOLDER ?? "edumax",
    },
    supabase: {
      // Prefer the current server-only name while retaining the legacy alias.
      serviceRoleKey: env.SUPABASE_SECRET_KEY ?? env.SUPABASE_SERVICE_ROLE_KEY,
    },
  };
}

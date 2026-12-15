import { dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));

// Supabase's current Vercel integration uses server-named URL/publishable-key variables.
// Those two values (and the non-secret mode selector) must be inlined for browser auth code;
// the secret key is deliberately never copied into Next.js's client-visible `env` map.
const publicSupabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "").trim();
const publicSupabaseKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY || "").trim();
const platformMode = (process.env.NEXT_PUBLIC_PLATFORM_MODE || process.env.PLATFORM_MODE || "").trim();
const publicBuildEnv = {
  ...(publicSupabaseUrl ? { NEXT_PUBLIC_SUPABASE_URL: publicSupabaseUrl } : {}),
  ...(publicSupabaseKey ? { NEXT_PUBLIC_SUPABASE_ANON_KEY: publicSupabaseKey } : {}),
  ...(platformMode === "demo" || platformMode === "supabase" ? { NEXT_PUBLIC_PLATFORM_MODE: platformMode } : {}),
};

// Start in report-only mode: review real browser violations and refine the source list
// before considering enforcement. No requests are blocked by this header.
const contentSecurityPolicyReportOnly = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "worker-src 'self' blob:",
].join("; ");

/** @type {import('next').NextConfig} */
const nextConfig = {
  env: publicBuildEnv,
  poweredByHeader: false,
  // libsql ships a native binding; keep it out of the server bundle (Bravo online payments).
  serverExternalPackages: ["@libsql/client", "libsql"],
  turbopack: {
    root: __dirname,
  },
  async headers() {
    const isProd = process.env.NODE_ENV === "production";
    const base = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
      { key: "Content-Security-Policy-Report-Only", value: contentSecurityPolicyReportOnly },
    ];
    const prodOnly = isProd ? [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains; preload" }] : [];
    return [
      {
        source: "/:path*",
        headers: [...base, ...prodOnly],
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "placehold.co",
        port: "",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        port: "",
        pathname: "/**",
      },
    ],
  },
};

export default nextConfig;

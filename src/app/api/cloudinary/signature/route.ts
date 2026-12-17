import { getPlatformServerEnv } from "@/lib/platform/env";
import { NextResponse } from "next/server";
import { requireTutor } from "@/app/api/_lib/supabaseAuth";
import crypto from "crypto";
import { readBoundedJsonObject } from "@/app/api/_lib/boundedRequestBody";

export async function POST(req: Request) {
  const auth = await requireTutor(req);
  if ("error" in auth) return auth.error;

  const env = getPlatformServerEnv();
  if (!env.cloudinarySigningConfigured || !env.cloudinary.apiSecret || !env.cloudinary.apiKey) {
    return NextResponse.json(
      {
        error: "Cloudinary signing is not configured",
        hint: "Set CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET in server environment variables",
      },
      { status: 501 }
    );
  }

  const boundedBody = await readBoundedJsonObject(req, 4096);
  if (!boundedBody.ok) return NextResponse.json({ error: "Invalid request body" }, { status: boundedBody.reason === "too_large" ? 413 : 400 });
  const body = boundedBody.value as { folder?: string };
  const requestedFolder = body.folder?.trim() || env.cloudinary.uploadFolder;
  const allowedFolders = new Set(["edumax/templates/previews", "edumax/templates/files"]);
  const folder = allowedFolders.has(requestedFolder) ? requestedFolder : env.cloudinary.uploadFolder;
  const timestamp = Math.floor(Date.now() / 1000);

  const paramsToSign = `folder=${folder}&timestamp=${timestamp}${env.cloudinary.apiSecret}`;
  const signature = crypto.createHash("sha1").update(paramsToSign).digest("hex");

  return NextResponse.json({
    cloudName: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
    apiKey: env.cloudinary.apiKey,
    timestamp,
    folder,
    signature,
  });
}

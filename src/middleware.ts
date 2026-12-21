import { NextRequest, NextResponse } from "next/server";
import { getLearnAdminLoginPath, getLearnAdminLoginRewritePath } from "@/lib/platform/adminLoginPath";

export function middleware(request: NextRequest) {
  const rewritePath = getLearnAdminLoginRewritePath(request.nextUrl.pathname, getLearnAdminLoginPath());
  if (!rewritePath) return NextResponse.next();

  const destination = request.nextUrl.clone();
  destination.pathname = rewritePath;
  return NextResponse.rewrite(destination);
}

export const config = {
  matcher: ["/:path*"],
};

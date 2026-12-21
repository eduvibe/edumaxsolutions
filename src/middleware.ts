import { NextRequest, NextResponse } from "next/server";
import { getLearnAdminLoginPath, getLearnAdminLoginRewritePath, LEARN_ADMIN_LOGIN_PAGE_PATH } from "@/lib/platform/adminLoginPath";

export function middleware(request: NextRequest) {
  const loginPath = getLearnAdminLoginPath();
  if (loginPath && loginPath !== LEARN_ADMIN_LOGIN_PAGE_PATH && request.nextUrl.pathname.replace(/\/+$/, "") === LEARN_ADMIN_LOGIN_PAGE_PATH) {
    const destination = request.nextUrl.clone();
    destination.pathname = loginPath;
    return NextResponse.redirect(destination);
  }
  const rewritePath = getLearnAdminLoginRewritePath(request.nextUrl.pathname, loginPath);
  if (!rewritePath) return NextResponse.next();

  const destination = request.nextUrl.clone();
  destination.pathname = rewritePath;
  return NextResponse.rewrite(destination);
}

export const config = {
  matcher: ["/:path*"],
};

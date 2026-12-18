import { NextResponse, type NextRequest } from "next/server";

// UX only: bounce visitors without a session cookie to /login. Real auth is enforced server-side
// in every Server Action, Route Handler and data-access function.
const SESSION_COOKIE = "gym_session";

export function proxy(request: NextRequest) {
  if (request.cookies.has(SESSION_COOKIE)) return NextResponse.next();
  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("next", request.nextUrl.pathname);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/bookings/:path*", "/trainer/:path*", "/admin/:path*", "/profile/:path*"],
};

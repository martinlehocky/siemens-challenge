import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const requestId = crypto.randomUUID();
  const startTime = Date.now();

  console.log(`[${requestId}] → ${request.method} ${request.nextUrl.pathname}${request.nextUrl.search}`);

  const response = NextResponse.next();

  const duration = Date.now() - startTime;
  console.log(`[${requestId}] ← ${response.status} (${duration}ms)`);

  return response;
}

export const config = {
  matcher: "/api/:path*",
};

import { NextResponse } from "next/server";

/** The test page and the routes only it uses spend credits, so the public site doesn't have them. */
export function proxy() {
  return process.env.VERCEL_ENV === "production" ? new NextResponse("Not found", { status: 404 }) : NextResponse.next();
}

export const config = { matcher: ["/test", "/api/listen", "/api/judge", "/api/react"] };

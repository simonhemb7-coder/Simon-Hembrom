import { NextResponse } from "next/server";
import { withApi } from "@/lib/api-utils";
import { SESSION_COOKIE_NAME, authCookieOptions } from "@/lib/auth";

export const POST = withApi(async () => {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE_NAME, "", { ...authCookieOptions, maxAge: 0 });
  return res;
});

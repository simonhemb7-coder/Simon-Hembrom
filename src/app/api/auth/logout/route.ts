import { NextResponse } from "next/server";
import { clearSessionCookie } from "@/lib/auth";
import { apiHandler } from "@/lib/api-auth";

export const POST = apiHandler(async () => {
  await clearSessionCookie();
  return NextResponse.json({ ok: true });
});

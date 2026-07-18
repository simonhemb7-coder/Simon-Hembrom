import { NextResponse } from "next/server";
import { withApi } from "@/lib/api-utils";
import { getCurrentUser } from "@/lib/auth";

export const GET = withApi(async () => {
  const user = await getCurrentUser();
  return NextResponse.json({ user });
});

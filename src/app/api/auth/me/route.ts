import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { apiHandler } from "@/lib/api-auth";

export const GET = apiHandler(async () => {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ user: null });
  }
  return NextResponse.json({
    user: {
      id: session.sub,
      name: session.name,
      email: session.email,
      role: session.role,
    },
  });
});

import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { withApi, ApiError } from "@/lib/api-utils";
import { registerSchema } from "@/lib/validation/auth";
import {
  signSessionToken,
  publicUserSelect,
  SESSION_COOKIE_NAME,
  SESSION_COOKIE_MAX_AGE,
  authCookieOptions,
} from "@/lib/auth";

export const POST = withApi(async (req) => {
  const body = registerSchema.parse(await req.json());

  const existing = await prisma.user.findUnique({ where: { email: body.email } });
  if (existing) {
    throw new ApiError(409, "An account with this email already exists.");
  }

  const passwordHash = await bcrypt.hash(body.password, 10);
  const user = await prisma.user.create({
    data: {
      name: body.name,
      email: body.email,
      passwordHash,
      role: body.role,
    },
    select: publicUserSelect,
  });

  const token = signSessionToken(user.id);
  const res = NextResponse.json({ user }, { status: 201 });
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    ...authCookieOptions,
    maxAge: SESSION_COOKIE_MAX_AGE,
  });
  return res;
});

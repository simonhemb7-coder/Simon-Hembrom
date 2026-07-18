import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { withApi, ApiError } from "@/lib/api-utils";
import { loginSchema } from "@/lib/validation/auth";
import {
  signSessionToken,
  SESSION_COOKIE_NAME,
  SESSION_COOKIE_MAX_AGE,
  authCookieOptions,
} from "@/lib/auth";

export const POST = withApi(async (req) => {
  const body = loginSchema.parse(await req.json());

  const user = await prisma.user.findUnique({ where: { email: body.email } });
  if (!user) {
    throw new ApiError(401, "Invalid email or password.");
  }

  const valid = await bcrypt.compare(body.password, user.passwordHash);
  if (!valid) {
    throw new ApiError(401, "Invalid email or password.");
  }

  const token = signSessionToken(user.id);
  const publicUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatarColor: user.avatarColor,
    bio: user.bio,
    createdAt: user.createdAt,
  };

  const res = NextResponse.json({ user: publicUser });
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    ...authCookieOptions,
    maxAge: SESSION_COOKIE_MAX_AGE,
  });
  return res;
});

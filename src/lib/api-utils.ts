import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import type { Role } from "@prisma/client";
import { getCurrentUser, type PublicUser } from "./auth";

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/** Throws a 401/403 ApiError when the session is missing or the role doesn't match. Never trust the client. */
export async function requireUser(roles?: Role[]): Promise<PublicUser> {
  const user = await getCurrentUser();
  if (!user) throw new ApiError(401, "You must be signed in to do that.");
  if (roles && roles.length > 0 && !roles.includes(user.role)) {
    throw new ApiError(403, "You do not have permission to perform this action.");
  }
  return user;
}

export function handleApiError(error: unknown): NextResponse {
  if (error instanceof ApiError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  if (error instanceof ZodError) {
    const message = error.issues[0]?.message ?? "Invalid request.";
    return NextResponse.json({ error: message, issues: error.issues }, { status: 400 });
  }
  console.error(error);
  return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
}

type RouteContext = { params: Promise<Record<string, string>> };
type Handler = (req: NextRequest, ctx: RouteContext) => Promise<NextResponse>;

/** Wraps a route handler so thrown ApiError/ZodError/unexpected errors all become clean JSON responses. */
export function withApi(handler: Handler): Handler {
  return async (req, ctx) => {
    try {
      return await handler(req, ctx);
    } catch (error) {
      return handleApiError(error);
    }
  };
}

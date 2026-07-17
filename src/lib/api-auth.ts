import { NextResponse } from "next/server";
import type { Role } from "@prisma/client";
import { getSession, type SessionPayload } from "@/lib/auth";

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/** Returns the session or throws a 401 ApiError. Use inside route handlers. */
export async function requireUser(): Promise<SessionPayload> {
  const session = await getSession();
  if (!session) {
    throw new ApiError(401, "You must be signed in to do that.");
  }
  return session;
}

/** Returns the session or throws a 403 ApiError if the role doesn't match. */
export async function requireRole(
  roles: Role | Role[]
): Promise<SessionPayload> {
  const session = await requireUser();
  const allowed = Array.isArray(roles) ? roles : [roles];
  if (!allowed.includes(session.role)) {
    throw new ApiError(403, "You do not have permission to do that.");
  }
  return session;
}

/** Wraps a route handler so thrown ApiErrors (and unexpected errors) become clean JSON responses. */
export function apiHandler<T extends unknown[]>(
  fn: (...args: T) => Promise<NextResponse>
) {
  return async (...args: T): Promise<NextResponse> => {
    try {
      return await fn(...args);
    } catch (err) {
      if (err instanceof ApiError) {
        return NextResponse.json({ error: err.message }, { status: err.status });
      }
      console.error(err);
      return NextResponse.json(
        { error: "Something went wrong. Please try again." },
        { status: 500 }
      );
    }
  };
}

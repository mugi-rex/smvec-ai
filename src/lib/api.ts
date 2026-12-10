import type { NextRequest } from "next/server";
import { ZodError } from "zod";
import { getCurrentUser, type SessionUser } from "./auth";
import type { Role } from "@/db/schema";
import { ensureSeeded } from "./seed";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

type Ctx = { params: Record<string, string> };

/* eslint-disable @typescript-eslint/no-explicit-any */
export function route(
  opts: { roles?: Role[]; public?: boolean },
  fn: (req: NextRequest, user: SessionUser, ctx: Ctx) => Promise<unknown>,
) {
  return async (req: NextRequest, rawCtx?: { params: Promise<any> }) => {
    try {
      await ensureSeeded();
      const user = await getCurrentUser();
      if (!user && !opts.public) throw new ApiError(401, "Please log in to continue.");
      if (user && opts.roles && !opts.roles.includes(user.role)) throw new ApiError(403, "You do not have permission to perform this action.");
      const params = rawCtx?.params ? await rawCtx.params : {};
      const out = await fn(req, user as SessionUser, { params });
      if (out instanceof Response) return out;
      return Response.json(out ?? { ok: true });
    } catch (e) {
      if (e instanceof ApiError) return Response.json({ error: e.message }, { status: e.status });
      if (e instanceof ZodError) return Response.json({ error: e.issues.map((i) => `${i.path.join(".") || "input"}: ${i.message}`).join("; ") }, { status: 400 });
      console.error("API error:", e);
      return Response.json({ error: "Something went wrong. Please try again." }, { status: 500 });
    }
  };
}

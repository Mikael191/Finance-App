import { Role } from "@prisma/client";
import { NextRequest } from "next/server";
import { requireWorkspaceAccess } from "@/lib/session";
import { getClientIp } from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";
import { ApiError } from "@/lib/problem";

type GuardOptions = {
  roles?: Role[];
  rateLimitKey?: string;
  maxRequests?: number;
  windowSeconds?: number;
};

export async function requireApiAccess(req: NextRequest, options: GuardOptions = {}) {
  const session = await requireWorkspaceAccess(options.roles);

  if (options.rateLimitKey) {
    const ip = getClientIp(req) ?? "unknown";
    const key = `${options.rateLimitKey}:${session.userId}:${ip}`;

    const result = await enforceRateLimit(key, {
      max: options.maxRequests,
      windowSeconds: options.windowSeconds,
    });

    if (!result.allowed) {
      throw new ApiError({
        status: 429,
        title: "Too many requests",
        detail: `Retry after ${result.retryAfter}s`,
      });
    }
  }

  return session;
}

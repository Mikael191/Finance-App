import { env } from "@/lib/env";
import { redis } from "@/lib/redis";

type RateLimitOptions = {
  max?: number;
  windowSeconds?: number;
};

export async function enforceRateLimit(
  key: string,
  { max = env.RATE_LIMIT_MAX_REQUESTS, windowSeconds = env.RATE_LIMIT_WINDOW_SECONDS }: RateLimitOptions = {},
): Promise<{ allowed: boolean; remaining: number; retryAfter: number }> {
  const namespacedKey = `rl:${key}`;
  const count = await redis.incr(namespacedKey);

  if (count === 1) {
    await redis.expire(namespacedKey, windowSeconds);
  }

  const ttl = await redis.ttl(namespacedKey);
  const remaining = Math.max(0, max - count);

  return {
    allowed: count <= max,
    remaining,
    retryAfter: Math.max(0, ttl),
  };
}


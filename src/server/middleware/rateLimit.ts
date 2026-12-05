import { getEnv, type Env } from "@/server/config/env";

/**
 * Rate-limit abstraction.
 * Phase 2: in-process fixed-window limiter (per API instance).
 * Phase 3+: swap in a Redis/distributed limiter via the same interface so
 * instances behind a load balancer share limits.
 * NOTE: per-instance memory limits multiply by replica count until then.
 */

export type RatePolicyName = "publicRead" | "search" | "contact" | "auth" | "admin";

export type RateCheckResult = {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfterSec: number;
};

export interface RateLimiter {
  check(policy: RatePolicyName, key: string): RateCheckResult;
}

type Bucket = { count: number; resetAt: number };

export class MemoryRateLimiter implements RateLimiter {
  private buckets = new Map<string, Bucket>();

  check(policy: RatePolicyName, key: string): RateCheckResult {
    const { limit, windowMs } = policyConfig(getEnv())[policy];
    const now = Date.now();
    const bucketKey = `${policy}:${key}`;

    let bucket = this.buckets.get(bucketKey);
    if (!bucket || now >= bucket.resetAt) {
      bucket = { count: 0, resetAt: now + windowMs };
      this.buckets.set(bucketKey, bucket);
    }

    bucket.count++;
    const allowed = bucket.count <= limit;
    const retryAfterSec = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));

    // occasional cleanup to avoid unbounded keys
    if (this.buckets.size > 10_000) {
      for (const [k, b] of this.buckets) if (now >= b.resetAt) this.buckets.delete(k);
    }

    return {
      allowed,
      limit,
      remaining: Math.max(0, limit - bucket.count),
      retryAfterSec,
    };
  }
}

export function policyConfig(env: Env): Record<RatePolicyName, { limit: number; windowMs: number }> {
  return {
    publicRead: { limit: env.RATE_LIMIT_PUBLIC_READ_MAX, windowMs: env.RATE_LIMIT_PUBLIC_READ_WINDOW_MS },
    search: { limit: env.RATE_LIMIT_SEARCH_MAX, windowMs: env.RATE_LIMIT_SEARCH_WINDOW_MS },
    contact: { limit: env.RATE_LIMIT_CONTACT_MAX, windowMs: env.RATE_LIMIT_CONTACT_WINDOW_MS },
    // Phase 4: applied to POST /api/v1/auth/login. The limiter is keyed twice
    // (per client IP and per submitted email) so a single attacker rotating
    // accounts and a single account being sprayed are both throttled.
    auth: { limit: env.RATE_LIMIT_LOGIN_MAX, windowMs: env.RATE_LIMIT_LOGIN_WINDOW_MS },
    admin: { limit: env.RATE_LIMIT_ADMIN_MAX, windowMs: env.RATE_LIMIT_ADMIN_WINDOW_MS },
  };
}

let limiter: RateLimiter | null = null;

export function getRateLimiter(): RateLimiter {
  if (!limiter) limiter = new MemoryRateLimiter();
  return limiter;
}

/** Best-effort client identity for rate limiting (proxy-aware, never logged raw). */
export function clientKey(req: Request): string {
  return trustedClientIp(req) ?? "local";
}

/**
 * The LEFT-most X-Forwarded-For entry is attacker-controlled (a client can send
 * its own header and rotate it to dodge rate limits). Each trusted proxy appends
 * the address it saw, so we count from the RIGHT: TRUSTED_PROXY_HOPS (default 1)
 * is how many proxies sit in front of the app.
 */
export function trustedClientIp(req: Request): string | null {
  const real = req.headers.get("x-real-ip");
  if (real) return real.trim().slice(0, 64);
  const fwd = req.headers.get("x-forwarded-for");
  if (!fwd) return null;
  const parts = fwd.split(",").map((p) => p.trim()).filter(Boolean);
  if (parts.length === 0) return null;
  const hops = Math.max(1, Number(process.env.TRUSTED_PROXY_HOPS ?? "1") || 1);
  return parts[Math.max(0, parts.length - hops)]!.slice(0, 64);
}

import type { Context, Next } from "hono";

const map = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(maxPerMinute = 10) {
  return async (c: Context, next: Next) => {
    const ip = c.req.header("x-forwarded-for") ?? "unknown";
    const now = Date.now();
    const entry = map.get(ip);
    if (!entry || entry.resetAt < now) {
      map.set(ip, { count: 1, resetAt: now + 60_000 });
    } else {
      entry.count++;
      if (entry.count > maxPerMinute) {
        return c.json({ success: false, error: { code: "RATE_LIMIT", message: "Too many requests. Try again in a minute." } }, 429);
      }
    }
    await next();
  };
}

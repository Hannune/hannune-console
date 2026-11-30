/**
 * Per-instance in-memory throttle: at most one request per key within
 * windowMs. Good enough to stop accidental double-submits and basic abuse;
 * it resets whenever the serverless instance restarts, which is acceptable
 * here since Supabase's own auth rate limits are the real backstop.
 */
import "server-only";

const lastRequestAt = new Map<string, number>();

export function allowRequest(key: string, windowMs = 60_000): boolean {
  const now = Date.now();
  const last = lastRequestAt.get(key);
  if (last !== undefined && now - last < windowMs) return false;
  lastRequestAt.set(key, now);
  return true;
}

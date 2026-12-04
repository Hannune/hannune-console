/**
 * Validates a `next` query param so it can only point at a same-site path.
 * Rejects anything that isn't a path starting with a single "/" (blocks
 * protocol-relative URLs like "//evil.com" and absolute URLs).
 */
export function safeNext(next: string | string[] | undefined | null): string {
  const value = Array.isArray(next) ? next[0] : next;
  if (typeof value === "string" && value.startsWith("/") && !value.startsWith("//")) {
    return value;
  }
  return "/dashboard";
}

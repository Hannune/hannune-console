"use server";

import { sendAuthLink } from "@/lib/auth/send-auth-link";
import { allowRequest } from "@/lib/auth/rate-limit";

export type RequestMagicLinkResult = { fallback: true } | { fallback: false };

/**
 * Emails a magic sign-in link via the mail relay (not Supabase's default
 * SMTP). Silently no-ops for unregistered emails so the response never
 * reveals which addresses have an account.
 */
export async function requestMagicLink(email: string, next: string): Promise<RequestMagicLinkResult> {
  if (!allowRequest(`magiclink:${email}`)) {
    return { fallback: false };
  }

  const result = await sendAuthLink({ type: "magiclink", email, next });
  if (result === "fallback") return { fallback: true };
  return { fallback: false };
}

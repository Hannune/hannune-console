"use server";

import { sendAuthLink } from "@/lib/auth/send-auth-link";
import { allowRequest } from "@/lib/auth/rate-limit";

export type RequestPasswordResetResult = { fallback: true } | { fallback: false };

/**
 * Emails a password reset link via the mail relay (not Supabase's default
 * SMTP). Silently no-ops for unregistered emails so the response never
 * reveals which addresses have an account.
 */
export async function requestPasswordReset(email: string): Promise<RequestPasswordResetResult> {
  if (!allowRequest(`recovery:${email}`)) {
    return { fallback: false };
  }

  const result = await sendAuthLink({ type: "recovery", email, next: "/reset-password" });
  if (result === "fallback") return { fallback: true };
  return { fallback: false };
}

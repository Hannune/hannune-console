"use server";

import { notifyAdmin } from "@/lib/notify/admin";
import { sendAuthLink } from "@/lib/auth/send-auth-link";
import { allowRequest } from "@/lib/auth/rate-limit";

/** Fire-and-forget admin heads-up right after a signup request succeeds. */
export async function notifySignup(email: string): Promise<void> {
  await notifyAdmin("Hannune Console: new signup", `${email} signed up.`);
}

export type RequestSignupResult =
  | { fallback: true }
  | { fallback: false; ok: true }
  | { fallback: false; ok: false; message: string };

/**
 * Creates the user and emails the confirmation link ourselves via the mail
 * relay (so it isn't capped by Supabase's default 2-messages/hour SMTP, and
 * works across devices). Falls back to the caller doing a normal client-side
 * signUp() when the relay isn't configured, so this never breaks signups.
 */
export async function requestSignupLink(
  email: string,
  password: string,
  next: string,
): Promise<RequestSignupResult> {
  if (!allowRequest(`signup:${email}`)) {
    return { fallback: false, ok: true };
  }

  const result = await sendAuthLink({ type: "signup", email, password, next });
  if (result === "fallback") return { fallback: true };
  if (result === "sent") {
    notifySignup(email).catch(() => {});
    return { fallback: false, ok: true };
  }
  return {
    fallback: false,
    ok: false,
    message: "Could not create your account. That email may already be registered.",
  };
}

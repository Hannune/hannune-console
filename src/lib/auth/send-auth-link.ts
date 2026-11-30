/**
 * Sends signup/magic-link/recovery emails ourselves through the mail relay
 * instead of relying on Supabase's built-in SMTP (2 messages/hour default,
 * no SLA). admin.generateLink() creates the token but never emails anyone —
 * see https://supabase.com/docs/reference/javascript/auth-admin-generatelink
 * ("Generates email links and OTPs to be sent via a custom email provider").
 * The resulting token_hash is verified by /auth/confirm on whatever device
 * the user opens the mail on, so this also fixes the cross-device PKCE
 * failure (https://supabase.com/docs/guides/auth/server-side/email-based-auth-with-pkce-flow-for-ssr).
 */
import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendMailViaRelay, mailRelayConfigured } from "@/lib/notify/mail-relay";

type LinkType = "signup" | "magiclink" | "recovery";

async function accountExists(email: string): Promise<boolean> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("accounts")
    .select("id")
    .eq("email", email)
    .limit(1)
    .maybeSingle();
  return !!data;
}

function siteUrl(): string {
  return process.env.NEXT_PUBLIC_SITE_URL || "https://app.hannune.ai";
}

function buildConfirmUrl(tokenHash: string, type: LinkType, next: string): string {
  const confirmType = type === "signup" ? "signup" : type === "recovery" ? "recovery" : "magiclink";
  const url = new URL("/auth/confirm", siteUrl());
  url.searchParams.set("token_hash", tokenHash);
  url.searchParams.set("type", confirmType);
  url.searchParams.set("next", next);
  return url.toString();
}

const SUBJECTS: Record<LinkType, string> = {
  signup: "Confirm your Hannune account",
  magiclink: "Your Hannune sign-in link",
  recovery: "Reset your Hannune password",
};

function body(type: LinkType, link: string): string {
  const expiry = "This link expires in 1 hour.";
  if (type === "signup") {
    return `Welcome to Hannune. Confirm your account by opening this link:\n\n${link}\n\n${expiry}\n\nIf you didn't create this account, you can ignore this email.`;
  }
  if (type === "recovery") {
    return `We received a request to reset your Hannune password. Open this link to set a new password:\n\n${link}\n\n${expiry}\n\nIf you didn't request this, you can ignore this email.`;
  }
  return `Sign in to Hannune by opening this link:\n\n${link}\n\n${expiry}\n\nIf you didn't request this, you can ignore this email.`;
}

/**
 * Returns "sent" (relay email on the way), "fallback" (relay not configured,
 * caller should use Supabase's own send), or "skipped" (silently did nothing
 * — e.g. magiclink/recovery for an email with no account, to avoid leaking
 * which emails are registered).
 */
export type SendAuthLinkResult = "sent" | "fallback" | "skipped" | "error";

export async function sendAuthLink(params: {
  type: LinkType;
  email: string;
  password?: string;
  next: string;
}): Promise<SendAuthLinkResult> {
  if (!mailRelayConfigured()) return "fallback";

  if (params.type !== "signup") {
    const exists = await accountExists(params.email);
    if (!exists) return "skipped";
  }

  const admin = createAdminClient();
  const { data, error } =
    params.type === "signup"
      ? await admin.auth.admin.generateLink({
          type: "signup",
          email: params.email,
          password: params.password!,
        })
      : await admin.auth.admin.generateLink({
          type: params.type,
          email: params.email,
        });

  if (error || !data?.properties?.hashed_token) {
    console.error(`sendAuthLink generateLink error (${params.type})`, error);
    return "error";
  }

  const link = buildConfirmUrl(data.properties.hashed_token, params.type, params.next);
  const ok = await sendMailViaRelay({
    to: params.email,
    subject: SUBJECTS[params.type],
    text: body(params.type, link),
  });
  return ok ? "sent" : "error";
}

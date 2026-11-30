/**
 * Auth callback: exchanges the email-confirmation / OAuth code for a session,
 * then redirects to `next` (default /dashboard). Runs server-side so the
 * session cookie is set on the response.
 */
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { notifySignup } from "@/app/signup/actions";

/** True right after a brand-new account is created via OAuth (e.g. "Continue
 * with Google"): the user has exactly one identity and the account is only
 * seconds old. Password/email signups already notify from the signup form,
 * so this only covers the OAuth-first-time case. */
function isFreshOAuthSignup(user: { created_at: string; identities?: unknown[] }): boolean {
  const ageMs = Date.now() - new Date(user.created_at).getTime();
  return (user.identities?.length ?? 0) <= 1 && ageMs >= 0 && ageMs < 2 * 60 * 1000;
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") || "/dashboard";

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const user = data.session?.user;
      if (user?.email && isFreshOAuthSignup(user)) {
        notifySignup(user.email).catch(() => {});
      }
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
}

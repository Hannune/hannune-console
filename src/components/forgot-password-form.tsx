"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { requestPasswordReset } from "@/app/forgot-password/actions";
import { MAIL_DELIVERY_NOTICE } from "@/lib/auth/mail-notice";

export default function ForgotPasswordForm() {
  const searchParams = useSearchParams();
  const next = searchParams.get("next") || "/dashboard";

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const linkResult = await requestPasswordReset(email);
    if (!linkResult.fallback) {
      setSent(true);
      setLoading(false);
      return;
    }

    const supabase = createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent("/reset-password")}`,
    });
    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }
    setSent(true);
    setLoading(false);
  }

  return (
    <div className="mx-auto w-full max-w-sm">
      <h1 className="text-2xl font-semibold tracking-tight">Reset password</h1>
      <p className="mt-2 text-sm text-gray-500">
        We&apos;ll email you a link to set a new password.
      </p>

      {sent ? (
        <div className="mt-8">
          <p className="text-sm text-green-700">
            Check your inbox for a password reset link.
          </p>
          <p className="mt-1 text-sm text-gray-500">{MAIL_DELIVERY_NOTICE}</p>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="mt-8 space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-medium">
              Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-md border border-olive/25 px-3 py-2 text-sm outline-none focus:border-olive"
            />
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-md bg-olive px-3 py-2 text-sm font-medium text-cream hover:bg-olive-hover disabled:opacity-50"
          >
            {loading ? "Please wait…" : "Send reset link"}
          </button>
        </form>
      )}

      <p className="mt-6 text-sm text-gray-500">
        <Link href={`/login?next=${encodeURIComponent(next)}`} className="font-medium text-olive underline">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}

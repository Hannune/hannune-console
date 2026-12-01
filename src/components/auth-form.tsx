"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { notifySignup, requestSignupLink } from "@/app/signup/actions";
import { requestMagicLink } from "@/app/login/actions";
import { MAIL_DELIVERY_NOTICE } from "@/lib/auth/mail-notice";

type Mode = "login" | "signup";

export default function AuthForm({
  mode,
  googleEnabled = false,
}: {
  mode: Mode;
  googleEnabled?: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") || "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  // /auth/callback 이 이메일 확인 실패 시 ?error=auth_callback_failed 를 달고 여기로 돌려보낸다.
  const [error, setError] = useState<string | null>(
    searchParams.get("error") === "auth_callback_failed"
      ? "That confirmation or magic link is invalid or has expired. Please sign in again or request a new link."
      : null,
  );
  const [notice, setNotice] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setNotice(null);

    const supabase = createClient();

    if (mode === "signup") {
      const utmData: Record<string, string> = {};
      for (const key of ["utm_source", "utm_medium", "utm_campaign"] as const) {
        const value = searchParams.get(key);
        if (value !== null && value.length > 0 && value.length <= 200) utmData[key] = value;
      }
      // 가입 메일은 기본적으로 우리 중계(mail-relay)로 보낸다. 중계가 설정 안 돼
      // 있을 때만(로컬/일부 환경) Supabase 기본 발송으로 돌아간다.
      const linkResult = await requestSignupLink(email, password, next);
      if (!linkResult.fallback) {
        if (!linkResult.ok) {
          setError(linkResult.message);
          setLoading(false);
          return;
        }
        setNotice("Check your inbox for a confirmation link.");
        setLoading(false);
        return;
      }

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
          data: utmData,
        },
      });
      if (error) {
        setError(error.message);
        setLoading(false);
        return;
      }
      notifySignup(email).catch(() => {});
      // Supabase Auth 에서 "Confirm email" OFF 면 가입 즉시 session 생성 → 바로 dashboard.
      // ON 이면 session 없음 → 사용자가 메일 confirm link 클릭 → /auth/callback → dashboard.
      if (data.session) {
        router.push(next);
        router.refresh();
        return;
      }
      setNotice(
        "Check your inbox for a confirmation link.",
      );
      setLoading(false);
      return;
    }

    // login: 비번
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }
    router.push(next);
    router.refresh();
  }

  async function onMagicLink() {
    if (!email) {
      setError("Enter your email first.");
      return;
    }
    setLoading(true);
    setError(null);
    setNotice(null);

    const linkResult = await requestMagicLink(email, next);
    if (!linkResult.fallback) {
      setNotice("Magic link sent. Check your inbox.");
      setLoading(false);
      return;
    }

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
        shouldCreateUser: false,
      },
    });
    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }
    setNotice(
      "Magic link sent. Check your inbox.",
    );
    setLoading(false);
  }

  async function onGoogleSignIn() {
    setLoading(true);
    setError(null);
    setNotice(null);

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
      },
    });
    if (error) {
      setError(error.message);
      setLoading(false);
    }
    // on success the browser navigates to Google, so no further state change here.
  }

  const isSignup = mode === "signup";

  return (
    <div className="mx-auto w-full max-w-sm">
      <h1 className="text-2xl font-semibold tracking-tight">
        {isSignup ? "Create your account" : "Sign in"}
      </h1>
      <p className="mt-2 text-sm text-gray-500">
        {isSignup
          ? "Works with every Hannune API."
          : "Welcome back."}
      </p>

      {googleEnabled && (
        <button
          type="button"
          onClick={onGoogleSignIn}
          disabled={loading}
          className="mt-8 flex w-full items-center justify-center gap-2 rounded-md border border-olive/25 px-3 py-2 text-sm font-medium hover:bg-olive/5 disabled:opacity-50"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.3h6.47c-.28 1.5-1.13 2.77-2.4 3.62v3.01h3.86c2.26-2.08 3.56-5.15 3.56-8.66z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.86-3.01c-1.07.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.12-6.73-4.96H1.26v3.1C3.22 21.3 7.26 24 12 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.27 14.27A7.17 7.17 0 0 1 4.9 12c0-.79.14-1.56.37-2.27V6.63H1.26A11.96 11.96 0 0 0 0 12c0 1.93.46 3.76 1.26 5.37l4.01-3.1z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.26 0 3.22 2.7 1.26 6.63l4.01 3.1c.95-2.84 3.6-4.98 6.73-4.98z"
            />
          </svg>
          Continue with Google
        </button>
      )}

      {googleEnabled && (
        <div className="my-4 flex items-center gap-3 text-xs text-gray-400">
          <div className="h-px flex-1 bg-olive/15" />
          or
          <div className="h-px flex-1 bg-olive/15" />
        </div>
      )}

      <form onSubmit={onSubmit} className={googleEnabled ? "space-y-4" : "mt-8 space-y-4"}>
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
        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="password" className="block text-sm font-medium">
              Password
            </label>
            {!isSignup && (
              <Link
                href={`/forgot-password?next=${encodeURIComponent(next)}`}
                className="text-sm font-medium text-olive underline"
              >
                Forgot password?
              </Link>
            )}
          </div>
          <input
            id="password"
            type="password"
            autoComplete={isSignup ? "new-password" : "current-password"}
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-md border border-olive/25 px-3 py-2 text-sm outline-none focus:border-olive"
          />
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}
        {notice && (
          <div>
            <p className="text-sm text-green-700">{notice}</p>
            <p className="mt-1 text-sm text-gray-500">{MAIL_DELIVERY_NOTICE}</p>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-md bg-olive px-3 py-2 text-sm font-medium text-cream hover:bg-olive-hover disabled:opacity-50"
        >
          {loading
            ? "Please wait…"
            : isSignup
              ? "Create account"
              : "Sign in"}
        </button>
      </form>

      {!isSignup && (
        <button
          type="button"
          onClick={onMagicLink}
          disabled={loading}
          className="mt-3 w-full rounded-md border border-olive/25 px-3 py-2 text-sm font-medium text-olive hover:bg-olive/5 disabled:opacity-50"
        >
          Sign in with magic link
        </button>
      )}

      <p className="mt-6 text-sm text-gray-500">
        {isSignup ? (
          <>
            Already have an account?{" "}
            <Link href={`/login?next=${encodeURIComponent(next)}`} className="font-medium text-olive underline">
              Sign in
            </Link>
          </>
        ) : (
          <>
            Don&apos;t have an account?{" "}
            <Link
              href={`/signup?next=${encodeURIComponent(next)}`}
              className="font-medium text-olive underline"
            >
              Create one
            </Link>
          </>
        )}
      </p>
    </div>
  );
}

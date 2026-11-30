"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { notifySignup, requestSignupLink } from "@/app/signup/actions";
import { requestMagicLink } from "@/app/login/actions";

type Mode = "login" | "signup";

export default function AuthForm({ mode }: { mode: Mode }) {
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
        {notice && <p className="text-sm text-green-700">{notice}</p>}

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

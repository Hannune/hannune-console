import { Suspense } from "react";
import AuthForm from "@/components/auth-form";
import { isGoogleAuthEnabled } from "@/lib/supabase/auth-settings";

export const metadata = { title: "Sign in | Hannune Console" };

export default async function LoginPage() {
  const googleEnabled = await isGoogleAuthEnabled();
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 items-center justify-center px-6 py-16">
      <Suspense fallback={null}>
        <AuthForm mode="login" googleEnabled={googleEnabled} />
      </Suspense>
    </main>
  );
}

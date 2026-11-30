import { Suspense } from "react";
import AuthForm from "@/components/auth-form";
import { isGoogleAuthEnabled } from "@/lib/supabase/auth-settings";

export const metadata = { title: "Create account | Hannune Console" };

export default async function SignupPage() {
  const googleEnabled = await isGoogleAuthEnabled();
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 items-center justify-center px-6 py-16">
      <Suspense fallback={null}>
        <AuthForm mode="signup" googleEnabled={googleEnabled} />
      </Suspense>
    </main>
  );
}

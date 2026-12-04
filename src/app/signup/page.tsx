import { Suspense } from "react";
import { redirect } from "next/navigation";
import AuthForm from "@/components/auth-form";
import { isGoogleAuthEnabled } from "@/lib/supabase/auth-settings";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/auth/safe-next";

export const metadata = { title: "Create account | Hannune Console" };

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const query = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) redirect(safeNext(query.next));

  const googleEnabled = await isGoogleAuthEnabled();
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 items-center justify-center px-6 py-16">
      <Suspense fallback={null}>
        <AuthForm mode="signup" googleEnabled={googleEnabled} />
      </Suspense>
    </main>
  );
}

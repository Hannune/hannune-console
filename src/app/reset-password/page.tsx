import { Suspense } from "react";
import ResetPasswordForm from "@/components/reset-password-form";

export const metadata = { title: "Set a new password | Hannune Console" };

export default function ResetPasswordPage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 items-center justify-center px-6 py-16">
      <Suspense fallback={null}>
        <ResetPasswordForm />
      </Suspense>
    </main>
  );
}

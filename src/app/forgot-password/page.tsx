import { Suspense } from "react";
import ForgotPasswordForm from "@/components/forgot-password-form";

export const metadata = { title: "Reset password | Hannune Console" };

export default function ForgotPasswordPage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 items-center justify-center px-6 py-16">
      <Suspense fallback={null}>
        <ForgotPasswordForm />
      </Suspense>
    </main>
  );
}

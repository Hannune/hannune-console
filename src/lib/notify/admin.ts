/**
 * Best-effort admin email notification via the mail relay. Never throws — a
 * failed notification must not block signup, checkout, or webhook processing.
 */
import "server-only";
import { sendMailViaRelay } from "@/lib/notify/mail-relay";

export async function notifyAdmin(subject: string, body: string): Promise<void> {
  const to = process.env.ADMIN_NOTIFY_EMAIL;
  if (!to) {
    console.error(`notifyAdmin skipped (missing ADMIN_NOTIFY_EMAIL): ${subject}`);
    return;
  }
  try {
    const ok = await sendMailViaRelay({ to, subject, text: body });
    if (!ok) {
      console.error(`notifyAdmin failed: ${subject}`);
    }
  } catch (err) {
    console.error(`notifyAdmin error: ${subject}`, err);
  }
}

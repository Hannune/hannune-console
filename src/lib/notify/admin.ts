/**
 * Best-effort admin email notification via Resend. Never throws — a failed
 * notification must not block signup, checkout, or webhook processing.
 */
import "server-only";

export async function notifyAdmin(subject: string, body: string): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.ADMIN_NOTIFY_EMAIL;
  const from = process.env.MAIL_FROM;
  if (!apiKey || !to || !from) {
    console.error(`notifyAdmin skipped (missing RESEND_API_KEY/ADMIN_NOTIFY_EMAIL/MAIL_FROM): ${subject}`);
    return;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to, subject, text: body }),
    });
    if (!res.ok) {
      console.error(`notifyAdmin failed (${res.status}): ${subject}`);
    }
  } catch (err) {
    console.error(`notifyAdmin error: ${subject}`, err);
  }
}

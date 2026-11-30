/**
 * Sends mail through the Apps Script relay (hannune-mail-relay, runs under
 * hannune.tech@gmail.com). The relay answers a POST with a 302 to a
 * script.googleusercontent.com echo URL; fetch's default redirect: "follow"
 * turns that into a GET automatically, so the JSON result lands in the final
 * response body with no extra handling needed.
 */
import "server-only";

export function mailRelayConfigured(): boolean {
  return Boolean(process.env.MAIL_RELAY_URL && process.env.MAIL_RELAY_TOKEN);
}

export async function sendMailViaRelay(params: {
  to: string;
  subject: string;
  text: string;
  fromName?: string;
}): Promise<boolean> {
  const url = process.env.MAIL_RELAY_URL;
  const token = process.env.MAIL_RELAY_TOKEN;
  if (!url || !token) return false;

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        token,
        to: params.to,
        subject: params.subject,
        text: params.text,
        fromName: params.fromName ?? "Hannune",
      }),
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { ok?: boolean };
    return data.ok === true;
  } catch (err) {
    console.error("sendMailViaRelay error", err);
    return false;
  }
}

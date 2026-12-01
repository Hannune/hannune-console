/**
 * Sends mail through the Apps Script relay (hannune-mail-relay-admin, runs under
 * admin@hannune.ai). MAIL_FROM or a per-call from address selects an allowed
 * Gmail alias. The relay answers a POST with a 302 to a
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
  from?: string;
}): Promise<boolean> {
  const url = process.env.MAIL_RELAY_URL;
  const token = process.env.MAIL_RELAY_TOKEN;
  if (!url || !token) return false;
  const from = params.from ?? process.env.MAIL_FROM;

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
        ...(from ? { from } : {}),
      }),
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (data.ok === false && data.error === "alias_not_allowed") {
      console.error("sendMailViaRelay alias_not_allowed");
      return false;
    }
    return data.ok === true;
  } catch (err) {
    console.error("sendMailViaRelay error", err);
    return false;
  }
}

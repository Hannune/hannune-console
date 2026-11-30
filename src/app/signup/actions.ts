"use server";

import { notifyAdmin } from "@/lib/notify/admin";

/** Fire-and-forget admin heads-up right after a signup request succeeds. */
export async function notifySignup(email: string): Promise<void> {
  await notifyAdmin("Hannune Console: new signup", `${email} signed up.`);
}

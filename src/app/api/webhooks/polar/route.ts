/**
 * Polar webhook receiver. Verifies the signature (via POLAR_WEBHOOK_SECRET)
 * and syncs subscription state to Supabase.
 *
 * Activate tier on: subscription.created / .active / .uncanceled
 * Schedule cancel (keep tier until period end) on: subscription.canceled
 * Drop to free on: subscription.revoked / order.refunded (full refund)
 */
import { Webhooks } from "@polar-sh/nextjs";
import {
  grantSubscription,
  revokeSubscription,
  markCanceled,
  refundSubscription,
} from "@/lib/polar/sync";
import { notifyAdmin } from "@/lib/notify/admin";

function describe(data: Record<string, unknown>): string {
  const id = (data as { id?: string }).id ?? "unknown";
  const customer = (data as { customer?: { email?: string } }).customer?.email ?? "unknown";
  return `subscription ${id}, customer ${customer}`;
}

export const POST = Webhooks({
  webhookSecret: process.env.POLAR_WEBHOOK_SECRET!,
  onSubscriptionCreated: async (p) => {
    const data = p.data as unknown as Record<string, unknown>;
    await grantSubscription(data);
    notifyAdmin("Hannune Console: new paid subscription", describe(data)).catch(() => {});
  },
  onSubscriptionActive: async (p) => grantSubscription(p.data as unknown as Record<string, unknown>),
  onSubscriptionUncanceled: async (p) => grantSubscription(p.data as unknown as Record<string, unknown>),
  onSubscriptionUpdated: async (p) => {
    // catch-all: re-grant if active, drop if revoked
    const status = (p.data as { status?: string }).status;
    if (status === "active") await grantSubscription(p.data as unknown as Record<string, unknown>);
    else if (status === "revoked") await revokeSubscription(p.data as unknown as Record<string, unknown>);
  },
  onSubscriptionCanceled: async (p) => {
    const data = p.data as unknown as Record<string, unknown>;
    await markCanceled(data);
    notifyAdmin("Hannune Console: subscription canceled", describe(data)).catch(() => {});
  },
  onSubscriptionRevoked: async (p) => revokeSubscription(p.data as unknown as Record<string, unknown>),
  onOrderRefunded: async (p) => refundSubscription(p.data as unknown as Record<string, unknown>),
});

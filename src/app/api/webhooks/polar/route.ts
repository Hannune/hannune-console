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

export const POST = Webhooks({
  webhookSecret: process.env.POLAR_WEBHOOK_SECRET!,
  onSubscriptionCreated: async (p) => grantSubscription(p.data as unknown as Record<string, unknown>),
  onSubscriptionActive: async (p) => grantSubscription(p.data as unknown as Record<string, unknown>),
  onSubscriptionUncanceled: async (p) => grantSubscription(p.data as unknown as Record<string, unknown>),
  onSubscriptionUpdated: async (p) => {
    // catch-all: re-grant if active, drop if revoked
    const status = (p.data as { status?: string }).status;
    if (status === "active") await grantSubscription(p.data as unknown as Record<string, unknown>);
    else if (status === "revoked") await revokeSubscription(p.data as unknown as Record<string, unknown>);
  },
  onSubscriptionCanceled: async (p) => markCanceled(p.data as unknown as Record<string, unknown>),
  onSubscriptionRevoked: async (p) => revokeSubscription(p.data as unknown as Record<string, unknown>),
  onOrderRefunded: async (p) => refundSubscription(p.data as unknown as Record<string, unknown>),
});

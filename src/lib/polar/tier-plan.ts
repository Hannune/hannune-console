/** Pure payload parsing and tier transition plans for Polar webhooks. */
export type SubscriptionFields = {
  subscriptionId?: string;
  status?: string;
  productId?: string;
  polarCustomerId?: string;
  externalId?: string;
  periodEnd: string | null;
};
export type ServiceTier = { service: string; tier: string };
export type GrantPlan = {
  accountId: string; service: string; tier: string;
  subscriptionId: string | null; polarCustomerId: string | null;
  periodEnd: string | null;
};
export type RevokePlan = {
  accountId: string; service: string | null; subscriptionId: string | null;
};

/** Return a string only when the payload value is a string. */
function stringValue(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

/** Read a nested object without trusting the webhook payload shape. */
function objectValue(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown> : {};
}

/** Normalize Polar subscription fields from either naming convention. */
export function pickSubscription(sub: Record<string, unknown>): SubscriptionFields {
  const customer = objectValue(sub.customer);
  const end = sub.currentPeriodEnd ?? sub.current_period_end;
  return {
    subscriptionId: stringValue(sub.id),
    status: stringValue(sub.status),
    productId: stringValue(sub.productId ?? sub.product_id),
    polarCustomerId: stringValue(sub.customerId ?? sub.customer_id ?? customer.id),
    externalId: stringValue(sub.customerExternalId ?? sub.customer_external_id ?? customer.externalId ?? customer.external_id),
    periodEnd: end instanceof Date ? end.toISOString() : stringValue(end) ?? null,
  };
}

/** Plan a paid tier grant for a recognized product and account. */
export function planGrant(sub: Record<string, unknown>, resolveTier: (productId: string) => ServiceTier | undefined): GrantPlan | null {
  const fields = pickSubscription(sub);
  if (!fields.externalId || !fields.productId) return null;
  const mapping = resolveTier(fields.productId);
  if (!mapping) return null;
  return { accountId: fields.externalId, ...mapping, subscriptionId: fields.subscriptionId ?? null,
    polarCustomerId: fields.polarCustomerId ?? null, periodEnd: fields.periodEnd };
}

/** Plan a downgrade; an unknown product leaves service lookup to the caller. */
export function planRevoke(sub: Record<string, unknown>, resolveTier: (productId: string) => ServiceTier | undefined): RevokePlan | null {
  const fields = pickSubscription(sub);
  if (!fields.externalId) return null;
  return { accountId: fields.externalId,
    service: fields.productId ? resolveTier(fields.productId)?.service ?? null : null,
    subscriptionId: fields.subscriptionId ?? null };
}

/** Return true only for a positive, fully refunded order total. */
export function isFullRefund(order: Record<string, unknown>): boolean {
  const refunded = order.refundedAmount ?? order.refunded_amount;
  const total = order.totalAmount ?? order.total_amount;
  return typeof refunded === "number" && typeof total === "number" &&
    Number.isFinite(refunded) && Number.isFinite(total) && total > 0 && refunded >= total;
}

/** Plan immediate access removal for a fully refunded subscription order. */
export function planRefund(order: Record<string, unknown>, resolveTier: (productId: string) => ServiceTier | undefined): RevokePlan | null {
  if (!isFullRefund(order)) return null;
  const subscriptionId = stringValue(order.subscriptionId ?? order.subscription_id);
  if (!subscriptionId) return null;
  const customer = objectValue(order.customer);
  const accountId = stringValue(order.customerExternalId ?? order.customer_external_id ?? customer.externalId ?? customer.external_id);
  if (!accountId) return null;
  const product = objectValue(order.product);
  const productId = stringValue(order.productId ?? order.product_id ?? product.id);
  return { accountId, service: productId ? resolveTier(productId)?.service ?? null : null, subscriptionId };
}

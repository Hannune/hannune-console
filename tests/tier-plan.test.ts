import test from "node:test";
import assert from "node:assert/strict";
import { planGrant, planRevoke, planRefund, isFullRefund, pickSubscription } from "../src/lib/polar/tier-plan";

const resolveTier = (id: string) => id === "prod_starter" ? { service: "entity-resolution", tier: "starter" } : undefined;

test("pickSubscription reads camelCase", () => {
  assert.deepEqual(pickSubscription({ id: "sub", status: "active", productId: "prod_starter", customerId: "cus", customerExternalId: "acct", currentPeriodEnd: "2026-12-01" }),
    { subscriptionId: "sub", status: "active", productId: "prod_starter", polarCustomerId: "cus", externalId: "acct", periodEnd: "2026-12-01" });
});
test("pickSubscription reads snake_case", () => {
  const result = pickSubscription({ product_id: "prod_starter", customer_id: "cus", current_period_end: "2026-12-01", customer: { external_id: "acct" } });
  assert.equal(result.productId, "prod_starter");
  assert.equal(result.polarCustomerId, "cus");
  assert.equal(result.externalId, "acct");
  assert.equal(result.periodEnd, "2026-12-01");
});
test("pickSubscription reads customer.externalId", () => {
  assert.equal(pickSubscription({ customer: { externalId: "acct" } }).externalId, "acct");
});
test("pickSubscription serializes Date", () => {
  assert.equal(pickSubscription({ currentPeriodEnd: new Date("2026-12-01T00:00:00Z") }).periodEnd, "2026-12-01T00:00:00.000Z");
});
test("planGrant builds service tier", () => {
  assert.deepEqual(planGrant({ id: "sub", productId: "prod_starter", customerExternalId: "acct" }, resolveTier),
    { accountId: "acct", service: "entity-resolution", tier: "starter", subscriptionId: "sub", polarCustomerId: null, periodEnd: null });
});
test("planGrant requires account", () => {
  assert.equal(planGrant({ productId: "prod_starter" }, resolveTier), null);
});
test("planGrant requires known product", () => {
  assert.equal(planGrant({ productId: "unknown", customerExternalId: "acct" }, resolveTier), null);
});
test("planRevoke resolves service", () => {
  assert.deepEqual(planRevoke({ id: "sub", productId: "prod_starter", customerExternalId: "acct" }, resolveTier),
    { accountId: "acct", service: "entity-resolution", subscriptionId: "sub" });
});
test("planRevoke keeps subscription when product missing", () => {
  assert.deepEqual(planRevoke({ id: "sub", customerExternalId: "acct" }, resolveTier),
    { accountId: "acct", service: null, subscriptionId: "sub" });
});
test("isFullRefund distinguishes full, partial and missing amounts", () => {
  assert.equal(isFullRefund({ refundedAmount: 100, totalAmount: 100 }), true);
  assert.equal(isFullRefund({ refunded_amount: 50, total_amount: 100 }), false);
  assert.equal(isFullRefund({ totalAmount: 100 }), false);
});
test("planRefund handles a full subscription refund", () => {
  assert.deepEqual(planRefund({ refundedAmount: 100, totalAmount: 100, subscriptionId: "sub", customerExternalId: "acct", product: { id: "prod_starter" } }, resolveTier),
    { accountId: "acct", service: "entity-resolution", subscriptionId: "sub" });
});
test("planRefund ignores partial refunds", () => {
  assert.equal(planRefund({ refundedAmount: 50, totalAmount: 100, subscriptionId: "sub", customerExternalId: "acct" }, resolveTier), null);
});
test("planRefund ignores orders without subscriptions", () => {
  assert.equal(planRefund({ refundedAmount: 100, totalAmount: 100, customerExternalId: "acct" }, resolveTier), null);
});

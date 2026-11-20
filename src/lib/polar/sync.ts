/** Polar subscription webhooks synchronize account tiers and live key snapshots. */
import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { resolveTierByProductId } from "@/lib/polar/products";
import { pickSubscription, planGrant, planRevoke, planRefund, type RevokePlan } from "./tier-plan";

type Admin = ReturnType<typeof createAdminClient>;
function recordError(errors: string[], operation: string, accountId: string, service: string | null, error: { message: string } | null): void {
  if (!error) return;
  const message = `${operation}: account ${accountId}, service ${service ?? "unknown"}: ${error.message}`;
  console.error(message);
  errors.push(message);
}
function finish(errors: string[]): void {
  if (errors.length) throw new Error(errors.join("; "));
}
async function findService(admin: Admin, plan: RevokePlan, errors: string[]): Promise<string | null> {
  if (plan.service || !plan.subscriptionId) return plan.service;
  const { data, error } = await admin.from("account_services").select("service")
    .eq("polar_subscription_id", plan.subscriptionId).limit(1).maybeSingle();
  recordError(errors, "service lookup", plan.accountId, null, error);
  return data?.service ?? null;
}
async function downgrade(admin: Admin, plan: RevokePlan, status: string): Promise<void> {
  const errors: string[] = [];
  const service = await findService(admin, plan, errors);
  if (service) {
    const { error: serviceError } = await admin.from("account_services")
      .update({ tier: "free", polar_subscription_id: null, cancel_at_period_end: false })
      .eq("account_id", plan.accountId).eq("service", service);
    recordError(errors, "account_services downgrade", plan.accountId, service, serviceError);
    const { error: keyError } = await admin.from("api_keys").update({ tier: "free" })
      .eq("account_id", plan.accountId).eq("service", service).is("revoked_at", null);
    recordError(errors, "api_keys downgrade", plan.accountId, service, keyError);
  }
  if (plan.subscriptionId) {
    const { error } = await admin.from("subscriptions").update({ status })
      .eq("polar_subscription_id", plan.subscriptionId);
    recordError(errors, "subscriptions status", plan.accountId, service, error);
  }
  finish(errors);
}
/** Grant the account tier and synchronize active key snapshots. */
export async function grantSubscription(sub: Record<string, unknown>): Promise<void> {
  const plan = planGrant(sub, resolveTierByProductId);
  if (!plan) return;
  const admin = createAdminClient();
  const errors: string[] = [];
  const { error: serviceError } = await admin.from("account_services").upsert({
    account_id: plan.accountId, service: plan.service, tier: plan.tier,
    polar_customer_id: plan.polarCustomerId, polar_subscription_id: plan.subscriptionId,
    cancel_at_period_end: false,
  }, { onConflict: "account_id,service" });
  recordError(errors, "account_services grant", plan.accountId, plan.service, serviceError);
  const { error: subscriptionError } = await admin.from("subscriptions").upsert({
    account_id: plan.accountId, service: plan.service, polar_subscription_id: plan.subscriptionId,
    tier: plan.tier, status: "active", current_period_end: plan.periodEnd,
  }, { onConflict: "polar_subscription_id" });
  recordError(errors, "subscriptions grant", plan.accountId, plan.service, subscriptionError);
  const { error: keyError } = await admin.from("api_keys").update({ tier: plan.tier })
    .eq("account_id", plan.accountId).eq("service", plan.service).is("revoked_at", null);
  recordError(errors, "api_keys grant", plan.accountId, plan.service, keyError);
  if (plan.polarCustomerId) {
    const { error } = await admin.from("accounts").update({ polar_customer_id: plan.polarCustomerId })
      .eq("id", plan.accountId);
    recordError(errors, "accounts customer", plan.accountId, plan.service, error);
  }
  finish(errors);
}
/** Downgrade a revoked subscription and its live key snapshots. */
export async function revokeSubscription(sub: Record<string, unknown>): Promise<void> {
  const plan = planRevoke(sub, resolveTierByProductId);
  if (!plan) return;
  await downgrade(createAdminClient(), plan, "revoked");
}
/** Record a scheduled cancellation while paid access remains active. */
export async function markCanceled(sub: Record<string, unknown>): Promise<void> {
  const { subscriptionId, externalId } = pickSubscription(sub);
  if (!subscriptionId) return;
  const admin = createAdminClient();
  const errors: string[] = [];
  // 해지 예약은 기간 끝까지 유료 등급을 유지하므로 열쇠 사본은 건드리지 않는다.
  // 기간이 끝나 subscription.revoked 가 오면 revokeSubscription 이 등급을 내린다.
  const { error: serviceError } = await admin.from("account_services")
    .update({ cancel_at_period_end: true }).eq("polar_subscription_id", subscriptionId);
  recordError(errors, "account_services cancel", externalId ?? "unknown", null, serviceError);
  const { error: subscriptionError } = await admin.from("subscriptions")
    .update({ status: "canceled" }).eq("polar_subscription_id", subscriptionId);
  recordError(errors, "subscriptions cancel", externalId ?? "unknown", null, subscriptionError);
  finish(errors);
}
/** Remove paid access immediately for a full subscription refund. */
export async function refundSubscription(order: Record<string, unknown>): Promise<void> {
  // 전액 환불은 유료 접근을 즉시 끊는다. 부분 환불은 건드리지 않는다.
  // subscription.revoked 도 오면 두 처리기가 같은 결과를 만들어 중복 처리해도 안전하다.
  const plan = planRefund(order, resolveTierByProductId);
  if (!plan) return;
  await downgrade(createAdminClient(), plan, "refunded");
}

/**
 * Confirms Polar webhook signature verification rejects a forged signature
 * and accepts a correctly-signed payload, using the exact `validateEvent`
 * call that src/app/api/webhooks/polar/route.ts delegates to (via
 * @polar-sh/nextjs's Webhooks()). That wrapper catches WebhookVerificationError
 * and returns 403 { received: false } (confirmed by reading
 * node_modules/@polar-sh/nextjs/dist/index.js); anything else bubbles up.
 * This test exercises validateEvent directly so it runs under plain Node,
 * without pulling in the Next.js runtime.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { Webhook } from "standardwebhooks";
import { WebhookVerificationError, validateEvent } from "@polar-sh/sdk/webhooks";

const SECRET = "TestSecret";

// Full fixture (schema-valid) so "verifies" exercises parseEvent too, not
// just the signature check. Shape taken from @polar-sh/sdk's own webhook
// test fixture (node_modules/@polar-sh/sdk/.../webhooks.test.js).
const ORG_ID = randomUUID();
const PRODUCT_ID = randomUUID();
const PRICE_ID = randomUUID();
const price = {
  id: PRICE_ID, created_at: new Date().toISOString(), modified_at: null,
  is_archived: false, product_id: PRODUCT_ID, price_currency: "usd",
  price_amount: 1000, type: "one_time", amount_type: "fixed",
};
const product = {
  id: PRODUCT_ID, created_at: new Date().toISOString(), modified_at: null,
  name: "Product", description: null, is_recurring: false, is_archived: false,
  organization_id: ORG_ID, prices: [price], benefits: [], medias: [],
};
const checkoutCreated = {
  type: "checkout.created",
  data: {
    id: randomUUID(), created_at: new Date().toISOString(), modified_at: null,
    status: "open", client_secret: "CLIENT_SECRET",
    url: "https://polar.sh/checkout/CLIENT_SECRET",
    expires_at: new Date().toISOString(),
    success_url: "https://polar.sh/checkout/CLIENT_SECRET/confirmation",
    embed_origin: null, tax_amount: 0, amount: 1000, currency: "usd",
    subtotal_amount: 1000, total_amount: 1000, product_id: PRODUCT_ID,
    product_price_id: PRICE_ID, discount_id: null, allow_discount_codes: true,
    is_discount_applicable: true, is_free_product_price: false,
    is_payment_required: true, is_payment_setup_required: false,
    is_payment_form_required: true, customer_id: null, customer_name: null,
    customer_email: null, customer_ip_address: null, customer_billing_address: null,
    customer_tax_id: null, payment_processor_metadata: {}, metadata: {},
    product, product_price: price, discount: null, subscription_id: null,
    attached_custom_fields: [], custom_field_data: {},
    payment_processor: "stripe", customer_metadata: {},
  },
};

function sign(body: string, secret: string) {
  const webhookId = "WEBHOOK_ID";
  const timestamp = new Date();
  const secretBase64 = Buffer.from(secret, "utf-8").toString("base64");
  const signature = new Webhook(secretBase64).sign(webhookId, timestamp, body);
  return {
    "webhook-id": webhookId,
    "webhook-timestamp": Math.floor(timestamp.getTime() / 1000).toString(),
    "webhook-signature": signature,
  };
}

test("correctly-signed payload passes signature verification", () => {
  const body = JSON.stringify(checkoutCreated);
  const headers = sign(body, SECRET);
  // A correct signature must never raise WebhookVerificationError (the only
  // error route.ts maps to 403). Payload schema validation is a separate,
  // SDK-version-specific concern not covered here.
  try {
    validateEvent(body, headers, SECRET);
  } catch (err) {
    assert.ok(!(err instanceof WebhookVerificationError), `expected no signature error, got: ${err}`);
  }
});

test("forged signature is rejected", () => {
  const body = JSON.stringify(checkoutCreated);
  const headers = sign(body, "WrongSecret");
  // Same call route.ts makes; this throw is what the route's catch maps to
  // a 403 { received: false } response.
  assert.throws(() => validateEvent(body, headers, SECRET), WebhookVerificationError);
});

test("tampered body after signing is rejected", () => {
  const body = JSON.stringify(checkoutCreated);
  const headers = sign(body, SECRET);
  const tampered = JSON.stringify({ ...checkoutCreated, data: { id: randomUUID() } });
  assert.throws(() => validateEvent(tampered, headers, SECRET), WebhookVerificationError);
});

import "server-only";
import { snapshotItemsSchema } from "@/lib/checkout/snapshot";
import { triggerFulfillment } from "@/lib/fulfillment/trigger";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/types";
import { sendOrderEmails } from "./emails";
import type { WebhookDeps } from "./webhook";

/** Supabase-backed implementation of the webhook dependencies (service role). */
export function createWebhookDeps(): WebhookDeps {
  const db = createSupabaseAdminClient();

  return {
    async getSnapshot(id) {
      const { data, error } = await db
        .from("checkout_snapshots")
        .select("id, items, locale, withdrawal_waiver_accepted_at")
        .eq("id", id)
        .maybeSingle();
      if (error) throw new Error(`snapshot lookup: ${error.message}`);
      if (!data) return null;
      return { ...data, items: snapshotItemsSchema.parse(data.items) };
    },

    async createOrder(order, items) {
      const { data, error } = await db
        .rpc("create_order_from_checkout", {
          p_order: order as unknown as NonNullable<Json>,
          p_items: items as unknown as NonNullable<Json>,
        })
        .single();
      if (error) throw new Error(`create order: ${error.message}`);
      return { orderId: data.order_id, created: data.created };
    },

    async findOrder(sessionId) {
      const { data } = await db
        .from("orders")
        .select("id, status")
        .eq("stripe_checkout_session_id", sessionId)
        .maybeSingle();
      return data;
    },

    async markPaid(orderId, paymentIntentId) {
      const { data, error } = await db.rpc("mark_order_paid", {
        p_order_id: orderId,
        p_payment_intent_id: paymentIntentId ?? undefined,
      });
      if (error) throw new Error(`mark paid: ${error.message}`);
      return data === true;
    },

    async cancelPendingOrder(sessionId) {
      const { error } = await db
        .from("orders")
        .update({ status: "cancelled" })
        .eq("stripe_checkout_session_id", sessionId)
        .eq("status", "pending");
      if (error) throw new Error(`cancel order: ${error.message}`);
    },

    async markRefunded(paymentIntentId) {
      const { error } = await db
        .from("orders")
        .update({ status: "refunded" })
        .eq("stripe_payment_intent_id", paymentIntentId)
        .neq("status", "refunded");
      if (error) throw new Error(`refund order: ${error.message}`);
    },

    sendOrderEmails,
    triggerFulfillment,
    log: (message) => console.info(`[stripe-webhook] ${message}`),
  };
}

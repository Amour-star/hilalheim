import type Stripe from "stripe";
import { buildOrderFromCheckout, type CheckoutSnapshot, type NewOrder, type NewOrderItem } from "./from-checkout";

/** Database and side effects used by the webhook, injected so the flow can be unit tested. */
export type WebhookDeps = {
  getSnapshot(id: string): Promise<CheckoutSnapshot | null>;
  createOrder(order: NewOrder, items: NewOrderItem[]): Promise<{ orderId: string; created: boolean }>;
  findOrder(sessionId: string): Promise<{ id: string; status: string } | null>;
  markPaid(orderId: string, paymentIntentId: string | null): Promise<boolean>;
  cancelPendingOrder(sessionId: string): Promise<void>;
  markRefunded(paymentIntentId: string): Promise<void>;
  /** Idempotent: sends the confirmation + admin notification at most once per order. */
  sendOrderEmails(orderId: string): Promise<void>;
  /** Idempotent: hands paid items to their fulfilment provider. */
  triggerFulfillment(orderId: string): Promise<void>;
  log?: (message: string) => void;
};

export type WebhookOutcome =
  "ignored" | "order_created" | "order_exists" | "order_paid" | "order_cancelled" | "order_refunded";

const paymentIntentId = (session: Stripe.Checkout.Session) =>
  typeof session.payment_intent === "string" ? session.payment_intent : (session.payment_intent?.id ?? null);

async function ensureOrder(session: Stripe.Checkout.Session, deps: WebhookDeps) {
  const snapshotId = session.metadata?.snapshot_id ?? session.client_reference_id;
  if (!snapshotId) throw new Error(`Checkout session ${session.id} has no snapshot id`);
  const snapshot = await deps.getSnapshot(snapshotId);
  // Missing snapshot = we cannot know what was bought. Fail loudly so Stripe retries and alerts.
  if (!snapshot) throw new Error(`Checkout snapshot ${snapshotId} not found for ${session.id}`);
  const { order, items } = buildOrderFromCheckout(session, snapshot);
  return deps.createOrder(order, items);
}

async function completePaidOrder(orderId: string, session: Stripe.Checkout.Session, deps: WebhookDeps) {
  const newlyPaid = await deps.markPaid(orderId, paymentIntentId(session));
  // Both side effects are idempotent, so they also run on redelivery after a partial failure.
  await deps.sendOrderEmails(orderId);
  await deps.triggerFulfillment(orderId);
  return newlyPaid;
}

/**
 * Handles one verified Stripe event. Safe to call any number of times for the same event:
 * orders are keyed on the Checkout Session id, payment marking and emails are idempotent.
 * Throws on errors that a Stripe retry could fix.
 */
export async function handleStripeEvent(event: Stripe.Event, deps: WebhookDeps): Promise<WebhookOutcome> {
  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object;
      if (session.mode !== "payment") return "ignored";
      const { orderId, created } = await ensureOrder(session, deps);
      // Delayed methods (e.g. SEPA) complete with payment_status "unpaid" and are paid later.
      if (session.payment_status === "paid" || session.payment_status === "no_payment_required") {
        await completePaidOrder(orderId, session, deps);
        return created ? "order_created" : "order_exists";
      }
      return created ? "order_created" : "order_exists";
    }

    case "checkout.session.async_payment_succeeded": {
      const session = event.data.object;
      const { orderId } = await ensureOrder(session, deps);
      await completePaidOrder(orderId, session, deps);
      return "order_paid";
    }

    case "checkout.session.async_payment_failed": {
      await deps.cancelPendingOrder(event.data.object.id);
      return "order_cancelled";
    }

    case "charge.refunded": {
      const charge = event.data.object;
      const intent = typeof charge.payment_intent === "string" ? charge.payment_intent : charge.payment_intent?.id;
      // Only a full refund changes the order status; partial refunds stay visible in Stripe.
      if (!intent || !charge.refunded) return "ignored";
      await deps.markRefunded(intent);
      return "order_refunded";
    }

    default:
      deps.log?.(`ignored Stripe event ${event.type}`);
      return "ignored";
  }
}

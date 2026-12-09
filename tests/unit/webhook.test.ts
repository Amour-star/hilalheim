import { beforeEach, describe, expect, it } from "vitest";
import type { NewOrder, NewOrderItem } from "@/lib/orders/from-checkout";
import { handleStripeEvent, type WebhookDeps } from "@/lib/orders/webhook";
import { completedSession, snapshot, stripeEvent } from "../fixtures/checkout";

type FakeOrder = NewOrder & {
  id: string;
  status: string;
  items: NewOrderItem[];
  emailSent: boolean;
  fulfilled: number;
};

/** In-memory version of the database functions with the same idempotency guarantees. */
function fakeDeps() {
  const orders = new Map<string, FakeOrder>();
  const emails: string[] = [];
  let stockDecrements = 0;
  const deps: WebhookDeps = {
    getSnapshot: async (id) => (id === snapshot.id ? snapshot : null),
    createOrder: async (order, items) => {
      const existing = orders.get(order.stripe_checkout_session_id);
      if (existing) return { orderId: existing.id, created: false };
      const id = `order-${orders.size + 1}`;
      orders.set(order.stripe_checkout_session_id, {
        ...order,
        id,
        status: "pending",
        items,
        emailSent: false,
        fulfilled: 0,
      });
      return { orderId: id, created: true };
    },
    findOrder: async (sessionId) => orders.get(sessionId) ?? null,
    markPaid: async (orderId) => {
      const order = [...orders.values()].find((o) => o.id === orderId)!;
      if (order.status !== "pending") return false;
      order.status = "paid";
      stockDecrements++;
      return true;
    },
    cancelPendingOrder: async (sessionId) => {
      const order = orders.get(sessionId);
      if (order?.status === "pending") order.status = "cancelled";
    },
    markRefunded: async (paymentIntentId) => {
      for (const order of orders.values())
        if (order.stripe_payment_intent_id === paymentIntentId) order.status = "refunded";
    },
    sendOrderEmails: async (orderId) => {
      const order = [...orders.values()].find((o) => o.id === orderId)!;
      if (order.status !== "paid" || order.emailSent) return;
      order.emailSent = true;
      emails.push(order.email);
    },
    triggerFulfillment: async (orderId) => {
      [...orders.values()].find((o) => o.id === orderId)!.fulfilled++;
    },
  };
  return { deps, orders, emails, stockDecrements: () => stockDecrements };
}

describe("Stripe webhook", () => {
  let fake: ReturnType<typeof fakeDeps>;
  beforeEach(() => {
    fake = fakeDeps();
  });

  it("creates one paid order and sends one confirmation, even when Stripe delivers twice", async () => {
    const event = stripeEvent("checkout.session.completed", completedSession());
    expect(await handleStripeEvent(event, fake.deps)).toBe("order_created");
    expect(await handleStripeEvent(event, fake.deps)).toBe("order_exists");

    expect(fake.orders.size).toBe(1);
    const order = [...fake.orders.values()][0];
    expect(order.status).toBe("paid");
    expect(order.items).toHaveLength(2);
    expect(fake.emails).toEqual(["kundin@example.com"]);
    expect(fake.stockDecrements()).toBe(1);
  });

  it("delayed payment: pending first, paid and confirmed on async success", async () => {
    const pending = completedSession({ payment_status: "unpaid" });
    await handleStripeEvent(stripeEvent("checkout.session.completed", pending), fake.deps);
    const order = [...fake.orders.values()][0];
    expect(order.status).toBe("pending");
    expect(fake.emails).toEqual([]);

    const succeeded = stripeEvent("checkout.session.async_payment_succeeded", completedSession());
    expect(await handleStripeEvent(succeeded, fake.deps)).toBe("order_paid");
    await handleStripeEvent(succeeded, fake.deps);
    expect(order.status).toBe("paid");
    expect(fake.emails).toHaveLength(1);
    expect(fake.stockDecrements()).toBe(1);
  });

  it("async success before the completed event still creates the order", async () => {
    await handleStripeEvent(stripeEvent("checkout.session.async_payment_succeeded", completedSession()), fake.deps);
    await handleStripeEvent(
      stripeEvent("checkout.session.completed", completedSession({ payment_status: "unpaid" })),
      fake.deps,
    );
    expect(fake.orders.size).toBe(1);
    expect([...fake.orders.values()][0].status).toBe("paid");
  });

  it("failed delayed payment cancels the pending order", async () => {
    await handleStripeEvent(
      stripeEvent("checkout.session.completed", completedSession({ payment_status: "unpaid" })),
      fake.deps,
    );
    expect(
      await handleStripeEvent(stripeEvent("checkout.session.async_payment_failed", completedSession()), fake.deps),
    ).toBe("order_cancelled");
    expect([...fake.orders.values()][0].status).toBe("cancelled");
    expect(fake.emails).toEqual([]);
  });

  it("full refunds mark the order refunded, partial refunds are ignored", async () => {
    await handleStripeEvent(stripeEvent("checkout.session.completed", completedSession()), fake.deps);
    const partial = { object: "charge", payment_intent: "pi_test_123", refunded: false, amount_refunded: 100 };
    expect(await handleStripeEvent(stripeEvent("charge.refunded", partial), fake.deps)).toBe("ignored");
    expect([...fake.orders.values()][0].status).toBe("paid");

    const full = { ...partial, refunded: true, amount_refunded: 6060 };
    expect(await handleStripeEvent(stripeEvent("charge.refunded", full), fake.deps)).toBe("order_refunded");
    expect([...fake.orders.values()][0].status).toBe("refunded");
  });

  it("fails loudly (so Stripe retries) when the cart snapshot is missing", async () => {
    const session = completedSession({ metadata: { snapshot_id: "missing" }, client_reference_id: null });
    await expect(handleStripeEvent(stripeEvent("checkout.session.completed", session), fake.deps)).rejects.toThrow();
    expect(fake.orders.size).toBe(0);
  });

  it("ignores unrelated events", async () => {
    expect(await handleStripeEvent(stripeEvent("customer.created", {}), fake.deps)).toBe("ignored");
  });
});

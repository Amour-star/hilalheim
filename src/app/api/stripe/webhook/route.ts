import type Stripe from "stripe";
import { serverEnv } from "@/lib/env.server";
import { createWebhookDeps } from "@/lib/orders/store";
import { handleStripeEvent } from "@/lib/orders/webhook";
import { getStripe } from "@/lib/stripe/server";

/**
 * Stripe webhook. The raw body is verified against STRIPE_WEBHOOK_SECRET before anything is read.
 * Returns 500 for errors a retry could fix (Stripe retries for up to 3 days).
 */
export async function POST(request: Request) {
  const secret = serverEnv().STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    console.error("[stripe-webhook] STRIPE_WEBHOOK_SECRET is not set");
    return new Response("Webhook not configured", { status: 500 });
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) return new Response("Missing signature", { status: 400 });

  const payload = await request.text();
  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(payload, signature, secret);
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }

  try {
    const outcome = await handleStripeEvent(event, createWebhookDeps());
    return Response.json({ received: true, outcome });
  } catch (error) {
    console.error(`[stripe-webhook] ${event.type} ${event.id} failed`, error instanceof Error ? error.message : error);
    return new Response("Webhook handler failed", { status: 500 });
  }
}

import "server-only";
import { createElement } from "react";
import { AdminNewOrderEmail, adminNewOrderSubject } from "@/emails/admin-new-order";
import { OrderConfirmationEmail, orderConfirmationSubject } from "@/emails/order-confirmation";
import type { OrderEmailData } from "@/emails/types";
import { isLocale, type Locale } from "@/i18n/config";
import { sendEmail } from "@/lib/email/send";
import { getShopInfo } from "@/lib/email/shop";
import { publicEnv } from "@/lib/env";
import { tr } from "@/lib/i18n-text";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type AddressJson = {
  name?: string | null;
  line1?: string | null;
  line2?: string | null;
  postal_code?: string | null;
  city?: string | null;
  country?: string | null;
} | null;

/** Everything the order emails show, loaded from the order and its item snapshots. */
export async function loadOrderEmailData(
  orderId: string,
): Promise<{ data: OrderEmailData; adminEmail: string | null }> {
  const db = createSupabaseAdminClient();
  const { data: order, error } = await db
    .from("orders")
    .select(
      `order_number, email, customer_name, phone, currency, locale, subtotal_cents, shipping_cents, discount_cents,
       tax_cents, total_cents, vat_mode, vat_rate, shipping_address, has_stock_conflict,
       items:order_items ( title_snapshot, variant_snapshot, unit_price_cents, quantity, personalization, fulfillment_provider, created_at )`,
    )
    .eq("id", orderId)
    .single();
  if (error) throw new Error(`order ${orderId}: ${error.message}`);

  const locale: Locale = isLocale(order.locale) ? order.locale : "de";
  const { shop, adminEmail } = await getShopInfo(locale);
  const address = order.shipping_address as AddressJson;

  const data: OrderEmailData = {
    locale,
    orderNumber: order.order_number,
    email: order.email,
    customerName: order.customer_name,
    phone: order.phone,
    currency: order.currency,
    items: [...order.items]
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map((item) => {
        const variant = (item.variant_snapshot ?? {}) as {
          sku?: string;
          name?: unknown;
          delivery_time_text?: unknown;
          personalization_labels?: Record<string, unknown> | null;
        };
        const values = (item.personalization ?? {}) as Record<string, string>;
        return {
          title: tr(item.title_snapshot, locale),
          variant: tr(variant.name, locale),
          sku: variant.sku ?? "",
          quantity: item.quantity,
          unitPriceCents: item.unit_price_cents,
          totalCents: item.unit_price_cents * item.quantity,
          deliveryTime: tr(variant.delivery_time_text, locale),
          personalization: Object.entries(values).map(([key, value]) => ({
            label: tr(variant.personalization_labels?.[key], locale) || key,
            value,
          })),
          fulfillmentProvider: item.fulfillment_provider === "gelato" ? "gelato" : "self",
        };
      }),
    subtotalCents: order.subtotal_cents,
    shippingCents: order.shipping_cents,
    discountCents: order.discount_cents,
    totalCents: order.total_cents,
    vatMode: order.vat_mode === "kleinunternehmer" ? "kleinunternehmer" : "regular",
    vatRate: Number(order.vat_rate),
    vatCents: order.tax_cents,
    shippingAddress: address
      ? {
          name: address.name ?? null,
          line1: address.line1 ?? null,
          line2: address.line2 ?? null,
          postalCode: address.postal_code ?? null,
          city: address.city ?? null,
          country: address.country ?? null,
        }
      : null,
    hasStockConflict: order.has_stock_conflict,
    shop,
    adminOrderUrl: `${publicEnv().NEXT_PUBLIC_SITE_URL.replace(/\/$/, "")}/admin/bestellungen/${orderId}`,
  };
  return { data, adminEmail };
}

/**
 * Order confirmation to the customer + notification to the shop owner, at most once per order:
 * `confirmation_email_sent_at` is claimed atomically before sending and released on failure.
 */
export async function sendOrderEmails(orderId: string): Promise<void> {
  const db = createSupabaseAdminClient();
  const { data: claimed, error } = await db
    .from("orders")
    .update({ confirmation_email_sent_at: new Date().toISOString() })
    .eq("id", orderId)
    .eq("status", "paid")
    .is("confirmation_email_sent_at", null)
    .select("id");
  if (error) throw new Error(`claim confirmation email: ${error.message}`);
  if (!claimed || claimed.length === 0) return; // already sent, or not paid

  try {
    const { data, adminEmail } = await loadOrderEmailData(orderId);
    const customer = await sendEmail({
      tag: "order-confirmation",
      to: data.email,
      replyTo: data.shop.contactEmail ?? undefined,
      subject: orderConfirmationSubject(data),
      react: createElement(OrderConfirmationEmail, { data }),
    });
    if (!customer.ok) throw new Error("order confirmation could not be sent");

    if (adminEmail) {
      // The owner's notification must never block or repeat the customer's confirmation.
      await sendEmail({
        tag: "admin-new-order",
        to: adminEmail,
        replyTo: data.email,
        subject: adminNewOrderSubject(data),
        react: createElement(AdminNewOrderEmail, { data }),
      }).catch((e) => console.error("admin order email failed", e));
    }
  } catch (e) {
    await db.from("orders").update({ confirmation_email_sent_at: null }).eq("id", orderId);
    // Emails are not worth a Stripe retry of the whole event; the admin can resend (milestone 5).
    console.error(`order emails for ${orderId} failed`, e instanceof Error ? e.message : e);
  }
}

import "server-only";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export type OrderStatusSummary = { orderNumber: string; status: string };

/**
 * Minimal order status for the checkout success page. The Checkout Session id is an
 * unguessable token only the paying customer receives (in the success URL), and only the
 * order number and status are returned – no personal data.
 */
export async function getOrderStatusBySession(sessionId: string): Promise<OrderStatusSummary | null> {
  if (!/^cs_(test|live)_[A-Za-z0-9]{10,200}$/.test(sessionId)) return null;
  const { data } = await createSupabaseAdminClient()
    .from("orders")
    .select("order_number, status")
    .eq("stripe_checkout_session_id", sessionId)
    .maybeSingle();
  return data ? { orderNumber: data.order_number, status: data.status } : null;
}

import "server-only";
import type { ShopInfo } from "@/emails/layout";
import type { Locale } from "@/i18n/config";
import { absoluteUrl } from "@/lib/seo";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

/** Shop details for email headers and footers, plus the internal order notification address. */
export async function getShopInfo(locale: Locale) {
  const { data, error } = await createSupabaseAdminClient()
    .from("settings")
    .select("shop_name, contact_email, order_email_bcc")
    .eq("id", 1)
    .single();
  if (error) throw new Error(`settings: ${error.message}`);
  const shop: ShopInfo & { withdrawalUrl: string } = {
    name: data.shop_name,
    siteUrl: absoluteUrl("/", locale),
    contactEmail: data.contact_email,
    impressumUrl: absoluteUrl("/impressum", locale),
    privacyUrl: absoluteUrl("/datenschutz", locale),
    withdrawalUrl: absoluteUrl("/widerruf", locale),
  };
  return { shop, adminEmail: data.order_email_bcc };
}

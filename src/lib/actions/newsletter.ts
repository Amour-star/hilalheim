"use server";

import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";
import { createElement } from "react";
import { NewsletterConfirmationEmail, newsletterConfirmationSubject } from "@/emails/newsletter-confirmation";
import { isLocale, type Locale } from "@/i18n/config";
import { sendEmail } from "@/lib/email/send";
import { getShopInfo } from "@/lib/email/shop";
import { absoluteUrl } from "@/lib/seo";
import { getClientIp, rateLimit } from "@/lib/rate-limit";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export type NewsletterState = { status: "idle" | "success" | "invalid" | "rateLimited" | "error" };

const inputSchema = z.object({
  email: z
    .email()
    .max(254)
    .transform((v) => v.trim().toLowerCase()),
  locale: z.string().refine(isLocale).catch("de"),
  source: z.string().max(40).catch("website"),
  // Honeypot: real visitors leave this empty.
  website: z.string().max(0).optional().or(z.literal("")),
});

/** Newsletter sign-up with double opt-in. The response never reveals whether an address exists. */
export async function subscribeNewsletter(_prev: NewsletterState, formData: FormData): Promise<NewsletterState> {
  const parsed = inputSchema.safeParse({
    email: formData.get("email"),
    locale: formData.get("locale"),
    source: formData.get("source"),
    website: formData.get("website") ?? "",
  });
  if (!parsed.success) {
    // A filled honeypot looks like success to bots.
    return parsed.error.issues.some((i) => i.path[0] === "website") ? { status: "success" } : { status: "invalid" };
  }

  const ip = await getClientIp();
  if (!(await rateLimit(`newsletter:${ip}`, 5, 60 * 60))) return { status: "rateLimited" };

  const { email, locale, source } = parsed.data;
  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const supabase = createSupabaseAdminClient();
  const sentAt = new Date().toISOString();

  const { data: existing, error: readError } = await supabase
    .from("newsletter_subscribers")
    .select("id, confirmed_at, unsubscribed_at")
    .ilike("email", email)
    .maybeSingle();
  if (readError) return { status: "error" };

  if (existing?.confirmed_at && !existing.unsubscribed_at) return { status: "success" };

  const { error } = existing
    ? await supabase
        .from("newsletter_subscribers")
        .update({
          locale,
          source,
          confirm_token_hash: tokenHash,
          confirm_sent_at: sentAt,
          confirmed_at: null,
          unsubscribed_at: null,
        })
        .eq("id", existing.id)
    : await supabase
        .from("newsletter_subscribers")
        .insert({ email, locale, source, confirm_token_hash: tokenHash, confirm_sent_at: sentAt });
  if (error) return { status: "error" };

  const typedLocale = locale as Locale;
  const { shop } = await getShopInfo(typedLocale);
  const confirmUrl = `${absoluteUrl("/newsletter/bestaetigen", typedLocale)}?token=${token}`;
  const data = { locale: typedLocale, confirmUrl, shop };
  const sent = await sendEmail({
    tag: "newsletter-confirmation",
    to: email,
    subject: newsletterConfirmationSubject(data),
    react: createElement(NewsletterConfirmationEmail, { data }),
  });
  if (!sent.ok) return { status: "error" };

  return { status: "success" };
}

export type NewsletterConfirmState = { status: "idle" | "confirmed" | "invalid" };

const CONFIRM_TOKEN_MAX_AGE_DAYS = 7;

/**
 * Confirms a double opt-in token. Triggered by a button on the confirmation page (not by the
 * link itself), so mail scanners that open links cannot subscribe anyone.
 */
export async function confirmNewsletter(
  _prev: NewsletterConfirmState,
  formData: FormData,
): Promise<NewsletterConfirmState> {
  const token = z.string().min(20).max(100).safeParse(formData.get("token"));
  if (!token.success) return { status: "invalid" };

  const ip = await getClientIp();
  if (!(await rateLimit(`newsletter-confirm:${ip}`, 20, 60 * 60))) return { status: "invalid" };

  const tokenHash = createHash("sha256").update(token.data).digest("hex");
  const minSentAt = new Date(Date.now() - CONFIRM_TOKEN_MAX_AGE_DAYS * 24 * 60 * 60 * 1000).toISOString();
  const { data, error } = await createSupabaseAdminClient()
    .from("newsletter_subscribers")
    .update({ confirmed_at: new Date().toISOString(), confirm_token_hash: null })
    .eq("confirm_token_hash", tokenHash)
    .gte("confirm_sent_at", minSentAt)
    .is("unsubscribed_at", null)
    .select("id");
  if (error || !data || data.length === 0) return { status: "invalid" };
  return { status: "confirmed" };
}

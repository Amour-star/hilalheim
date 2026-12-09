import { Button, Text } from "react-email";
import type { Locale } from "@/i18n/config";
import { emailTranslator } from "./i18n";
import { EmailLayout, Multiline, colors, text, type ShopInfo } from "./layout";

export type NewsletterEmailData = { locale: Locale; confirmUrl: string; shop: ShopInfo };

export function newsletterConfirmationSubject(data: NewsletterEmailData) {
  return emailTranslator(data.locale)("newsletterConfirmation.subject", { shopName: data.shop.name });
}

export function NewsletterConfirmationEmail({ data }: { data: NewsletterEmailData }) {
  const t = emailTranslator(data.locale);
  return (
    <EmailLayout
      locale={data.locale}
      preview={t("newsletterConfirmation.preview")}
      shop={data.shop}
      footerLabels={{ legal: t("common.legal"), privacy: t("common.privacy") }}
    >
      <Text style={text.h1}>{t("newsletterConfirmation.title")}</Text>
      <Text style={text.p}>{t("newsletterConfirmation.intro", { shopName: data.shop.name })}</Text>
      <Button
        href={data.confirmUrl}
        style={{
          backgroundColor: colors.gold,
          color: colors.night,
          padding: "12px 20px",
          borderRadius: 8,
          fontWeight: 600,
        }}
      >
        {t("newsletterConfirmation.button")}
      </Button>
      <Text style={{ ...text.small, marginTop: 24 }}>{t("newsletterConfirmation.ignore")}</Text>
      <Multiline value={t("common.signature", { shopName: data.shop.name })} style={{ marginTop: 16 }} />
    </EmailLayout>
  );
}

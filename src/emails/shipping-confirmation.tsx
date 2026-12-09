import { Button, Text } from "react-email";
import type { Locale } from "@/i18n/config";
import { emailTranslator } from "./i18n";
import { EmailLayout, Multiline, colors, text, type ShopInfo } from "./layout";

export type ShippingEmailData = {
  locale: Locale;
  orderNumber: string;
  customerName: string | null;
  carrier: string;
  trackingNumber: string;
  trackingUrl: string | null;
  shop: ShopInfo;
};

export function shippingConfirmationSubject(data: ShippingEmailData) {
  return emailTranslator(data.locale)("shippingConfirmation.subject", { orderNumber: data.orderNumber });
}

export function ShippingConfirmationEmail({ data }: { data: ShippingEmailData }) {
  const t = emailTranslator(data.locale);
  return (
    <EmailLayout
      locale={data.locale}
      preview={t("shippingConfirmation.preview")}
      shop={data.shop}
      footerLabels={{ legal: t("common.legal"), privacy: t("common.privacy") }}
    >
      <Text style={text.h1}>{t("shippingConfirmation.title")}</Text>
      <Text style={text.p}>
        {data.customerName ? t("common.greeting", { name: data.customerName }) : t("common.greetingNoName")}
      </Text>
      <Text style={text.p}>
        {t("shippingConfirmation.intro", { orderNumber: data.orderNumber, carrier: data.carrier })}
      </Text>
      <Text style={text.p}>
        <span dir="ltr">{t("shippingConfirmation.tracking", { trackingNumber: data.trackingNumber })}</span>
      </Text>
      {data.trackingUrl && (
        <Button
          href={data.trackingUrl}
          style={{
            backgroundColor: colors.gold,
            color: colors.night,
            padding: "12px 20px",
            borderRadius: 8,
            fontWeight: 600,
          }}
        >
          {t("shippingConfirmation.trackButton")}
        </Button>
      )}
      {data.shop.contactEmail && (
        <Text style={{ ...text.small, marginTop: 24 }}>{t("common.questions", { email: data.shop.contactEmail })}</Text>
      )}
      <Multiline value={t("common.signature", { shopName: data.shop.name })} style={{ marginTop: 16 }} />
    </EmailLayout>
  );
}

/** Public tracking page for the carriers we use (DHL for now). */
export function trackingUrl(carrier: string | null, trackingNumber: string): string | null {
  const number = encodeURIComponent(trackingNumber.trim());
  switch ((carrier ?? "").toLowerCase()) {
    case "dhl":
      return `https://www.dhl.de/de/privatkunden/pakete-empfangen/verfolgen.html?piececode=${number}`;
    case "dpd":
      return `https://tracking.dpd.de/status/de_DE/parcel/${number}`;
    case "hermes":
      return `https://www.myhermes.de/empfangen/sendungsverfolgung/sendungsinformation#${number}`;
    default:
      return null;
  }
}

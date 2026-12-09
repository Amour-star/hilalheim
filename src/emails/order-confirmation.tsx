import { Column, Hr, Row, Section, Text } from "react-email";
import { formatPrice } from "@/lib/money";
import { emailTranslator } from "./i18n";
import { EmailLayout, Multiline, colors, text } from "./layout";
import type { EmailAddress, OrderEmailData } from "./types";

export function formatAddress(address: EmailAddress | null): string {
  if (!address) return "";
  return [
    address.name,
    address.line1,
    address.line2,
    [address.postalCode, address.city].filter(Boolean).join(" "),
    address.country,
  ]
    .filter(Boolean)
    .join("\n");
}

const isArabic = (value: string) => /\p{Script=Arabic}/u.test(value);

export function orderConfirmationSubject(data: OrderEmailData) {
  return emailTranslator(data.locale)("orderConfirmation.subject", {
    orderNumber: data.orderNumber,
    shopName: data.shop.name,
  });
}

export function OrderConfirmationEmail({ data }: { data: OrderEmailData }) {
  const t = emailTranslator(data.locale);
  const price = (cents: number) => formatPrice(cents, data.locale, data.currency);
  const rtl = data.locale === "ar";
  const end = rtl ? "left" : "right";
  const hasPersonalized = data.items.some((i) => i.personalization.length > 0);

  const totals: [string, string, boolean?][] = [
    [t("orderConfirmation.subtotal"), price(data.subtotalCents)],
    [
      t("orderConfirmation.shipping"),
      data.shippingCents === 0 ? t("orderConfirmation.shippingFree") : price(data.shippingCents),
    ],
    ...(data.discountCents > 0
      ? ([[t("orderConfirmation.discount"), `−${price(data.discountCents)}`]] as [string, string][])
      : []),
    [t("orderConfirmation.total"), price(data.totalCents), true],
  ];

  return (
    <EmailLayout
      locale={data.locale}
      preview={t("orderConfirmation.preview", { orderNumber: data.orderNumber })}
      shop={data.shop}
      footerLabels={{ legal: t("common.legal"), privacy: t("common.privacy") }}
    >
      <Text style={text.h1}>{t("orderConfirmation.title")}</Text>
      <Text style={text.p}>
        {data.customerName ? t("common.greeting", { name: data.customerName }) : t("common.greetingNoName")}
      </Text>
      <Text style={text.p}>{t("orderConfirmation.intro", { orderNumber: data.orderNumber })}</Text>

      <Text style={{ ...text.label, marginTop: 24 }}>{t("orderConfirmation.items")}</Text>
      {data.items.map((item, i) => (
        <Section key={i} style={{ borderTop: `1px solid ${colors.sand}`, padding: "12px 0" }}>
          <Row>
            <Column>
              <Text style={{ ...text.p, margin: 0, fontWeight: 600 }}>{item.title}</Text>
              <Text style={{ ...text.small, margin: 0 }}>
                {item.variant} · {t("orderConfirmation.quantity")}: {item.quantity}
              </Text>
              {item.personalization.map((p) => (
                <Text key={p.label} style={{ ...text.small, margin: 0 }}>
                  {p.label}:{" "}
                  <span dir={isArabic(p.value) ? "rtl" : "ltr"} style={{ color: colors.night, fontWeight: 600 }}>
                    {p.value}
                  </span>
                </Text>
              ))}
              {item.deliveryTime && (
                <Text style={{ ...text.small, margin: 0 }}>
                  {t("orderConfirmation.deliveryTime", { time: item.deliveryTime })}
                </Text>
              )}
            </Column>
            <Column style={{ width: 110, textAlign: end, verticalAlign: "top" }}>
              <Text style={{ ...text.p, margin: 0 }}>{price(item.totalCents)}</Text>
            </Column>
          </Row>
        </Section>
      ))}

      <Section style={{ borderTop: `1px solid ${colors.sand}`, paddingTop: 12 }}>
        {totals.map(([label, value, strong]) => (
          <Row key={label}>
            <Column>
              <Text style={{ ...text.p, margin: "2px 0", fontWeight: strong ? 700 : 400 }}>{label}</Text>
            </Column>
            <Column style={{ width: 140, textAlign: end }}>
              <Text style={{ ...text.p, margin: "2px 0", fontWeight: strong ? 700 : 400 }}>{value}</Text>
            </Column>
          </Row>
        ))}
        <Text style={{ ...text.small, marginTop: 8 }}>
          {data.vatMode === "kleinunternehmer"
            ? t("orderConfirmation.kleinunternehmer")
            : `${t("orderConfirmation.vatIncluded", { rate: String(data.vatRate) })}: ${price(data.vatCents)}`}
        </Text>
      </Section>

      {data.shippingAddress && (
        <>
          <Text style={{ ...text.label, marginTop: 24 }}>{t("orderConfirmation.shippingAddress")}</Text>
          <Multiline value={formatAddress(data.shippingAddress)} />
        </>
      )}

      <Hr style={{ borderColor: colors.sand, margin: "24px 0" }} />
      {hasPersonalized && <Text style={text.small}>{t("orderConfirmation.personalizedNote")}</Text>}
      <Text style={text.small}>{t("orderConfirmation.withdrawal", { url: data.shop.withdrawalUrl })}</Text>
      {data.shop.contactEmail && (
        <Text style={text.small}>{t("common.questions", { email: data.shop.contactEmail })}</Text>
      )}
      <Multiline value={t("common.signature", { shopName: data.shop.name })} style={{ marginTop: 16 }} />
    </EmailLayout>
  );
}

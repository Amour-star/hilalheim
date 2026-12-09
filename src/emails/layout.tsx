import { Body, Container, Head, Hr, Html, Link, Preview, Section, Text } from "react-email";
import type { ReactNode } from "react";
import type { Locale } from "@/i18n/config";

export const colors = {
  night: "#1F2A44",
  gold: "#C9A45C",
  sand: "#EFE6D8",
  linen: "#FAF7F2",
  muted: "#5b6275",
};

export type ShopInfo = {
  name: string;
  siteUrl: string;
  contactEmail: string | null;
  impressumUrl: string;
  privacyUrl: string;
};

const latinStack = "'Helvetica Neue', Helvetica, Arial, sans-serif";
const arabicStack = "Tahoma, 'Segoe UI', 'Geeza Pro', Arial, sans-serif";

export function fontStack(locale: Locale) {
  return locale === "ar" ? arabicStack : latinStack;
}

/** Brand frame shared by all transactional emails: sand background, linen card, gold rule. */
export function EmailLayout({
  locale,
  preview,
  shop,
  footerLabels,
  children,
}: {
  locale: Locale;
  preview: string;
  shop: ShopInfo;
  footerLabels: { legal: string; privacy: string };
  children: ReactNode;
}) {
  const dir = locale === "ar" ? "rtl" : "ltr";
  return (
    <Html lang={locale} dir={dir}>
      <Head />
      <Preview>{preview}</Preview>
      <Body style={{ backgroundColor: colors.sand, margin: 0, padding: "24px 0", fontFamily: fontStack(locale) }}>
        <Container style={{ maxWidth: 600, margin: "0 auto", padding: "0 12px" }}>
          <Section style={{ padding: "8px 0 20px", textAlign: "center" }}>
            <Text
              style={{
                margin: 0,
                fontFamily: "Georgia, 'Times New Roman', serif",
                fontSize: 26,
                color: colors.night,
                letterSpacing: "-0.5px",
              }}
            >
              {shop.name}
            </Text>
          </Section>
          <Section
            dir={dir}
            style={{
              backgroundColor: colors.linen,
              borderRadius: 8,
              borderTop: `3px solid ${colors.gold}`,
              padding: "32px 28px",
              color: colors.night,
              textAlign: dir === "rtl" ? "right" : "left",
            }}
          >
            {children}
          </Section>
          <Hr style={{ borderColor: "transparent", margin: "12px 0" }} />
          <Text style={{ fontSize: 12, color: colors.muted, textAlign: "center", margin: 0 }}>
            <Link href={shop.siteUrl} style={{ color: colors.muted }}>
              {shop.siteUrl.replace(/^https?:\/\//, "")}
            </Link>
            {" · "}
            <Link href={shop.impressumUrl} style={{ color: colors.muted }}>
              {footerLabels.legal}
            </Link>
            {" · "}
            <Link href={shop.privacyUrl} style={{ color: colors.muted }}>
              {footerLabels.privacy}
            </Link>
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

export const text = {
  h1: { fontSize: 24, lineHeight: "32px", margin: "0 0 16px", color: colors.night, fontWeight: 600 },
  p: { fontSize: 15, lineHeight: "24px", margin: "0 0 16px", color: colors.night },
  small: { fontSize: 13, lineHeight: "20px", margin: "0 0 12px", color: colors.muted },
  label: {
    fontSize: 12,
    textTransform: "uppercase" as const,
    letterSpacing: "1px",
    color: colors.muted,
    margin: "0 0 8px",
  },
};

export function Multiline({ value, style }: { value: string; style?: React.CSSProperties }) {
  return (
    <Text style={{ ...text.p, ...style }}>
      {value.split("\n").map((line, i) => (
        <span key={i}>
          {i > 0 && <br />}
          {line}
        </span>
      ))}
    </Text>
  );
}

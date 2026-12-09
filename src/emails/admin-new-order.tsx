import { Button, Section, Text } from "react-email";
import { formatPrice } from "@/lib/money";
import { formatAddress } from "./order-confirmation";
import { EmailLayout, Multiline, colors, text } from "./layout";
import type { OrderEmailData } from "./types";

/** Internal notification for the shop owner (German only). */
export function adminNewOrderSubject(data: OrderEmailData) {
  const flag = data.hasStockConflict ? " ⚠ Bestand prüfen" : "";
  return `Neue Bestellung ${data.orderNumber} – ${formatPrice(data.totalCents, "de", data.currency)}${flag}`;
}

export function AdminNewOrderEmail({ data }: { data: OrderEmailData }) {
  const price = (cents: number) => formatPrice(cents, "de", data.currency);
  return (
    <EmailLayout
      locale="de"
      preview={adminNewOrderSubject(data)}
      shop={data.shop}
      footerLabels={{ legal: "Impressum", privacy: "Datenschutz" }}
    >
      <Text style={text.h1}>Neue Bestellung {data.orderNumber}</Text>
      {data.hasStockConflict && (
        <Text style={{ ...text.p, color: "#a63d2f", fontWeight: 600 }}>
          Achtung: Mindestens ein Artikel war beim Bezahlen nicht mehr ausreichend auf Lager.
        </Text>
      )}
      <Text style={text.p}>
        {data.customerName ?? "–"} · {data.email}
        {data.phone ? ` · ${data.phone}` : ""}
        <br />
        Sprache: {data.locale.toUpperCase()} · Summe: {price(data.totalCents)} (Versand {price(data.shippingCents)}
        {data.discountCents > 0 ? `, Rabatt −${price(data.discountCents)}` : ""})
      </Text>

      {data.items.map((item, i) => (
        <Section key={i} style={{ borderTop: `1px solid ${colors.sand}`, padding: "8px 0" }}>
          <Text style={{ ...text.p, margin: 0 }}>
            <strong>
              {item.quantity} × {item.title}
            </strong>{" "}
            – {item.variant} ({item.sku}) · {item.fulfillmentProvider === "gelato" ? "Gelato" : "selbst packen"}
          </Text>
          {item.personalization.map((p) => (
            <Text key={p.label} style={{ ...text.small, margin: 0 }}>
              {p.label}: <strong>{p.value}</strong>
            </Text>
          ))}
        </Section>
      ))}

      {data.shippingAddress && (
        <>
          <Text style={{ ...text.label, marginTop: 16 }}>Lieferadresse</Text>
          <Multiline value={formatAddress(data.shippingAddress)} />
        </>
      )}
      <Button
        href={data.adminOrderUrl}
        style={{
          backgroundColor: colors.gold,
          color: colors.night,
          padding: "12px 20px",
          borderRadius: 8,
          fontWeight: 600,
        }}
      >
        Bestellung im Admin öffnen
      </Button>
    </EmailLayout>
  );
}

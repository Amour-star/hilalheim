import type { Locale } from "@/i18n/config";
import type { ShopInfo } from "./layout";

export type EmailAddress = {
  name: string | null;
  line1: string | null;
  line2: string | null;
  postalCode: string | null;
  city: string | null;
  country: string | null;
};

export type OrderEmailItem = {
  title: string;
  variant: string;
  sku: string;
  quantity: number;
  unitPriceCents: number;
  totalCents: number;
  deliveryTime: string;
  personalization: { label: string; value: string }[];
  fulfillmentProvider: "self" | "gelato";
};

export type OrderEmailData = {
  locale: Locale;
  orderNumber: string;
  email: string;
  customerName: string | null;
  phone: string | null;
  currency: string;
  items: OrderEmailItem[];
  subtotalCents: number;
  shippingCents: number;
  discountCents: number;
  totalCents: number;
  vatMode: "regular" | "kleinunternehmer";
  vatRate: number;
  vatCents: number;
  shippingAddress: EmailAddress | null;
  hasStockConflict: boolean;
  shop: ShopInfo & { withdrawalUrl: string };
  adminOrderUrl: string;
};

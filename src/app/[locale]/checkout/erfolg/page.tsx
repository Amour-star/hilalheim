import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { ClearCart } from "@/components/checkout/clear-cart";
import { RefreshUntilFound } from "@/components/checkout/refresh-until-found";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getOrderStatusBySession } from "@/lib/data/orders";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Checkout.success");
  return { title: t("title"), robots: { index: false } };
}

async function OrderStatus({ searchParams }: { searchParams: PageProps<"/[locale]/checkout/erfolg">["searchParams"] }) {
  const t = await getTranslations("Checkout.success");
  const sessionId = (await searchParams).session_id;
  if (typeof sessionId !== "string") return <p className="text-lg text-night/80">{t("unknown")}</p>;

  const order = await getOrderStatusBySession(sessionId);
  return (
    <>
      <ClearCart />
      {order ? (
        <p className="text-lg text-night/80" data-testid="order-confirmation">
          {order.status === "pending"
            ? t("pendingPayment", { orderNumber: order.orderNumber })
            : t("text", { orderNumber: order.orderNumber })}
        </p>
      ) : (
        <RefreshUntilFound text={t("processing")} slowText={t("processingSlow")} />
      )}
    </>
  );
}

export default async function CheckoutSuccessPage({ searchParams }: PageProps<"/[locale]/checkout/erfolg">) {
  const t = await getTranslations("Checkout.success");
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 text-center md:px-6 md:py-24">
      <h1 className="text-4xl md:text-5xl">{t("title")}</h1>
      <div className="mt-6">
        <Suspense fallback={<p className="text-lg text-night/80">{t("processing")}</p>}>
          <OrderStatus searchParams={searchParams} />
        </Suspense>
      </div>
      <Button asChild size="lg" className="mt-10 h-12 rounded-lg px-8 text-base">
        <Link href="/shop">{t("continue")}</Link>
      </Button>
    </div>
  );
}

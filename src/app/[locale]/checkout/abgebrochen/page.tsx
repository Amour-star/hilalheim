import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Checkout.cancelled");
  return { title: t("title"), robots: { index: false } };
}

export default async function CheckoutCancelledPage() {
  const t = await getTranslations("Checkout.cancelled");
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 text-center md:px-6 md:py-24">
      <h1 className="text-4xl md:text-5xl">{t("title")}</h1>
      <p className="mt-6 text-lg text-night/80">{t("text")}</p>
      <Button asChild size="lg" className="mt-10 h-12 rounded-lg px-8 text-base">
        <Link href="/warenkorb">{t("backToCart")}</Link>
      </Button>
    </div>
  );
}

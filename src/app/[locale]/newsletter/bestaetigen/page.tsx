import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { NewsletterConfirm } from "@/components/home/newsletter-confirm";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("NewsletterConfirm");
  return { title: t("title"), robots: { index: false } };
}

async function ConfirmForm({
  searchParams,
}: {
  searchParams: PageProps<"/[locale]/newsletter/bestaetigen">["searchParams"];
}) {
  const t = await getTranslations("NewsletterConfirm");
  const token = (await searchParams).token;
  if (typeof token !== "string" || token.length < 20) return <p className="text-lg text-destructive">{t("invalid")}</p>;
  return <NewsletterConfirm token={token} />;
}

export default async function NewsletterConfirmPage({ searchParams }: PageProps<"/[locale]/newsletter/bestaetigen">) {
  const t = await getTranslations("NewsletterConfirm");
  return (
    <div className="mx-auto max-w-xl px-4 py-16 text-center md:px-6 md:py-24">
      <h1 className="mb-6 text-4xl">{t("title")}</h1>
      <Suspense>
        <ConfirmForm searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

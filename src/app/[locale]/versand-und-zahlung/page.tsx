import { LegalPage, legalPageMetadata } from "@/components/legal-page";

export function generateMetadata() {
  return legalPageMetadata("versand-und-zahlung");
}

export default function VersandUndZahlungPage() {
  return <LegalPage pageKey="versand-und-zahlung" />;
}

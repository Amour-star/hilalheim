import { LegalPage, legalPageMetadata } from "@/components/legal-page";

export function generateMetadata() {
  return legalPageMetadata("impressum");
}

export default function ImpressumPage() {
  return <LegalPage pageKey="impressum" />;
}

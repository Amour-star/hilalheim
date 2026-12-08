import { LegalPage, legalPageMetadata } from "@/components/legal-page";

export function generateMetadata() {
  return legalPageMetadata("agb");
}

export default function AgbPage() {
  return <LegalPage pageKey="agb" />;
}

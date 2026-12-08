import { LegalPage, legalPageMetadata } from "@/components/legal-page";

export function generateMetadata() {
  return legalPageMetadata("datenschutz");
}

export default function DatenschutzPage() {
  return <LegalPage pageKey="datenschutz" />;
}

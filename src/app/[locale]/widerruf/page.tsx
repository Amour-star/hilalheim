import { LegalPage, legalPageMetadata } from "@/components/legal-page";

export function generateMetadata() {
  return legalPageMetadata("widerruf");
}

export default function WiderrufPage() {
  return <LegalPage pageKey="widerruf" />;
}

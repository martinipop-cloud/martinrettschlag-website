import type { Metadata } from "next";

import { LegalPageView, ladeRechtstext } from "@/components/LegalPageView";

export const metadata: Metadata = {
  title: "Allgemeine Geschäftsbedingungen",
  robots: { index: false, follow: true },
};

export const revalidate = 60;

export default async function AgbPage() {
  const seite = await ladeRechtstext("agb");
  return (
    <LegalPageView seite={seite} ersatzTitel="Allgemeine Geschäftsbedingungen" />
  );
}

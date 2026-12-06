import type { Metadata } from "next";

import { LegalPageView, ladeRechtstext } from "@/components/LegalPageView";

export const metadata: Metadata = {
  title: "Rückgabe und Widerruf",
  robots: { index: false, follow: true },
};

export const revalidate = 60;

export default async function RueckgabePage() {
  const seite = await ladeRechtstext("rueckgabe");
  return <LegalPageView seite={seite} ersatzTitel="Rückgabe und Widerruf" />;
}

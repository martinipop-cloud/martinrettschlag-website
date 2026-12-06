import type { Metadata } from "next";

import { client } from "@/sanity/lib/client";
import { toolSlugsQuery } from "@/sanity/lib/queries";
import { toolMetadaten, ToolDetailView } from "@/views/ToolDetailView";

export const revalidate = 60;

/**
 * Dieselben Kennungen wie in der deutschen Fassung: Die Adresse eines Tools
 * bleibt in beiden Sprachen gleich, nur mit /en davor.
 */
export async function generateStaticParams() {
  const slugs = await client.fetch<string[]>(toolSlugsQuery);
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  return toolMetadaten(slug, "en");
}

export default async function EnToolDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <ToolDetailView slug={slug} sprache="en" />;
}

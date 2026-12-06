import type { Metadata } from "next";

import { client } from "@/sanity/lib/client";
import { toolSlugsQuery } from "@/sanity/lib/queries";
import { toolMetadaten, ToolDetailView } from "@/views/ToolDetailView";

export const revalidate = 60;

/** Erzeugt die Tool-Unterseiten beim Bauen vor, damit sie sofort ausgeliefert werden. */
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
  return toolMetadaten(slug, "de");
}

export default async function ToolDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <ToolDetailView slug={slug} sprache="de" />;
}

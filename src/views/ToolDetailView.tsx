import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Gallery, type GalleryItem } from "@/components/Gallery";
import { RichText } from "@/components/RichText";
import { ToolAktionen, ToolKopf } from "@/components/ToolCard";
import { YouTubeEmbed } from "@/components/YouTubeEmbed";
import { ladeReleases } from "@/lib/github";
import { sprachAlternativen } from "@/lib/site";
import { pfad, richText, type Sprache, text } from "@/lib/sprache";
import { texte } from "@/lib/texte";
import { getYouTubeId } from "@/lib/youtube";
import { client } from "@/sanity/lib/client";
import { hatBild, urlFor } from "@/sanity/lib/image";
import { siteSettingsQuery, toolBySlugQuery } from "@/sanity/lib/queries";
import type { ToolDetail } from "@/sanity/lib/types";

type SiteSettings = { defaultPaypalUrl: string | null } | null;

export async function toolMetadaten(
  slug: string,
  sprache: Sprache,
): Promise<Metadata> {
  const tool = await client.fetch<ToolDetail | null>(toolBySlugQuery, { slug });
  if (!tool) return { title: texte(sprache).toolNichtGefunden };

  const titel = text(tool.name, sprache);
  const beschreibung = text(tool.shortDescription, sprache) || undefined;
  const bild = (tool.screenshots ?? []).filter(hatBild)[0];

  return {
    title: titel,
    description: beschreibung,
    // Verweist auf die jeweils andere Sprachfassung derselben Seite (N-13).
    alternates: sprachAlternativen(`/software/${slug}`),
    openGraph: {
      title: titel,
      description: beschreibung,
      images: bild
        ? [urlFor(bild).width(1200).height(630).fit("crop").url()]
        : undefined,
    },
  };
}

/**
 * Unterseite eines Tools: alle Screenshots, die Kurzanleitung und die
 * Installation. Die Übersicht zeigt davon nur das erste Bild und die
 * Kurzbeschreibung; Download bzw. Kauf gibt es an beiden Stellen.
 */
export async function ToolDetailView({
  slug,
  sprache,
}: {
  slug: string;
  sprache: Sprache;
}) {
  const t = texte(sprache);

  const [tool, einstellungen] = await Promise.all([
    client.fetch<ToolDetail | null>(toolBySlugQuery, { slug }),
    client.fetch<SiteSettings>(siteSettingsQuery),
  ]);

  if (!tool) notFound();

  // Version und Beta von GitHub, fünf Minuten zwischengespeichert.
  const releases = tool.githubRepo ? await ladeReleases(tool.githubRepo) : null;

  const name = text(tool.name, sprache);
  const kurzanleitung = richText(tool.kurzanleitung, sprache);
  const installation = richText(tool.installation, sprache);
  const videoId = getYouTubeId(tool.demoVideo);
  // Bildfelder ohne hochgeladene Datei überspringen, statt abzustürzen.
  const screenshots = (tool.screenshots ?? []).filter(hatBild);

  const galerie: GalleryItem[] = screenshots.map((bild, index) => ({
    art: "bild",
    // Kleine Fassung fürs Raster, große erst beim Anklicken – spart Ladezeit.
    thumbUrl: urlFor(bild).width(600).height(450).fit("crop").auto("format").url(),
    fullUrl: urlFor(bild).width(2000).fit("max").auto("format").url(),
    alt:
      bild.alt?.trim() ||
      `${name} – ${t.screenshot} ${index + 1} ${t.von} ${screenshots.length}`,
    caption: bild.caption,
    width: bild.dimensions?.width ?? 1600,
    height: bild.dimensions?.height ?? 1200,
  }));

  return (
    <article className="mx-auto max-w-[1200px] px-5 pt-12 pb-28 md:px-10 md:pt-20">
      <Link
        href={pfad("/software", sprache)}
        className="meta transition-colors hover:text-accent"
      >
        ← {t.zurueckZuDenTools}
      </Link>

      <div className="mt-8">
        <ToolKopf tool={tool} releases={releases} sprache={sprache} ebene="h1" />
      </div>

      <p className="mt-8 max-w-2xl text-lg leading-relaxed">
        {text(tool.shortDescription, sprache)}
      </p>

      <div className="mt-10">
        <ToolAktionen
          tool={tool}
          releases={releases}
          standardPaypalLink={einstellungen?.defaultPaypalUrl ?? null}
          sprache={sprache}
        />
      </div>

      {videoId && (
        <div className="mt-16 max-w-4xl">
          <YouTubeEmbed
            videoId={videoId}
            title={`${name} — ${t.demo}`}
            sprache={sprache}
            posterUrl={
              screenshots[0]
                ? urlFor(screenshots[0]).width(1600).fit("max").auto("format").url()
                : null
            }
          />
        </div>
      )}

      <Gallery items={galerie} sprache={sprache} />

      {kurzanleitung && (
        <section className="mt-20">
          <h2 className="meta border-b border-line pb-4">{t.kurzanleitung}</h2>
          <div className="mt-8 max-w-2xl text-lg">
            <RichText value={kurzanleitung} />
          </div>
        </section>
      )}

      {installation && (
        <section className="mt-20">
          <h2 className="meta border-b border-line pb-4">{t.installation}</h2>
          <div className="mt-8 max-w-2xl">
            <RichText value={installation} />
          </div>
        </section>
      )}
    </article>
  );
}

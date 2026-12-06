import { defineQuery } from "next-sanity";

/** Kategorien eines Projekts – immer eine Liste, notfalls leer. */
const categoriesField = `
  "categories": coalesce(categories[]->{name, "slug": slug.current}, [])
`;

/** Felder, die für eine Projektkachel in den Übersichten gebraucht werden. */
const cardFields = `
  _id,
  title,
  "slug": slug.current,
  client,
  agency,
  "roles": coalesce(roles[]->{"_id": _id, "name": name, order}, []),
  previewStill,
  "preview": previewAnimation.asset->{url, extension, mimeType}
`;

/**
 * Alle Projekte, optional auf eine Kategorie eingeschränkt (F-202).
 * Ohne Kategorie ($kategorie = null) werden alle zurückgegeben.
 * Ein Projekt mit mehreren Kategorien erscheint bei jeder davon.
 */
export const projectsQuery = defineQuery(`
  *[_type == "project" && ($kategorie == null || $kategorie in categories[]->slug.current)]
    | order(order asc, title.de asc) {
    ${cardFields}
  }
`);

/**
 * Kuratierte Auswahl für die Startseite (F-102, F-103).
 * Ohne feste Obergrenze — wie viele erscheinen, steuerst du allein über das
 * Häkchen „Auf Startseite zeigen“ im CMS.
 */
export const featuredProjectsQuery = defineQuery(`
  *[_type == "project" && featured == true] | order(order asc, title.de asc) {
    ${cardFields}
  }
`);

/** Kategorien für die Filter-Buttons (F-203). */
export const categoriesQuery = defineQuery(`
  *[_type == "category"] | order(order asc, name.de asc) {
    _id, name, "slug": slug.current
  }
`);

/** Einzelnes Projekt für die Detailseite (Kapitel 4.3). */
export const projectBySlugQuery = defineQuery(`
  *[_type == "project" && slug.current == $slug][0] {
    _id,
    title,
    "slug": slug.current,
    client,
    agency,
    "roles": coalesce(roles[]->{"_id": _id, "name": name, order}, []),
    description,
    credits,
    medium,
    youtubeUrl,
    "loop": loopVideo.asset->{url, mimeType},
    previewStill,
    gallery[]{
      ...,
      _type == "contentImage" => {
        "dimensions": asset->metadata.dimensions
      },
      _type == "galleryVideo" => {
        "videoUrl": video.asset->url,
        "mimeType": video.asset->mimeType
      }
    },
    ${categoriesField}
  }
`);

/**
 * Reihenfolge aller Projekte – daraus wird auf der Detailseite
 * das vorherige und nächste Projekt bestimmt (F-307).
 */
export const projectOrderQuery = defineQuery(`
  *[_type == "project"] | order(order asc, title.de asc) {
    title, "slug": slug.current
  }
`);

/** Alle Slugs, um die Detailseiten beim Bauen vorzuerzeugen. */
export const projectSlugsQuery = defineQuery(`
  *[_type == "project" && defined(slug.current)].slug.current
`);

/** Alle Tools für den Software-Bereich (Kapitel 4.4). */
export const toolsQuery = defineQuery(`
  *[_type == "tool"] | order(order asc, name.de asc) {
    _id,
    name,
    "slug": slug.current,
    shortDescription,
    compatibility,
    vertrieb,
    preis,
    kaufUrl,
    paypalUrl,
    downloads,
    githubRepo,
    screenshots[]{
      ...,
      "dimensions": asset->metadata.dimensions
    },
    "datei": downloadFile.asset->{url, originalFilename, size, extension}
  }
`);

/** Ein Tool mit allem, was die Unterseite zeigt: Kurzanleitung, Installation, Video. */
export const toolBySlugQuery = defineQuery(`
  *[_type == "tool" && slug.current == $slug][0] {
    _id,
    name,
    "slug": slug.current,
    shortDescription,
    compatibility,
    kurzanleitung,
    installation,
    demoVideo,
    vertrieb,
    preis,
    kaufUrl,
    paypalUrl,
    downloads,
    githubRepo,
    screenshots[]{
      ...,
      "dimensions": asset->metadata.dimensions
    },
    "datei": downloadFile.asset->{url, originalFilename, size, extension}
  }
`);

/** Kennungen aller Tools, um ihre Unterseiten beim Bauen vorzuerzeugen. */
export const toolSlugsQuery = defineQuery(`
  *[_type == "tool" && defined(slug.current)].slug.current
`);

/** Artikelübersicht „What I Like“, neueste zuerst (F-501, F-502). */
export const postsQuery = defineQuery(`
  *[_type == "post"] | order(publishedAt desc) {
    _id,
    title,
    "slug": slug.current,
    excerpt,
    publishedAt,
    coverImage
  }
`);

/**
 * Reihenfolge aller Artikel wie in der Übersicht (neueste zuerst) – daraus
 * wird im Artikel der vorherige und nächste Eintrag bestimmt.
 */
export const postOrderQuery = defineQuery(`
  *[_type == "post" && defined(slug.current)] | order(publishedAt desc) {
    title, "slug": slug.current
  }
`);

/** Einzelner Blogartikel (F-503 bis F-506). */
export const postBySlugQuery = defineQuery(`
  *[_type == "post" && slug.current == $slug][0] {
    _id,
    title,
    "slug": slug.current,
    excerpt,
    publishedAt,
    coverImage,
    body[]{
      ...,
      _type == "contentImage" => {
        "dimensions": asset->metadata.dimensions
      }
    }
  }
`);

/** Alle Artikel-Slugs, um die Detailseiten beim Bauen vorzuerzeugen. */
export const postSlugsQuery = defineQuery(`
  *[_type == "post" && defined(slug.current)].slug.current
`);

/** Impressum bzw. Datenschutzerklärung, ausgewählt über den Adressteil. */
export const legalPageQuery = defineQuery(`
  *[_type == "legalPage" && slug.current == $slug][0] {
    title, content
  }
`);

/** Referenzlisten für die Seite „Trust me“ (Einzeldokument). */
export const referencesQuery = defineQuery(`
  *[_id == "references"][0] { brands, partners }
`);

/** Einstellungen der Website (Einzeldokument). */
export const siteSettingsQuery = defineQuery(`
  *[_type == "siteSettings"][0] {
    homeStatement,
    bio,
    portrait,
    softwareIntro,
    thankYouText,
    contactEmail,
    location,
    instagramUrl,
    youtubeUrl,
    linkedinUrl,
    defaultPaypalUrl,
    seoTitle,
    seoDescription,
    ogImage
  }
`);

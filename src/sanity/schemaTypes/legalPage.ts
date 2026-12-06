import { defineField, defineType } from "sanity";

/**
 * Impressum und Datenschutzerklärung (Kapitel 5.7, F-701).
 *
 * Die Texte sind im CMS pflegbar, damit Aktualisierungen ohne Entwickler
 * möglich sind.
 *
 * AGB und Rückgaberichtlinie gab es vorübergehend für den geplanten Verkauf.
 * Sie sind am 06.12.2026 entfallen, solange nichts verkauft wird: Die Tools
 * sind kostenlos, die Spende bleibt freiwillig. Kommt der Verkauf über
 * Gumroad, tritt Gumroad als Verkäufer auf — dann gelten dessen Bedingungen,
 * und eigene Texte wären eher irreführend als hilfreich.
 */
export const legalPage = defineType({
  name: "legalPage",
  title: "Rechtstext",
  type: "document",
  fields: [
    defineField({
      name: "title",
      title: "Titel",
      description: "Zum Beispiel „Impressum“ oder „Datenschutzerklärung“.",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "slug",
      title: "Adressteil (Slug)",
      description:
        "Muss „impressum“ oder „datenschutz“ lauten, damit die Seite unter der richtigen Adresse erscheint.",
      type: "slug",
      options: { source: "title", maxLength: 96 },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "content",
      title: "Inhalt",
      description:
        "Ohne englische Fassung erscheint auch auf der englischen Seite der deutsche Text. Bei Impressum und Datenschutzerklärung ist die deutsche Fassung ohnehin die rechtlich maßgebliche.",
      type: "localizedRichText",
      validation: (rule) => rule.required(),
    }),
  ],
  preview: {
    select: { title: "title", subtitle: "slug.current" },
    prepare: ({ title, subtitle }) => ({
      title,
      subtitle: subtitle ? `/${subtitle}` : undefined,
    }),
  },
});

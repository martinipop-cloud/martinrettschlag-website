import { defineArrayMember, defineField, defineType } from "sanity";

/**
 * Work-Projekt (Kapitel 5.1 des Lastenhefts).
 *
 * Hinweis zum Veröffentlichen: Sanity trennt Entwurf und veröffentlichte Fassung
 * bereits von Haus aus. Solange ein Projekt nicht über „Publish“ freigegeben ist,
 * erscheint es nicht auf der Website. Ein zusätzliches Feld „Veröffentlicht“
 * wäre doppelt gemoppelt und wurde deshalb weggelassen.
 */
export const project = defineType({
  name: "project",
  title: "Projekt",
  type: "document",
  groups: [
    { name: "content", title: "Inhalt", default: true },
    { name: "media", title: "Medien" },
    { name: "settings", title: "Einstellungen" },
  ],
  fields: [
    defineField({
      name: "title",
      title: "Titel",
      description:
        "Fehlt die englische Fassung, erscheint auf der englischen Seite der deutsche Titel.",
      type: "localizedString",
      group: "content",
      validation: (rule) =>
        rule.custom((wert) => {
          const de = (wert as { de?: string } | undefined)?.de?.trim();
          return de ? true : "Der deutsche Titel wird benötigt.";
        }),
    }),
    defineField({
      name: "slug",
      title: "Adressteil (Slug)",
      description:
        "Bildet die Adresse der Projektseite, z. B. /work/mein-projekt. Gilt für beide Sprachen — die englische Fassung liegt unter /en/work/… .",
      type: "slug",
      group: "content",
      options: {
        // Aus dem deutschen Titel, weil Deutsch die Grundsprache ist.
        source: (doc: Record<string, unknown>) =>
          (doc.title as { de?: string } | undefined)?.de ?? "",
        maxLength: 96,
      },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "client",
      title: "Kunde",
      description:
        "Auftraggeber. Erscheint unter der Kachel und auf der Projektseite.",
      type: "string",
      group: "content",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "agency",
      title: "Agentur / Produktion",
      description:
        "Optional. Agentur oder Produktion, über die der Auftrag kam. Erscheint unter der Kachel neben dem Kunden und auf der Projektseite. Bleibt das Feld leer, wird es dort nicht angezeigt.",
      type: "string",
      group: "content",
    }),
    defineField({
      name: "roles",
      title: "Rolle",
      description:
        "Eigene Aufgaben im Projekt. Auswahl aus den angelegten Rollen — fehlt eine, legst du sie unter „Rollen / Leistungen“ einmal an und kannst sie danach überall verwenden.",
      type: "array",
      group: "content",
      of: [defineArrayMember({ type: "reference", to: [{ type: "role" }] })],
      validation: (rule) => rule.required().min(1).unique(),
    }),
    defineField({
      name: "categories",
      title: "Kategorien",
      description:
        "Steuert, unter welchen Filtern das Projekt erscheint. Mehrere Kategorien möglich – das Projekt taucht dann bei jeder davon auf.",
      type: "array",
      group: "content",
      of: [defineArrayMember({ type: "reference", to: [{ type: "category" }] })],
      validation: (rule) =>
        rule
          .required()
          .min(1)
          .unique()
          .error("Bitte mindestens eine Kategorie wählen."),
    }),
    defineField({
      name: "description",
      title: "Beschreibung",
      description:
        "Zwei bis vier Sätze: Worum ging es, was war deine Aufgabe, was macht die Arbeit aus. Dieser Text steht auf der Projektseite und ist das, woran Suchmaschinen das Projekt erkennen — ohne ihn sehen sie nur Titel und Kundennamen. Keine Credits hier eintragen, dafür gibt es das Feld darunter. Fehlt die englische Fassung, erscheint auf der englischen Seite der deutsche Text.",
      type: "localizedRichText",
      group: "content",
    }),
    defineField({
      name: "credits",
      title: "Credits",
      description:
        "Beteiligte und Nachweise, eine Angabe je Zeile — etwa „Regie: Eberhard Weißbart“ oder „Musik: Paul Schal“. Erscheint klein unter der Beschreibung. Namen müssen nicht übersetzt werden; die englische Fassung lohnt nur, wenn du die Bezeichnungen davor übersetzen willst.",
      type: "localizedText",
      group: "content",
    }),
    defineField({
      name: "year",
      title: "Jahr",
      description:
        "Optional. Wird aktuell nicht öffentlich angezeigt (siehe offener Punkt O-9).",
      type: "number",
      group: "content",
      validation: (rule) => rule.integer().min(1990).max(2100),
    }),

    defineField({
      name: "medium",
      title: "Hauptvideo",
      description:
        "Bestimmt, wie das große Video oben auf der Projektseite gezeigt wird. Kurze, stumme Loops laufen als eigenes Video sofort und ohne Klick. Für längere Filme mit Ton ist YouTube die bessere Wahl.",
      type: "string",
      group: "media",
      options: {
        list: [
          { title: "YouTube — für längere Filme, mit Ton", value: "youtube" },
          { title: "Eigener Loop — läuft sofort, stumm, in Schleife", value: "loop" },
        ],
        layout: "radio",
      },
      initialValue: "youtube",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "youtubeUrl",
      title: "YouTube-Adresse (URL)",
      description: "Link zum Video, das auf der Projektseite eingebettet wird.",
      type: "url",
      group: "media",
      hidden: ({ document }) => document?.medium === "loop",
      validation: (rule) =>
        rule.custom((wert, kontext) => {
          const medium = (kontext.document as { medium?: string } | undefined)
            ?.medium;
          if (medium !== "loop" && !wert) {
            return "Für ein YouTube-Video wird die Adresse benötigt.";
          }
          return true;
        }),
    }),
    defineField({
      name: "loopVideo",
      title: "Loop-Video",
      description:
        "Stummer Loop als MP4 oder WebM. Läuft oben auf der Projektseite automatisch in Endlosschleife. Richtwert: unter 10 MB — hier darf es etwas größer sein als bei den Kacheln, weil es groß dargestellt wird.",
      type: "file",
      group: "media",
      options: { accept: "video/mp4,video/webm" },
      hidden: ({ document }) => document?.medium !== "loop",
      validation: (rule) =>
        rule.custom((wert, kontext) => {
          const medium = (kontext.document as { medium?: string } | undefined)
            ?.medium;
          if (medium === "loop" && !wert) {
            return "Für einen eigenen Loop wird eine Videodatei benötigt.";
          }
          return true;
        }),
    }),
    defineField({
      name: "previewAnimation",
      title: "Vorschau-Video (optional)",
      description:
        "Kurzer, stummer Loop als MP4 oder WebM (3–10 Sekunden), der in der Kachel läuft. Ohne Video zeigt die Kachel das Vorschau-Standbild. Richtwert: unter 2 MB — ein MP4 in 1280 Pixel Breite reicht völlig aus. Bitte kein GIF: dasselbe Video wird als GIF schnell fünfzigmal so groß.",
      type: "file",
      group: "media",
      options: { accept: "video/mp4,video/webm" },
    }),
    defineField({
      name: "previewStill",
      title: "Vorschau-Standbild",
      description:
        "Pflichtfeld. Das Bild der Kachel in den Übersichten, wenn kein Vorschau-Video hinterlegt ist. Mit Video dient es als Platzhalter, solange das Video lädt. Außerdem erscheint es beim Teilen in sozialen Netzwerken.",
      type: "image",
      group: "media",
      options: { hotspot: true },
      fields: [
        defineField({
          name: "alt",
          title: "Alternativtext (optional)",
          description:
            "Ohne Eintrag wird automatisch „Vorschau: Projekttitel“ verwendet.",
          type: "string",
        }),
      ],
      // Prüft auf die Datei selbst, nicht nur auf das Feld: Ein Bildfeld, in
      // das nur ein Alternativtext eingetragen wurde, gilt sonst als ausgefüllt.
      validation: (rule) =>
        rule.custom((wert) => {
          const asset = (wert as { asset?: unknown } | undefined)?.asset;
          return asset ? true : "Bitte ein Bild hochladen.";
        }),
    }),
    defineField({
      name: "gallery",
      title: "Screenshots & Clips",
      description:
        "Standbilder und kurze Clips gemischt — beides erscheint im selben Raster und lässt sich per Klick vergrößern. Beim Hinzufügen wählst du zwischen „Bild“ und „Clip“. Sinnvoll sind 3 bis 10 Einträge; Reihenfolge per Ziehen änderbar.",
      type: "array",
      group: "media",
      of: [
        defineArrayMember({ type: "contentImage", title: "Bild" }),
        defineArrayMember({ type: "galleryVideo", title: "Clip" }),
      ],
      validation: (rule) =>
        rule.max(10).warning("Mehr als 10 Einträge wirken schnell unübersichtlich."),
    }),

    defineField({
      name: "featured",
      title: "Auf Startseite zeigen",
      description:
        "Legt fest, ob dieses Projekt in der kuratierten Auswahl auf der Startseite erscheint.",
      type: "boolean",
      group: "settings",
      initialValue: false,
    }),
    defineField({
      name: "order",
      title: "Sortierung",
      description:
        "Reihenfolge in den Übersichten. Kleinere Zahl steht weiter vorne.",
      type: "number",
      group: "settings",
      initialValue: 100,
      validation: (rule) => rule.required().integer().min(0),
    }),
  ],
  orderings: [
    {
      title: "Sortierung",
      name: "orderAsc",
      by: [{ field: "order", direction: "asc" }],
    },
    {
      title: "Titel A–Z",
      name: "titleAsc",
      by: [{ field: "title", direction: "asc" }],
    },
  ],
  preview: {
    select: {
      titleDe: "title.de",
      titleEn: "title.en",
      client: "client",
      featured: "featured",
      media: "previewStill",
    },
    prepare: ({ titleDe, titleEn, client, featured, media }) => ({
      title: titleDe ?? titleEn ?? "(ohne Titel)",
      subtitle: [
        client,
        featured ? "★ Startseite" : null,
        titleEn ? null : "EN fehlt",
      ]
        .filter(Boolean)
        .join(" · "),
      media,
    }),
  },
});

import { defineArrayMember, defineField, defineType } from "sanity";

/**
 * Software / Script zum kostenlosen Download (Kapitel 5.3 des Lastenhefts).
 * Der Download ist immer frei; die Spende bleibt freiwillig (F-404, F-409).
 *
 * Name, Kurzbeschreibung, Kompatibilität und Anleitung sind zweisprachig
 * wie bei den Projekten. Fehlt die englische Fassung, zeigt die englische
 * Seite den deutschen Text.
 */
export const tool = defineType({
  name: "tool",
  title: "Software / Script",
  type: "document",
  groups: [
    { name: "content", title: "Inhalt", default: true },
    { name: "media", title: "Medien" },
    { name: "settings", title: "Einstellungen" },
  ],
  fields: [
    defineField({
      name: "name",
      title: "Name",
      type: "localizedString",
      group: "content",
      validation: (rule) =>
        rule.custom((wert) => {
          const de = (wert as { de?: string } | undefined)?.de?.trim();
          return de ? true : "Der deutsche Name wird benötigt.";
        }),
    }),
    defineField({
      name: "slug",
      title: "Adressteil (Slug)",
      description: "Wird für die Verlinkung innerhalb der Seite verwendet.",
      type: "slug",
      group: "content",
      options: {
        // Aus dem deutschen Namen, weil Deutsch die Grundsprache ist.
        source: (doc: Record<string, unknown>) =>
          (doc.name as { de?: string } | undefined)?.de ?? "",
        maxLength: 96,
      },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "vertrieb",
      title: "Abgabe",
      description:
        "Legt fest, wie das Tool abgegeben wird. Die Karte auf der Website passt sich entsprechend an. „Ohne Anmeldung“ ist für kleine Skripte gedacht, bei denen eine Anmeldung in keinem Verhältnis zum Nutzen steht; bei größeren Tools lohnt die Liste, weil neue Fassungen ihre Nutzer sonst nicht erreichen.",
      type: "string",
      group: "content",
      options: {
        list: [
          {
            title: "Kostenlos — Download nach E-Mail-Anmeldung, Spende freiwillig",
            value: "kostenlos",
          },
          {
            title: "Kostenlos ohne Anmeldung — Download direkt auf der Seite",
            value: "direkt",
          },
          { title: "Kostenpflichtig — Verkauf über Plattform", value: "kauf" },
        ],
        layout: "radio",
      },
      initialValue: "kostenlos",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "shortDescription",
      title: "Kurzbeschreibung",
      description: "Ein bis zwei Sätze, höchstens 300 Zeichen. Erscheint direkt auf der Karte.",
      type: "localizedText",
      group: "content",
      validation: (rule) =>
        rule.custom((wert) => {
          const w = wert as { de?: string; en?: string } | undefined;
          if (!w?.de?.trim()) return "Die deutsche Kurzbeschreibung wird benötigt.";
          if ((w.de?.length ?? 0) > 300 || (w.en?.length ?? 0) > 300) {
            return "Höchstens 300 Zeichen je Sprache.";
          }
          return true;
        }),
    }),
    defineField({
      name: "compatibility",
      title: "Kompatibilität",
      description:
        "Womit läuft das Tool? Zum Beispiel: „After Effects ab CC 2022, Windows & macOS“.",
      type: "localizedString",
      group: "content",
      validation: (rule) =>
        rule.custom((wert) => {
          const de = (wert as { de?: string } | undefined)?.de?.trim();
          return de ? true : "Die deutsche Angabe zur Kompatibilität wird benötigt.";
        }),
    }),
    defineField({
      name: "kurzanleitung",
      title: "Kurzanleitung",
      description:
        "Wie man das Tool benutzt, in wenigen Schritten — eine Kurzfassung der ausführlichen Anleitung. Erscheint auf der Unterseite des Tools, nicht in der Übersicht.",
      type: "localizedRichText",
      group: "content",
    }),
    defineField({
      name: "installation",
      title: "Installationsanleitung",
      description:
        "Schritt-für-Schritt-Anleitung. Erscheint auf der Unterseite des Tools unter der Kurzanleitung.",
      type: "localizedRichText",
      group: "content",
      validation: (rule) =>
        rule.custom((wert) => {
          const de = (wert as { de?: unknown[] } | undefined)?.de;
          return de && de.length > 0 ? true : "Die deutsche Anleitung wird benötigt.";
        }),
    }),

    defineField({
      name: "downloadFile",
      title: "Download-Datei",
      description:
        "Die eigentliche Datei, z. B. .jsx oder .zip. Richtwert: bis etwa 20 MB. Nicht nötig, wenn unten ein GitHub-Repository eingetragen ist — dann dient sie nur als Rückfall, falls GitHub nicht erreichbar ist. Verkaufte Tools werden von der Verkaufsplattform ausgeliefert.",
      type: "file",
      group: "media",
      hidden: ({ document }) => document?.vertrieb === "kauf",
      validation: (rule) =>
        rule.custom((wert, kontext) => {
          const dokument = kontext.document as
            | { vertrieb?: string; githubRepo?: string }
            | undefined;
          if (dokument?.vertrieb !== "kauf" && !wert && !dokument?.githubRepo) {
            return "Für ein kostenloses Tool wird eine Datei oder ein GitHub-Repository benötigt.";
          }
          return true;
        }),
    }),
    defineField({
      name: "githubRepo",
      title: "GitHub-Repository",
      description:
        "Form besitzer/name, z. B. martinipop-cloud/deep-duplicate-comp (eine kopierte GitHub-Adresse geht auch). Ist es gesetzt, kommt der Download automatisch aus dem neuesten Release, und Versionsnummer und Beta-Kennzeichen erscheinen von selbst. Als Beta gilt ein Release, das bei GitHub als „pre-release“ markiert ist. Bei verkauften Tools wird nur die Version angezeigt, die Datei nie ausgeliefert.",
      type: "string",
      group: "media",
      validation: (rule) =>
        rule.custom((wert) => {
          if (!wert) return true;
          const s = String(wert)
            .trim()
            .replace(/^https?:\/\/(www\.)?github\.com\//i, "")
            .replace(/^github\.com\//i, "");
          return /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+/.test(s)
            ? true
            : "Bitte als besitzer/name angeben, z. B. martinipop-cloud/deep-duplicate-comp.";
        }),
    }),
    defineField({
      name: "demoVideo",
      title: "Demo-Video (YouTube)",
      description: "Optional: zeigt das Tool in Aktion.",
      type: "url",
      group: "media",
    }),
    defineField({
      name: "screenshots",
      title: "Screenshots",
      description:
        "Der erste Screenshot erscheint auf der Karte in der Übersicht, alle zusammen auf der Unterseite des Tools. Ein Klick vergrößert sie.",
      type: "array",
      group: "media",
      of: [defineArrayMember({ type: "contentImage" })],
    }),

    defineField({
      name: "preis",
      title: "Preis in Euro",
      description:
        "Wird auf der Karte angezeigt, z. B. 19. Der endgültige Betrag inklusive der jeweiligen Landes-Mehrwertsteuer entsteht beim Bezahlvorgang auf der Verkaufsplattform.",
      type: "number",
      group: "settings",
      hidden: ({ document }) => document?.vertrieb !== "kauf",
      validation: (rule) =>
        rule.custom((wert, kontext) => {
          const vertrieb = (kontext.document as { vertrieb?: string } | undefined)
            ?.vertrieb;
          if (vertrieb === "kauf" && (wert === undefined || wert === null)) {
            return "Für ein kostenpflichtiges Tool wird ein Preis benötigt.";
          }
          if (typeof wert === "number" && wert <= 0) {
            return "Der Preis muss größer als null sein.";
          }
          return true;
        }),
    }),
    defineField({
      name: "kaufUrl",
      title: "Link zur Verkaufsseite",
      description:
        "Adresse des Produkts bei Paddle. Dorthin führt der Kaufen-Button. Darf vorerst leer bleiben: Paddle gibt den Verkauf erst frei, wenn das Produkt mit Preis öffentlich auf dieser Seite steht — bis der Link da ist, zeigt die Karte den Preis und einen Hinweis statt des Knopfes.",
      type: "url",
      group: "settings",
      hidden: ({ document }) => document?.vertrieb !== "kauf",
    }),
    defineField({
      name: "paypalUrl",
      title: "PayPal-Spendenlink",
      description:
        "Ziel des Spenden-Buttons. Bleibt das Feld leer, wird der Standardlink aus den Website-Einstellungen verwendet. Nur bei kostenlosen Tools relevant.",
      type: "url",
      group: "settings",
      hidden: ({ document }) => document?.vertrieb === "kauf",
    }),
    defineField({
      name: "order",
      title: "Sortierung",
      description: "Reihenfolge in der Liste. Kleinere Zahl steht weiter oben.",
      type: "number",
      group: "settings",
      initialValue: 100,
      validation: (rule) => rule.required().integer().min(0),
    }),
    defineField({
      name: "downloads",
      title: "Downloads",
      description:
        "Anonymer Zähler. Wird automatisch hochgezählt und sollte nicht von Hand geändert werden.",
      type: "number",
      group: "settings",
      readOnly: true,
      initialValue: 0,
    }),
  ],
  orderings: [
    {
      title: "Sortierung",
      name: "orderAsc",
      by: [{ field: "order", direction: "asc" }],
    },
  ],
  preview: {
    select: {
      nameDe: "name.de",
      nameEn: "name.en",
      kompatibilitaet: "compatibility.de",
    },
    prepare: ({ nameDe, nameEn, kompatibilitaet }) => ({
      title: nameDe ?? nameEn ?? "(ohne Name)",
      subtitle: [kompatibilitaet, nameEn ? null : "EN fehlt"]
        .filter(Boolean)
        .join(" · "),
    }),
  },
});

import "server-only";

import { createClient } from "next-sanity";

import { apiVersion, dataset, projectId } from "../env";

/**
 * Lesender Zugang zur Datenbank – ausschließlich serverseitig.
 *
 * Der Datensatz steht bei Sanity auf „öffentlich“ (Stand 30.12.2026, A-20).
 * Das ist eine bewusste Entscheidung: Er enthält nur, was ohnehin auf der
 * Website steht — keine Kontaktanfragen mehr (A-11), keine Newsletter-Daten
 * (die liegen bei Brevo). Zu beachten bleibt zweierlei: **Entwürfe sind damit
 * für jeden lesbar**, und **Datei-Anhänge liefert das Asset-CDN auch bei einem
 * privaten Datensatz öffentlich aus** — deshalb gehört keine Datei nach Sanity,
 * die nicht frei sein soll. Tool-Dateien kommen aus privaten GitHub-Repos (A-16).
 *
 * Das Lese-Token bleibt trotzdem gesetzt: Es kostet nichts, hält den Weg zur
 * Privatstellung offen und sorgt dafür, dass Antworten nicht über den
 * Zwischenspeicher des CDN laufen.
 *
 * Das Lese-Token liegt ausschließlich in einer Umgebungsvariablen und gelangt
 * nie in den Browser – "server-only" lässt den Build scheitern, falls diese
 * Datei versehentlich aus einer Browser-Komponente heraus verwendet wird (N-42).
 */
const token = process.env.SANITY_API_READ_TOKEN?.trim();

/**
 * Fehlt das Token, antwortet ein privater Datensatz **nicht mit einem Fehler**,
 * sondern mit einem leeren Ergebnis. Die Website wäre dann still und heimlich
 * inhaltsleer – schlimmer als ein sichtbarer Fehler. Deshalb wird hier
 * abgebrochen, sobald die Seite produktiv läuft.
 */
if (!token) {
  const hinweis = [
    "Umgebungsvariable SANITY_API_READ_TOKEN fehlt oder ist leer.",
    "",
    "Ohne dieses Token liefert der private Sanity-Datensatz leere Ergebnisse,",
    "ohne einen Fehler zu melden. Projekte, Artikel und Tools würden auf der",
    "Website schlicht nicht erscheinen.",
    "",
    "Token erzeugen: sanity.io/manage -> Projekt -> API -> Tokens,",
    "Berechtigung 'Viewer'. Dann eintragen:",
    "  lokal  -> .env.local",
    "  Vercel -> Settings -> Environment Variables (für 'Production' freigeben)",
  ].join("\n");

  if (process.env.NODE_ENV === "production") {
    throw new Error(hinweis);
  }
  console.warn(`\n[Warnung] ${hinweis}\n`);
}

export const client = createClient({
  projectId,
  dataset,
  apiVersion,
  // Ohne Token darf der schnelle CDN-Weg genutzt werden. Mit Token wird direkt
  // abgefragt, damit keine authentifizierten Antworten zwischengespeichert werden.
  useCdn: !token,
  // Nur veröffentlichte Inhalte ausliefern – Entwürfe bleiben auf der Website unsichtbar.
  perspective: "published",
  token,
});

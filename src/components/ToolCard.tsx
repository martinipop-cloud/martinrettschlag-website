import Image from "next/image";
import Link from "next/link";

import { DownloadGate } from "@/components/DownloadGate";
import { pfad, type Sprache, text } from "@/lib/sprache";
import { texte } from "@/lib/texte";
import { hatBild, urlFor } from "@/sanity/lib/image";
import type { ToolReleases } from "@/lib/githubReleases";
import type { ToolData } from "@/sanity/lib/types";

/**
 * Wandelt Bytes in eine lesbare Angabe um.
 * Das Dezimaltrennzeichen richtet sich nach der Sprache: im Deutschen
 * „1,5 MB“, im Englischen „1.5 MB“.
 */
function dateigroesse(bytes: number | null, sprache: Sprache): string | null {
  if (!bytes) return null;
  // Mindestens „1 KB“: Eine sehr kleine Datei würde sonst als „0 KB“
  // erscheinen, was nach einem Fehler aussieht.
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  const megabyte = (bytes / (1024 * 1024)).toFixed(1);
  return `${sprache === "de" ? megabyte.replace(".", ",") : megabyte} MB`;
}

/**
 * Was zu einem Tool angezeigt wird: Fassung, Preis, Dateiangaben. Karte und
 * Unterseite rechnen damit dasselbe, damit sie nie auseinanderlaufen.
 */
function toolStand(
  tool: ToolData,
  releases: ToolReleases | null,
  sprache: Sprache,
) {
  const t = texte(sprache);
  // Was angeboten wird: die stabile Fassung, sonst die Beta. Daneben eine
  // neuere Beta, falls es beides gibt. Ohne GitHub die Datei aus Sanity.
  const haupt = releases?.stabil ?? releases?.beta ?? null;
  const betaDaneben = releases?.stabil ? releases.beta : null;
  const endung = haupt ? haupt.datei.endung : (tool.datei?.extension ?? null);
  const groesse = dateigroesse(
    haupt ? haupt.datei.size : (tool.datei?.size ?? null),
    sprache,
  );
  const preis =
    typeof tool.preis === "number"
      ? tool.preis.toLocaleString(t.sprachkennung, {
          style: "currency",
          currency: "EUR",
        })
      : null;
  return {
    haupt,
    betaDaneben,
    endung,
    groesse,
    preis,
    istKauf: tool.vertrieb === "kauf",
    // Kleine Skripte werden ohne Anmeldung abgegeben (F-404d): Der Knopf
    // führt unmittelbar zur Datei statt über das Anmeldefenster.
    istDirekt: tool.vertrieb === "direkt",
    // Ob überhaupt eine Datei hinterlegt ist. Bei allen übrigen kostenlosen
    // Tools führt der Weg dorthin über die Anmeldung und eine
    // unterschriebene Adresse — siehe DownloadGate.
    hatDatei: Boolean(haupt) || Boolean(tool.datei),
  };
}

/**
 * Name, Kompatibilität, Version und rechts Preis bzw. Dateiangaben.
 * `ebene` bestimmt die Überschrift: h2 auf der Karte, h1 auf der Unterseite.
 */
export function ToolKopf({
  tool,
  releases = null,
  sprache,
  ebene = "h2",
  verweis,
}: {
  tool: ToolData;
  releases?: ToolReleases | null;
  sprache: Sprache;
  ebene?: "h1" | "h2";
  /** Macht den Namen zum Link, z. B. auf die Unterseite. */
  verweis?: string;
}) {
  const t = texte(sprache);
  const name = text(tool.name, sprache);
  const { haupt, betaDaneben, endung, groesse, preis, istKauf } = toolStand(
    tool,
    releases,
    sprache,
  );
  const datum = (iso: string) =>
    new Date(iso).toLocaleDateString(t.sprachkennung, {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  const Ueberschrift = ebene;

  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <Ueberschrift
          className={`display flex flex-wrap items-center gap-x-4 gap-y-2 ${
            ebene === "h1"
              ? "text-[clamp(2.25rem,7vw,5.5rem)]"
              : "text-3xl md:text-4xl"
          }`}
        >
          {verweis ? (
            <Link href={verweis} className="transition-colors hover:text-accent">
              {name}
            </Link>
          ) : (
            name
          )}
          {/* Gibt es nur eine Beta, trägt das ganze Tool das Kennzeichen. */}
          {haupt?.beta && <BetaKennzeichen text={t.beta} />}
        </Ueberschrift>
        <p className="meta mt-2">{text(tool.compatibility, sprache)}</p>
        {haupt && (
          <p className="meta mt-1 text-muted">
            {t.version} {haupt.version} · {datum(haupt.datum)}
          </p>
        )}
        {betaDaneben && (
          <p className="meta mt-2 flex flex-wrap items-center gap-2">
            <BetaKennzeichen text={t.beta} />
            <span>
              {betaDaneben.version}
              {!istKauf && ` ${t.betaVerfuegbar}`}
            </span>
          </p>
        )}
      </div>
      {istKauf
        ? preis && <p className="display text-2xl whitespace-nowrap">{preis}</p>
        : endung && (
            <p className="meta">
              .{endung}
              {groesse && ` · ${groesse}`}
              {typeof tool.downloads === "number" &&
                tool.downloads > 0 &&
                ` · ${tool.downloads.toLocaleString(t.sprachkennung)} ${t.downloads}`}
            </p>
          )}
    </div>
  );
}

/**
 * Download bzw. Kauf, dazu der Spenden- oder Preishinweis (F-404 bis F-408).
 *
 * Kostenlose Tools kosten nichts und sind an keine Zahlung gekoppelt — die
 * Spende bleibt ein freiwilliger Hinweis daneben. Der Download-Link kommt
 * bei größeren Tools über die E-Mail-Anmeldung (F-404n), damit neue
 * Fassungen ihre Nutzer auch erreichen. Kleine Skripte sind davon
 * ausgenommen und laufen mit einem Klick los (F-404d).
 */
export function ToolAktionen({
  tool,
  releases = null,
  standardPaypalLink,
  sprache,
}: {
  tool: ToolData;
  releases?: ToolReleases | null;
  standardPaypalLink: string | null;
  sprache: Sprache;
}) {
  const t = texte(sprache);
  const name = text(tool.name, sprache);
  const { preis, istKauf, istDirekt, hatDatei } = toolStand(
    tool,
    releases,
    sprache,
  );
  const spendenLink = tool.paypalUrl ?? standardPaypalLink;

  if (istKauf) {
    /* Kostenpflichtig: Kauf läuft über die Verkaufsplattform. Dort werden
       Zahlung, Rechnung, Umsatzsteuer und Auslieferung abgewickelt.

       Ohne Kauf-Link bleibt der Preis trotzdem stehen. Das ist kein
       Schoenheitsfehler, sondern Absicht: Paddle gibt den Verkauf erst
       frei, wenn Produkt und Preis öffentlich auf der Seite stehen — der
       Link entsteht also erst nach der Freigabe. */
    return (
      <div>
        <div className="flex flex-wrap items-center gap-4">
          {tool.kaufUrl ? (
            <a
              href={tool.kaufUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="meta rounded-full border border-accent bg-accent px-7 py-3 !text-accent-contrast transition-opacity hover:opacity-85"
            >
              {t.kaufen} {preis && `— ${preis}`}
              <span className="sr-only"> {t.oeffnetNeuerTab}</span>
            </a>
          ) : (
            <>
              <span className="meta rounded-full border border-line px-7 py-3 text-muted">
                {t.verkaufStartet}
              </span>
              <Link
                href={pfad("/contact", sprache)}
                className="meta transition-colors hover:text-accent"
              >
                {t.bescheidBekommen}
              </Link>
            </>
          )}
        </div>

        {/* Keine eigenen AGB und keine eigene Rückgaberichtlinie: Gumroad
            tritt als Verkäufer auf (Merchant of Record), der Kaufvertrag
            kommt dort zustande. Es gelten deshalb die Bedingungen von
            Gumroad — eigene Texte daneben wären irreführend. */}
        <p className="meta mt-4 max-w-lg leading-relaxed">
          {preis && t.preisInklMwst}
          {t.preisHinweis}
        </p>
      </div>
    );
  }

  /* Kostenlos: Link per E-Mail (F-404n) oder unmittelbar (F-404d),
     Spende freiwillig daneben (F-405) */
  return (
    <div>
      <div className="flex flex-wrap items-center gap-4">
        {hatDatei &&
          (istDirekt ? (
            /* Ein gewöhnlicher Link, kein Knopf: Er funktioniert auch ohne
               JavaScript, lässt sich in einem neuen Tab öffnen, und das
               Mitzählen übernimmt die Schnittstelle dahinter (F-410). */
            <a
              href={`/api/download/${tool.slug}`}
              rel="nofollow"
              className="meta rounded-full border border-accent bg-accent px-7 py-3 !text-accent-contrast transition-opacity hover:opacity-85"
            >
              {t.herunterladen}
              <span className="sr-only">: {name}</span>
            </a>
          ) : (
            <DownloadGate
              toolSlug={tool.slug}
              toolName={name}
              sprache={sprache}
            />
          ))}

        {spendenLink && (
          <a
            href={spendenLink}
            target="_blank"
            rel="noopener noreferrer"
            className="meta rounded-full border border-line px-7 py-3 transition-colors hover:border-accent hover:text-accent"
          >
            {t.spendenPayPal}
            <span className="sr-only"> {t.oeffnetNeuerTab}</span>
          </a>
        )}
      </div>

      <p className="meta mt-4 max-w-lg leading-relaxed">{t.spendenHinweis}</p>
    </div>
  );
}

/**
 * Karte für ein Tool in der Übersicht (F-403, F-411).
 *
 * Bewusst knapp: ein Screenshot, die Kurzbeschreibung und der Weg zum
 * Download. Alle Screenshots, die Kurzanleitung und die Installation stehen
 * auf der Unterseite des Tools — die Übersicht soll sich überfliegen lassen.
 */
export function ToolCard({
  tool,
  releases = null,
  standardPaypalLink,
  sprache,
}: {
  tool: ToolData;
  /** Von GitHub, falls das Tool dort liegt. `null` = kein Repo oder nicht erreichbar. */
  releases?: ToolReleases | null;
  standardPaypalLink: string | null;
  sprache: Sprache;
}) {
  const t = texte(sprache);
  const name = text(tool.name, sprache);
  const unterseite = pfad(`/software/${tool.slug}`, sprache);
  // Bildfelder ohne hochgeladene Datei aussortieren, statt abzustürzen.
  const titelbild = (tool.screenshots ?? []).filter(hatBild)[0] ?? null;

  return (
    <article
      id={tool.slug}
      className={`border border-line bg-paper-raised p-6 md:p-10 ${
        titelbild
          ? "grid gap-8 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:gap-10"
          : ""
      }`}
    >
      {/* Das Bild führt ebenfalls zur Unterseite. Für Tastatur und
          Screenreader genügt der Link am Namen, deshalb hier ausgeblendet. */}
      {titelbild && (
        <Link
          href={unterseite}
          className="group block self-start overflow-hidden bg-paper ring-1 ring-line"
          tabIndex={-1}
          aria-hidden="true"
        >
          {/* Ganz zeigen statt beschneiden: Screenshots von Panels sind mal
              hochkant, mal breit, und ein abgeschnittenes Bedienfeld sagt
              wenig. */}
          <div className="relative aspect-[4/3] w-full">
            <Image
              src={urlFor(titelbild).width(900).fit("max").auto("format").url()}
              alt=""
              fill
              sizes="(min-width: 1200px) 440px, (min-width: 768px) 38vw, 90vw"
              className="object-contain p-4 transition-transform duration-500 group-hover:scale-[1.03]"
            />
          </div>
        </Link>
      )}

      <div>
        <ToolKopf
          tool={tool}
          releases={releases}
          sprache={sprache}
          verweis={unterseite}
        />

        <p className="mt-6 max-w-2xl leading-relaxed">
          {text(tool.shortDescription, sprache)}
        </p>

        <div className="mt-8">
          <ToolAktionen
            tool={tool}
            releases={releases}
            standardPaypalLink={standardPaypalLink}
            sprache={sprache}
          />
        </div>

        <Link
          href={unterseite}
          className="meta mt-8 inline-block transition-colors hover:text-accent"
        >
          {t.mehrZumTool} →<span className="sr-only">: {name}</span>
        </Link>
      </div>
    </article>
  );
}

/**
 * Kleines Schild „Beta". Umrandet in der Akzentfarbe statt gefüllt, damit es
 * nicht mit dem Kaufen- oder Download-Knopf verwechselt wird.
 */
function BetaKennzeichen({ text }: { text: string }) {
  return (
    <span className="meta inline-block rounded-full border border-accent px-3 py-1 align-middle text-[0.7rem] leading-none !text-accent">
      {text}
    </span>
  );
}

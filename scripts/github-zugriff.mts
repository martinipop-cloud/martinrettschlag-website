// Prüft, ob die Tools aus dem CMS bei GitHub wirklich erreichbar sind.
//
// Aufruf (im Projektordner):
//   node --env-file=.env.local --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/github-zugriff.mts
//
// Hintergrund: Der Download-Knopf eines Tools verschwindet lautlos, wenn das
// im CMS eingetragene Repository nicht gelesen werden kann. Ein feingranulares
// GitHub-Token hat nur Zugriff auf die Repositories, die beim Anlegen
// ausdrücklich angehakt wurden — ein neu angelegtes Repository ist also nicht
// automatisch dabei, und GitHub antwortet dann mit 404, als gäbe es es nicht.
// Dieses Skript trennt die beiden Fälle, die von außen gleich aussehen:
// „Repository existiert nicht" und „Token darf nicht".

const projekt = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID;
const datensatz = process.env.NEXT_PUBLIC_SANITY_DATASET;
const token = process.env.GITHUB_TOKEN;

if (!projekt || !datensatz) {
  console.error("NEXT_PUBLIC_SANITY_PROJECT_ID oder _DATASET fehlt. Mit --env-file=.env.local aufrufen.");
  process.exit(1);
}

const kopf: Record<string, string> = {
  Accept: "application/vnd.github+json",
  "X-GitHub-Api-Version": "2022-11-28",
  "User-Agent": "website-github-zugriff",
};
if (token) kopf.Authorization = `Bearer ${token}`;

type Tool = {
  name: string;
  slug: string;
  vertrieb: string | null;
  githubRepo: string | null;
  datei: string | null;
};

const abfrage = encodeURIComponent(
  `*[_type == "tool"] | order(order asc){
     "name": name.de, "slug": slug.current, vertrieb, githubRepo,
     "datei": downloadFile.asset->originalFilename
   }`,
);
const antwort = await fetch(
  `https://${projekt}.api.sanity.io/v2024-01-01/data/query/${datensatz}?query=${abfrage}`,
);
const tools: Tool[] = (await antwort.json()).result;

// --- Wem gehört das Token, und was darf es sehen? --------------------------
if (!token) {
  console.log("Kein GITHUB_TOKEN gesetzt — private Repositories sind damit unerreichbar.\n");
} else {
  const wer = await fetch("https://api.github.com/user", { headers: kopf });
  const benutzer = await wer.json();
  const klassisch = wer.headers.get("x-oauth-scopes");
  console.log(`Token gehört zu: ${benutzer.login ?? "(unbekannt — Token ungültig?)"}`);
  console.log(`Art: ${klassisch ? `klassisches Token (Bereiche: ${klassisch || "keine"})` : "feingranulares Token"}`);

  const liste = await fetch("https://api.github.com/user/repos?per_page=100", { headers: kopf });
  const erreichbar = await liste.json();
  if (Array.isArray(erreichbar)) {
    console.log(
      `Erreichbare Repositories (${erreichbar.length}): ${erreichbar.map((r) => r.full_name).join(", ") || "keine"}`,
    );
  }
  console.log();
}

// --- Jedes Tool einzeln ----------------------------------------------------
let probleme = 0;

for (const tool of tools) {
  const art =
    tool.vertrieb === "direkt" ? "ohne Anmeldung" : tool.vertrieb === "kauf" ? "Verkauf" : "mit Anmeldung";
  console.log(`${tool.name} (${tool.slug}, ${art})`);

  if (!tool.githubRepo) {
    console.log(`  kein Repository eingetragen${tool.datei ? `, Datei in Sanity: ${tool.datei}` : ""}`);
    if (!tool.datei && tool.vertrieb !== "kauf") {
      console.log("  ⚠ weder Repository noch Datei — die Karte zeigt keinen Download-Knopf");
      probleme++;
    }
    console.log();
    continue;
  }

  const repo = tool.githubRepo
    .trim()
    .replace(/^https?:\/\/(www\.)?github\.com\//i, "")
    .replace(/^github\.com\//i, "")
    .replace(/\.git$/i, "")
    .split("/")
    .slice(0, 2)
    .join("/");

  const r = await fetch(`https://api.github.com/repos/${repo}/releases?per_page=10`, { headers: kopf });

  if (!r.ok) {
    probleme++;
    console.log(`  ⚠ ${repo}: HTTP ${r.status}`);
    if (r.status === 404) {
      console.log("    Entweder gibt es das Repository unter diesem Namen nicht,");
      console.log("    oder das Token hat keinen Zugriff darauf (siehe Liste oben).");
      console.log("    GitHub antwortet in beiden Fällen mit 404 — das ist Absicht,");
      console.log("    damit sich private Repositories nicht erraten lassen.");
    }
    if (r.status === 401) console.log("    Das Token ist abgelaufen oder zurückgezogen.");
    console.log(`    Rückfall in Sanity: ${tool.datei ?? "keine Datei"}`);
    console.log();
    continue;
  }

  type Release = {
    tag_name: string;
    draft: boolean;
    prerelease: boolean;
    assets: { name: string; size: number; state: string }[];
  };
  const releases: Release[] = await r.json();
  const brauchbar = releases.filter(
    (rel) => !rel.draft && rel.assets.some((a) => a.state === "uploaded"),
  );

  if (brauchbar.length === 0) {
    probleme++;
    console.log(`  ⚠ ${repo}: lesbar, aber kein Release mit angehängter Datei`);
    console.log("    Ein Release anlegen und die ZIP-Datei als Asset anhängen.");
    console.log(`    Rückfall in Sanity: ${tool.datei ?? "keine Datei"}`);
    console.log();
    continue;
  }

  console.log(`  ✓ ${repo}`);
  for (const rel of brauchbar.slice(0, 3)) {
    const datei = rel.assets.find((a) => a.state === "uploaded");
    const kb = datei ? Math.max(1, Math.round(datei.size / 1024)) : 0;
    console.log(`    ${rel.tag_name}${rel.prerelease ? " (Beta)" : ""} — ${datei?.name} · ${kb} KB`);
  }
  console.log();
}

console.log(probleme ? `${probleme} Tool(s) mit Problem.` : "Alle Tools sind erreichbar.");
process.exit(probleme ? 1 : 0);

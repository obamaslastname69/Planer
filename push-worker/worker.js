/* Push-Dienst für den Wochenplaner
   ---------------------------------
   Weckt die App auch dann, wenn sie geschlossen ist. Läuft als Cloudflare
   Worker mit Cron-Auslöser.

   Bewusst sparsam: Der Dienst bekommt NUR Zeitpunkte, zu denen geweckt
   werden soll — keine Titel, keine Orte, keinen Inhalt. Was ansteht, liest
   der Service Worker im Browser aus dem lokalen Speicher. Wer diesen Dienst
   also einsieht, erfährt bestenfalls, DASS um 14:45 etwas ansteht, nie was.

   Die Push-Nachricht selbst ist leer. Das erspart die Verschlüsselung nach
   RFC 8291 und ist hier ausreichend, weil ohnehin nichts zu übertragen ist. */

const b64url = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)))
  .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const textB64url = (s) => b64url(new TextEncoder().encode(s));

/* VAPID-Nachweis: belegt gegenüber dem Push-Dienst des Browsers, dass die
   Nachricht von uns stammt. Gilt zwölf Stunden. */
async function vapidToken(aud, jwkText, subject) {
  const jwk = JSON.parse(jwkText);
  const kopf = textB64url(JSON.stringify({ typ: "JWT", alg: "ES256" }));
  const rumpf = textB64url(JSON.stringify({
    aud,
    exp: Math.floor(Date.now() / 1000) + 12 * 3600,
    sub: subject || "mailto:planer@example.com",
  }));
  const schluessel = await crypto.subtle.importKey(
    "jwk", { ...jwk, key_ops: ["sign"], ext: true },
    { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const signatur = await crypto.subtle.sign(
    { name: "ECDSA", hash: "SHA-256" },
    schluessel, new TextEncoder().encode(`${kopf}.${rumpf}`));
  return `${kopf}.${rumpf}.${b64url(signatur)}`;
}

async function pushSenden(endpoint, env) {
  const aud = new URL(endpoint).origin;
  const token = await vapidToken(aud, env.VAPID_JWK, env.VAPID_SUBJECT);
  return fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `vapid t=${token}, k=${env.VAPID_PUBLIC}`,
      TTL: "180",
      "Content-Length": "0",
    },
  });
}

/* Kurzer Name für einen Endpunkt — dient als Schlüssel im Speicher */
async function kennung(endpoint) {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(endpoint));
  return b64url(hash).slice(0, 24);
}

/* Im selben Speicher liegen inzwischen drei Arten von Einträgen: Geräte
   für den Push-Dienst, Verwaltungswerte mit "_" davor und die
   Dauerzugänge mit "g:" davor. Ein Doppelpunkt kommt in b64url nicht
   vor, die Arten können sich also nie in die Quere kommen. Wer über die
   Push-Geräte läuft, muss den Rest überspringen - sonst zählt die
   Auskunft falsch und der Cron-Lauf liest jede Minute Einträge, die ihn
   nichts angehen. */
const istPushGeraet = (name) => !name.startsWith("_") && !name.startsWith("g:");

/* Vergleich in gleichbleibender Zeit. Ein gewoehnlicher Vergleich bricht
   beim ersten falschen Zeichen ab - aus den Zeitunterschieden liesse sich
   der Schluessel Zeichen fuer Zeichen erraten. */
function gleicherSchluessel(gegeben, erwartet) {
  const a = String(gegeben || "");
  const b = String(erwartet || "");
  if (!b || a.length !== b.length) return false;
  let abweichung = 0;
  for (let i = 0; i < a.length; i++) abweichung |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return abweichung === 0;
}

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

const jsonAntwort = (daten, status) => new Response(JSON.stringify(daten), {
  status: status || 200,
  headers: { ...cors, "content-type": "application/json" },
});

/* ── Dauerhafte Google-Anmeldung ───────────────────────────
   Der Zugang, mit dem die App den Kalender liest, gilt eine Stunde.
   Danach musste man wieder antippen. Google gibt daneben einen
   Erneuerungsschlüssel heraus ("refresh token"), mit dem sich beliebig
   oft ein frischer Zugang holen lässt - aber nur gegen das
   Client-Geheimnis, und das darf niemals in einer Webseite stehen: Die
   Seite liegt offen im Netz, jeder könnte es auslesen.

   Darum dieser Dienst. Er ist der einzige Ort, an dem das Geheimnis
   liegt. Die App schickt ihm den Code von Google, er tauscht ihn gegen
   Zugang und Erneuerungsschlüssel, behält den Schlüssel und gibt der App
   nur den stundenweisen Zugang heraus. Der Erneuerungsschlüssel
   verlässt diesen Dienst nie.

   WICHTIG, sonst ist alles umsonst: Steht die Anwendung in der Google
   Cloud Console noch auf "Testing", verfallen Erneuerungsschlüssel nach
   sieben Tagen. Erst "In production" macht sie dauerhaft. */
const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const GOOGLE_REVOKE_URL = "https://oauth2.googleapis.com/revoke";
/* Ein halbes Jahr ohne Lebenszeichen, dann wird aufgeräumt. Jede
   Erneuerung setzt die Frist zurück - ein Gerät, das in Gebrauch ist,
   verliert den Zugang also nie. */
const GERAET_TTL = 180 * 86400;
/* Mehr Geräte als das besitzt niemand. Die Grenze verhindert, dass sich
   der Speicher mit Einträgen füllt, die nie jemand abruft. */
const GERAETE_MAX = 20;

/* Der Geräteschlüssel ist ein Ausweis: wer ihn hat, bekommt stundenweise
   Zugang zum Kalender. Gespeichert wird deshalb nur sein Abdruck - wer
   den Speicher einsieht, kann daraus keinen gültigen Ausweis bauen. */
async function geraetId(geraet) {
  const hash = await crypto.subtle.digest("SHA-256",
    new TextEncoder().encode("geraet:" + geraet));
  return "g:" + b64url(hash).slice(0, 32);
}

function neuerGeraeteschluessel() {
  const b = new Uint8Array(32);
  crypto.getRandomValues(b);
  return b64url(b);
}

/* Eine Anfrage an Googles Token-Stelle. Client-ID und Geheimnis kommen
   immer von hier, nie von der App. */
async function googleToken(felder, env) {
  let antwort;
  try {
    antwort = await fetch(GOOGLE_TOKEN_URL, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: env.GOOGLE_CLIENT_ID || "",
        client_secret: env.GOOGLE_CLIENT_SECRET || "",
        ...felder,
      }).toString(),
    });
  } catch (e) {
    return { ok: false, status: 0, daten: { error: "google_nicht_erreichbar" } };
  }
  const daten = await antwort.json().catch(() => ({}));
  return { ok: antwort.ok, status: antwort.status, daten };
}

/* Ein Ziel, an das Google zurückschicken darf. Der Tausch gelingt ohnehin
   nur, wenn Google denselben Wert schon bei der Anmeldung gesehen hat -
   die Prüfung hier hält bloß offensichtlichen Unsinn fern. */
function zielErlaubt(ziel) {
  const z = String(ziel || "");
  if (z.length > 300) return false;
  return /^https:\/\/[^\s]+$/.test(z) || /^http:\/\/localhost(:\d+)?\//.test(z);
}

export default {
  async fetch(anfrage, env) {
    if (anfrage.method === "OPTIONS")
      return new Response(null, { headers: cors });

    const pfad = new URL(anfrage.url).pathname;

    if (pfad === "/anmelden" && anfrage.method === "POST") {
      let daten;
      try {
        daten = await anfrage.json();
      } catch (e) {
        return new Response("Ungültige Anfrage", { status: 400, headers: cors });
      }
      const sub = daten && daten.subscription;
      if (!sub || !sub.endpoint)
        return new Response("Keine Anmeldung übergeben", { status: 400, headers: cors });

      /* Nur Zahlen übernehmen und deckeln — hier darf nichts anderes ankommen */
      const zeiten = (Array.isArray(daten.weckzeiten) ? daten.weckzeiten : [])
        .filter((z) => typeof z === "number" && isFinite(z))
        .filter((z) => z > Date.now() - 60000 && z < Date.now() + 60 * 86400000)
        .sort((a, b) => a - b)
        .slice(0, 200);

      const id = await kennung(sub.endpoint);
      await env.PLANER.put(id, JSON.stringify({
        endpoint: sub.endpoint,
        zeiten,
        gesehen: Date.now(),
      }), { expirationTtl: 60 * 86400 });
      return new Response(JSON.stringify({ ok: true, gemerkt: zeiten.length }),
        { headers: { ...cors, "content-type": "application/json" } });
    }

    if (pfad === "/abmelden" && anfrage.method === "POST") {
      const daten = await anfrage.json().catch(() => null);
      if (daten && daten.endpoint)
        await env.PLANER.delete(await kennung(daten.endpoint));
      return new Response(JSON.stringify({ ok: true }),
        { headers: { ...cors, "content-type": "application/json" } });
    }

    /* Auskunft zur Fehlersuche. Verrät bewusst keine Endpunkte — die sind
       so gut wie ein Schlüssel: wer sie hat, kann Nachrichten schicken.
       Die wichtigste Zeile ist "cronLaeuft": steht dort false, wurde der
       Cron-Auslöser nie eingerichtet, und dann kann nie etwas ankommen. */
    if (pfad === "/status") {
      const liste = await env.PLANER.list();
      const geraete = liste.keys.filter((k) => istPushGeraet(k.name));
      let offeneZeiten = 0;
      let naechste = null;
      for (const eintrag of geraete) {
        const roh = await env.PLANER.get(eintrag.name);
        if (!roh) continue;
        let satz;
        try { satz = JSON.parse(roh); } catch (e) { continue; }
        const zeiten = satz.zeiten || [];
        offeneZeiten += zeiten.length;
        for (const z of zeiten)
          if (z > Date.now() && (naechste === null || z < naechste)) naechste = z;
      }
      const letzterLauf = Number(await env.PLANER.get("_letzterLauf")) || 0;
      const her = letzterLauf ? Math.round((Date.now() - letzterLauf) / 1000) : null;
      return new Response(JSON.stringify({
        angemeldeteGeraete: geraete.length,
        offeneWeckzeiten: offeneZeiten,
        naechsteWeckzeitIn: naechste ? Math.round((naechste - Date.now()) / 60000) + " Minuten" : null,
        cronLaeuft: her !== null && her < 300,
        letzterCronLaufVorSekunden: her,
        schluesselHinterlegt: !!env.VAPID_JWK,
        oeffentlicherSchluesselHinterlegt: !!env.VAPID_PUBLIC,
        /* Für die dauerhafte Anmeldung. Stehen beide auf true und
           dauerhaftAngemeldeteGeraete auf mindestens 1, ist das ständige
           Antippen Geschichte. Die Werte verraten nichts Geheimes -
           nur, DASS etwas hinterlegt ist. */
        kalenderClientIdHinterlegt: !!env.GOOGLE_CLIENT_ID,
        kalenderGeheimnisHinterlegt: !!env.GOOGLE_CLIENT_SECRET,
        dauerhaftAngemeldeteGeraete: liste.keys.filter((k) => k.name.startsWith("g:")).length,
      }, null, 2), { headers: { ...cors, "content-type": "application/json" } });
    }

    /* Sofort eine Nachricht schicken, ohne auf eine Weckzeit zu warten.
       Verlangt den eigenen Endpunkt — nur wer ihn kennt, also das Gerät
       selbst, kann sich damit eine Nachricht schicken. */
    if (pfad === "/test" && anfrage.method === "POST") {
      const daten = await anfrage.json().catch(() => null);
      if (!daten || !daten.endpoint)
        return new Response("Endpunkt fehlt", { status: 400, headers: cors });
      const id = await kennung(daten.endpoint);
      if (!(await env.PLANER.get(id)))
        return new Response(JSON.stringify({ ok: false, grund: "Dieses Gerät ist nicht angemeldet" }),
          { status: 404, headers: { ...cors, "content-type": "application/json" } });
      let antwort;
      try {
        antwort = await pushSenden(daten.endpoint, env);
      } catch (e) {
        return new Response(JSON.stringify({ ok: false, grund: String(e && e.message || e) }),
          { status: 500, headers: { ...cors, "content-type": "application/json" } });
      }
      return new Response(JSON.stringify({ ok: antwort.ok, status: antwort.status }),
        { headers: { ...cors, "content-type": "application/json" } });
    }

    /* ── Postfach ──────────────────────────────────────────
       Ein Skript im Google-Konto des Nutzers sieht alle paar Minuten
       nach und meldet hierher, was eingegangen ist. Gespeichert werden
       nur Absender, Betreff und Zeit - nie der Inhalt.

       Beide Wege verlangen denselben Schluessel. Ohne ihn koennte sonst
       jeder, der die Adresse kennt, die Betreffzeilen mitlesen oder
       falsche Meldungen einschleusen - der Dienst ist oeffentlich
       erreichbar. Verglichen wird in gleichbleibender Zeit, damit sich
       der Schluessel nicht zeichenweise erraten laesst. */
    if (pfad === "/mail/melden" && anfrage.method === "POST") {
      const daten = await anfrage.json().catch(() => null);
      if (!daten || !gleicherSchluessel(daten.schluessel, env.POSTFACH_SCHLUESSEL))
        return new Response("Nicht berechtigt", { status: 403, headers: cors });

      const herein = Array.isArray(daten.mails) ? daten.mails : [];
      const alt = JSON.parse((await env.PLANER.get("_mails")) || "[]");
      const nach = {};
      for (const m of alt) nach[m.id] = m;
      let neu = 0;
      for (const m of herein.slice(0, 50)) {
        if (!m || !m.id || nach[m.id]) continue;
        nach[m.id] = {
          id: String(m.id).slice(0, 80),
          von: String(m.von || "").slice(0, 120),
          betreff: String(m.betreff || "").slice(0, 200),
          zeit: Number(m.zeit) || Date.now(),
        };
        neu++;
      }
      /* Nur die juengsten behalten - das hier ist ein Briefkasten, kein Archiv */
      const liste = Object.keys(nach).map((k) => nach[k])
        .sort((a, b) => b.zeit - a.zeit)
        .slice(0, 50);
      await env.PLANER.put("_mails", JSON.stringify(liste), { expirationTtl: 30 * 86400 });
      return new Response(JSON.stringify({ ok: true, neu: neu, gesamt: liste.length }),
        { headers: { ...cors, "content-type": "application/json" } });
    }

    /* ── Dauerhafte Anmeldung: einmal eintauschen ──────────
       Die App hat gerade eine Anmeldung bei Google abgeschlossen und
       bringt den Code mit. Wer hier ankommt, hat also eben seine
       Erlaubnis gegeben - deshalb braucht dieser Weg keinen eigenen
       Schlüssel. Ohne Code kommt niemand durch, und ein Code lässt sich
       nur einmal und nur mit dem Geheimnis einlösen, das hier liegt. */
    if (pfad === "/kalender/tausch" && anfrage.method === "POST") {
      if (!env.GOOGLE_CLIENT_SECRET || !env.GOOGLE_CLIENT_ID)
        return jsonAntwort({ ok: false, grund: "kein_geheimnis" }, 503);
      const daten = await anfrage.json().catch(() => null);
      const code = daten && String(daten.code || "");
      const verifier = daten && String(daten.verifier || "");
      const ziel = daten && String(daten.ziel || "");
      if (!code || !verifier || !ziel)
        return jsonAntwort({ ok: false, grund: "unvollstaendig" }, 400);
      if (!zielErlaubt(ziel))
        return jsonAntwort({ ok: false, grund: "ziel_unzulaessig" }, 400);

      const { ok, daten: g } = await googleToken({
        grant_type: "authorization_code",
        code,
        code_verifier: verifier,
        redirect_uri: ziel,
      }, env);
      if (!ok || !g.access_token)
        return jsonAntwort({ ok: false, grund: g.error || "tausch_gescheitert" }, 400);
      /* Ohne Erneuerungsschlüssel war die ganze Übung sinnlos. Google gibt
         ihn nur heraus, wenn die App access_type=offline UND prompt=consent
         geschickt hat - sonst gilt die Erlaubnis als schon erteilt und es
         kommt bloß ein stündlicher Zugang zurück. */
      if (!g.refresh_token)
        return jsonAntwort({ ok: false, grund: "kein_dauerzugang" }, 400);

      /* Platz machen, falls sich über die Jahre Altgeräte angesammelt haben */
      const vorhanden = await env.PLANER.list({ prefix: "g:" });
      if (vorhanden.keys.length >= GERAETE_MAX) {
        const aeltestes = vorhanden.keys
          .slice()
          .sort((a, b) => ((a.metadata && a.metadata.gesehen) || 0)
            - ((b.metadata && b.metadata.gesehen) || 0))[0];
        if (aeltestes) await env.PLANER.delete(aeltestes.name);
      }

      const geraet = neuerGeraeteschluessel();
      const jetzt = Date.now();
      await env.PLANER.put(await geraetId(geraet), JSON.stringify({
        erneuerung: g.refresh_token,
        angelegt: jetzt,
        gesehen: jetzt,
      }), { metadata: { gesehen: jetzt }, expirationTtl: GERAET_TTL });

      return jsonAntwort({
        ok: true,
        geraet,
        token: g.access_token,
        gueltig: Number(g.expires_in) || 3600,
      });
    }

    /* ── Dauerhafte Anmeldung: frischen Zugang holen ───────
       Das ist der Weg, der das ständige Antippen ersetzt. Der
       Geräteschlüssel ist der ganze Ausweis. */
    if (pfad === "/kalender/frisch" && anfrage.method === "POST") {
      if (!env.GOOGLE_CLIENT_SECRET || !env.GOOGLE_CLIENT_ID)
        return jsonAntwort({ ok: false, grund: "kein_geheimnis" }, 503);
      const daten = await anfrage.json().catch(() => null);
      const geraet = daten && String(daten.geraet || "");
      if (!geraet) return jsonAntwort({ ok: false, grund: "unvollstaendig" }, 400);

      const id = await geraetId(geraet);
      const roh = await env.PLANER.get(id);
      if (!roh) return jsonAntwort({ ok: false, grund: "neu_anmelden" }, 401);
      let satz;
      try { satz = JSON.parse(roh); } catch (e) {
        await env.PLANER.delete(id);
        return jsonAntwort({ ok: false, grund: "neu_anmelden" }, 401);
      }

      const { ok, daten: g } = await googleToken({
        grant_type: "refresh_token",
        refresh_token: satz.erneuerung,
      }, env);
      if (!ok || !g.access_token) {
        /* invalid_grant heißt: der Erneuerungsschlüssel gilt nicht mehr -
           Erlaubnis entzogen, Passwort geändert, oder die Anwendung steht
           bei Google auf "Testing" und die sieben Tage sind um. Dann ist
           er wertlos und wird weggeräumt, statt es ewig weiter zu
           versuchen. Alles andere kann ein vorübergehender Aussetzer
           sein, da bleibt er liegen. */
        if (g.error === "invalid_grant") {
          await env.PLANER.delete(id);
          return jsonAntwort({ ok: false, grund: "neu_anmelden" }, 401);
        }
        return jsonAntwort({ ok: false, grund: g.error || "google_fehler" }, 502);
      }

      /* Gleitende Frist: Ein Gerät, das sich meldet, bleibt bekannt.
         Google schickt gelegentlich einen neuen Erneuerungsschlüssel
         mit - dann gilt ab jetzt der. */
      const jetzt = Date.now();
      await env.PLANER.put(id, JSON.stringify({
        ...satz,
        erneuerung: g.refresh_token || satz.erneuerung,
        gesehen: jetzt,
      }), { metadata: { gesehen: jetzt }, expirationTtl: GERAET_TTL });

      return jsonAntwort({
        ok: true,
        token: g.access_token,
        gueltig: Number(g.expires_in) || 3600,
      });
    }

    /* Abmelden: hier UND bei Google. Nur zu vergessen hieße, dass die
       Erlaubnis bei Google weiter steht. */
    if (pfad === "/kalender/abmelden" && anfrage.method === "POST") {
      const daten = await anfrage.json().catch(() => null);
      const geraet = daten && String(daten.geraet || "");
      if (!geraet) return jsonAntwort({ ok: false, grund: "unvollstaendig" }, 400);
      const id = await geraetId(geraet);
      const roh = await env.PLANER.get(id);
      let widerrufen = false;
      if (roh) {
        let satz = null;
        try { satz = JSON.parse(roh); } catch (e) { }
        if (satz && satz.erneuerung) {
          try {
            const a = await fetch(GOOGLE_REVOKE_URL, {
              method: "POST",
              headers: { "content-type": "application/x-www-form-urlencoded" },
              body: new URLSearchParams({ token: satz.erneuerung }).toString(),
            });
            widerrufen = a.ok;
          } catch (e) { }
        }
        await env.PLANER.delete(id);
      }
      return jsonAntwort({ ok: true, widerrufen });
    }

    if (pfad === "/mail/liste") {
      const url = new URL(anfrage.url);
      if (!gleicherSchluessel(url.searchParams.get("schluessel"), env.POSTFACH_SCHLUESSEL))
        return new Response("Nicht berechtigt", { status: 403, headers: cors });
      const liste = JSON.parse((await env.PLANER.get("_mails")) || "[]");
      return new Response(JSON.stringify({ mails: liste }),
        { headers: { ...cors, "content-type": "application/json" } });
    }

    return new Response("Push-Dienst des Wochenplaners", { headers: cors });
  },

  /* Läuft laut wrangler.toml jede Minute */
  async scheduled(ereignis, env, ctx) {
    ctx.waitUntil((async () => {
      const jetzt = Date.now();
      /* Festhalten, dass der Cron läuft — sonst lässt sich von außen nicht
         unterscheiden, ob nichts fällig war oder ob nie jemand nachsieht. */
      await env.PLANER.put("_letzterLauf", String(jetzt), { expirationTtl: 7 * 86400 });
      const liste = await env.PLANER.list();
      for (const eintrag of liste.keys) {
        if (!istPushGeraet(eintrag.name)) continue; /* Verwaltung und Dauerzugänge */
        const roh = await env.PLANER.get(eintrag.name);
        if (!roh) continue;
        let satz;
        try {
          satz = JSON.parse(roh);
        } catch (e) { continue; }

        /* Fällig ist alles, was gerade dran ist oder knapp verpasst wurde —
           ein Cron-Lauf kann sich um eine Minute verspäten. */
        const faellig = (satz.zeiten || []).filter((z) => z <= jetzt + 30000 && z > jetzt - 180000);
        if (!faellig.length) continue;

        const antwort = await pushSenden(satz.endpoint, env);
        /* 404/410: Der Browser kennt diese Anmeldung nicht mehr */
        if (antwort.status === 404 || antwort.status === 410) {
          await env.PLANER.delete(eintrag.name);
          continue;
        }
        const rest = (satz.zeiten || []).filter((z) => z > jetzt + 30000);
        await env.PLANER.put(eintrag.name, JSON.stringify({ ...satz, zeiten: rest }),
          { expirationTtl: 60 * 86400 });
      }
    })());
  },
};

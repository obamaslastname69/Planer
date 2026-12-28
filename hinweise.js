/* ════════════════════════════════════════════════════════════
   Erinnerungen — das Stück, das App und Hintergrunddienst teilen

   Diese Datei läuft an zwei Orten: in der App (index.html) und im
   Hintergrunddienst (sw.js). Was ansteht, liegt in einem kleinen Speicher
   auf dem Gerät, und beide arbeiten mit demselben. Wer eine Erinnerung
   zeigt, hakt sie dort ab. Deshalb kommt sie genau einmal — egal, ob die
   offene App schneller war oder der Weckruf von außen.

   Ein Eintrag:
     id         eindeutig je Termin und Tag
     art        "termin", "kalender", "gewohnheit" oder "fokus"
     weckzeit   wann es klingeln soll        (Millisekunden seit 1970)
     beginn     wann es losgeht
     ende       wann es vorbei ist
     titel, ort
     gezeigt    wann gezeigt — fehlt, solange es noch aussteht

   Einträge mit "_" am Anfang der id sind Merkzettel (Adresse des
   Dienstes, Probelauf, Handgriffe) und keine Erinnerungen.

   In der eigenen Android-App spielt der Speicher keine Rolle: Dort stellt
   die App die Wecker selbst, siehe android/…/Wecker.java. Text und Regeln
   sind dort dieselben — wer hier etwas ändert, ändert es auch dort.
   ════════════════════════════════════════════════════════════ */
(function (welt) {
    "use strict";
    const MIN = 60000;
    /* So lange wird eine verpasste Erinnerung noch nachgereicht. Der Dienst
       hebt seinen Weckruf genauso lange auf (TTL in push-worker/worker.js). */
    const NACHFRIST = 60 * MIN;
    /* Der Dienst klopft bis zu einer halben Minute zu früh an. Das gilt nur
       für den Weckruf von außen — die offene App wartet auf die Sekunde. */
    const VORGRIFF = 45000;
    const SPAETER = "~spaeter";
    const LADEN = "termine";
    const istZettel = (e) => String(e.id).charAt(0) === "_";
    const zwei = (n) => String(n).padStart(2, "0");

    /* ── Zeit ──────────────────────────────────────────────── */
    /* Tag und Minuten seit Mitternacht als Zeitpunkt. Gerechnet wird auf der
       Wanduhr: "Mitternacht plus zehn Stunden" läge an den beiden Tagen der
       Zeitumstellung um eine Stunde daneben. */
    function zeitpunkt(tag, minuten) {
        const [j, m, t] = String(tag).split("-").map(Number);
        return new Date(j, m - 1, t, 0, minuten).getTime();
    }
    function uhr(ms) {
        const d = new Date(ms);
        return zwei(d.getHours()) + ":" + zwei(d.getMinutes());
    }
    function dauerWort(min) {
        if (min < 60)
            return min + " Min.";
        return Math.floor(min / 60) + " Std." + (min % 60 ? " " + (min % 60) + " Min." : "");
    }

    /* ── Was darauf steht ──────────────────────────────────── */
    /* "in 10 Min. · 14:45–16:15 · HS 3". Wie lange es noch dauert, wird beim
       Zeigen gerechnet und nicht beim Stellen: Kommt der Weckruf später an,
       stimmt es trotzdem. */
    function text(e, jetzt) {
        if (!e.beginn || e.art === "fokus")
            return e.text || "";
        if (e.art === "gewohnheit")
            return "Gewohnheit · " + uhr(e.beginn);
        const min = Math.round((e.beginn - jetzt) / MIN);
        const wann = min > 0 ? "in " + dauerWort(min) : min > -2 ? "jetzt" : "läuft seit " + dauerWort(-min);
        const von = uhr(e.beginn) + (e.ende > e.beginn ? "–" + uhr(e.ende) : "");
        return [wann, von, e.ort].filter(Boolean).join(" · ");
    }
    /* Hat die Erinnerung noch einen Sinn? Ein Termin, bis er vorbei ist;
       eine Gewohnheit, solange der Tag läuft. */
    function brauchbar(e, jetzt) {
        const beginn = e.beginn || e.weckzeit;
        if (e.art === "gewohnheit") {
            const d = new Date(beginn);
            return jetzt < new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime();
        }
        return jetzt < Math.max(e.ende || 0, beginn + 5 * MIN);
    }

    /* ── Nochmal erinnern ──────────────────────────────────── */
    /* 0 heißt: zu Beginn. Sonst die Minuten von jetzt an. */
    function spaeterWahl(e, jetzt) {
        if (e.art === "gewohnheit")
            return 30;
        return e.beginn - jetzt >= 3 * MIN ? 0 : 10;
    }
    const spaeterWort = (wahl) => (wahl ? "In " + wahl + " Min. nochmal" : "Zu Beginn nochmal");
    /* Auf die volle Minute gerundet — in dem Takt sieht der Dienst nach */
    function spaeterZeit(e, wahl, jetzt) {
        if (!wahl && e.beginn > jetzt + 30000)
            return e.beginn;
        return Math.ceil((jetzt + (wahl || 10) * MIN) / MIN) * MIN;
    }

    /* ── Die Liste pflegen ─────────────────────────────────── */
    /* Die neue Liste ersetzt die alte. Zwei Dinge überleben: das Häkchen
       "schon gezeigt", solange sich die Weckzeit nicht geändert hat, und was
       auf später verschoben wurde. Ist der Termin inzwischen gelöscht,
       erledigt oder verlegt, ist auch die verschobene Erinnerung hinfällig. */
    function mischen(alt, neu, jetzt) {
        const frueher = new Map(alt.map((e) => [e.id, e]));
        const raus = [];
        for (const e of neu) {
            const a = frueher.get(e.id);
            const eintrag = { ...e };
            if (a && a.weckzeit === e.weckzeit) {
                if (a.gezeigt)
                    eintrag.gezeigt = a.gezeigt;
            }
            else if (e.weckzeit <= jetzt) {
                /* Gerade erst eingetragen und die Weckzeit ist schon vorbei:
                   Wer den Termin eben getippt hat, weiß von ihm. */
                eintrag.gezeigt = jetzt;
            }
            raus.push(eintrag);
            const s = frueher.get(e.id + SPAETER);
            if (s && s.beginn === e.beginn && !s.gezeigt && s.weckzeit > jetzt - NACHFRIST)
                raus.push({ ...e, id: s.id, weckzeit: s.weckzeit });
        }
        return raus;
    }
    function faellige(eintraege, jetzt, frist, vorgriff) {
        return eintraege
            .filter((e) => !istZettel(e) && !e.gezeigt
            && e.weckzeit <= jetzt + (vorgriff || 0) && e.weckzeit > jetzt - (frist || NACHFRIST)
            && brauchbar(e, jetzt))
            .sort((a, b) => a.weckzeit - b.weckzeit);
    }
    /* Was noch kommt, der Reihe nach */
    function kommende(eintraege, jetzt) {
        return eintraege
            .filter((e) => !istZettel(e) && !e.gezeigt && e.weckzeit > jetzt)
            .sort((a, b) => a.weckzeit - b.weckzeit);
    }
    /* Für den Dienst: nur Zeitpunkte, jeder einmal. Zwei Termine zur selben
       Zeit brauchen nur einen Weckruf. */
    function weckzeiten(eintraege, jetzt) {
        return Array.from(new Set(kommende(eintraege, jetzt).map((e) => e.weckzeit))).slice(0, 200);
    }

    /* ── Speicher ──────────────────────────────────────────── */
    function oeffnen() {
        return new Promise((fertig, schief) => {
            const a = indexedDB.open("planer-hinweise", 1);
            a.onupgradeneeded = () => {
                if (!a.result.objectStoreNames.contains(LADEN))
                    a.result.createObjectStore(LADEN, { keyPath: "id" });
            };
            a.onsuccess = () => fertig(a.result);
            a.onerror = () => schief(a.error);
        });
    }
    /* Alles in EINEM Vorgang lesen und schreiben. Solange er läuft, kommt
       niemand dazwischen — darauf verlässt sich das Abhaken: Greifen App und
       Hintergrunddienst gleichzeitig zu, bekommt nur einer die Erinnerung. */
    async function imSpeicher(tun) {
        const db = await oeffnen();
        try {
            return await new Promise((fertig, schief) => {
                const t = db.transaction(LADEN, "readwrite");
                const laden = t.objectStore(LADEN);
                let ergebnis;
                t.oncomplete = () => fertig(ergebnis);
                t.onerror = t.onabort = () => schief(t.error);
                const a = laden.getAll();
                a.onsuccess = () => { ergebnis = tun(laden, a.result || []); };
            });
        }
        finally {
            db.close();
        }
    }
    const alle = () => imSpeicher((_, stand) => stand.filter((e) => !istZettel(e)));
    const ablegen = (neu, jetzt) => imSpeicher((laden, stand) => {
        const alt = stand.filter((e) => !istZettel(e));
        const liste = mischen(alt, neu, jetzt);
        const bleibt = new Set(liste.map((e) => e.id));
        for (const e of alt)
            if (!bleibt.has(e.id))
                laden.delete(e.id);
        for (const e of liste)
            laden.put(e);
        return liste;
    });
    const nehmen = (jetzt, frist, vorgriff) => imSpeicher((laden, stand) => {
        const dran = faellige(stand, jetzt, frist, vorgriff);
        for (const e of dran)
            laden.put({ ...e, gezeigt: jetzt });
        return dran;
    });
    const zettel = (id) => imSpeicher((_, stand) => stand.find((e) => e.id === id) || null);
    const zettelSchreiben = (id, werte) => imSpeicher((laden) => { laden.put({ ...werte, id: id }); });
    /* Handgriffe bleiben liegen, bis sie jemand abholt */
    const leeren = () => imSpeicher((laden, stand) => {
        for (const e of stand)
            if (e.id !== "_handgriffe")
                laden.delete(e.id);
    });
    /* Handgriffe am Hinweis ("Erledigt") gehören in den Planer. Der ist
       vielleicht gerade zu — also aufschreiben, er holt sie sich. */
    const handgriffDazu = (griff) => imSpeicher((laden, stand) => {
        const z = stand.find((e) => e.id === "_handgriffe") || { id: "_handgriffe", liste: [] };
        laden.put({ ...z, liste: [...z.liste, griff].slice(-50) });
    });
    const handgriffeHolen = () => imSpeicher((laden, stand) => {
        const z = stand.find((e) => e.id === "_handgriffe");
        if (z)
            laden.delete(z.id);
        return (z && z.liste) || [];
    });

    /* ── Zeigen ────────────────────────────────────────────── */
    function anzeige(e, jetzt) {
        const wahl = spaeterWahl(e, jetzt);
        const knoepfe = [];
        if (e.art === "gewohnheit")
            knoepfe.push({ action: "erledigt", title: "Erledigt" });
        if (e.beginn && e.art !== "fokus")
            knoepfe.push({ action: "spaeter", title: spaeterWort(wahl) });
        return {
            titel: e.titel || "Termin",
            optionen: {
                body: text(e, jetzt),
                icon: "icon-192.png",
                /* Android zeigt das Zeichen oben in der Statusleiste und färbt
                   es selbst ein. Mit dem bunten App-Bild war dort ein weißes
                   Quadrat. */
                badge: "hinweis-symbol.png",
                tag: "planer-" + e.id,
                /* Ohne das bliebe ein zweiter Hinweis zum selben Termin stumm */
                renotify: true,
                vibrate: [140, 70, 140],
                lang: "de",
                actions: knoepfe,
                data: { eintrag: e, wahl: wahl, ende: e.ende || 0 },
            },
        };
    }
    async function zeige(reg, e, jetzt) {
        const { titel, optionen } = anzeige(e, jetzt);
        if (reg && reg.active)
            return reg.showNotification(titel, optionen);
        /* Ohne Hintergrunddienst geht nur die einfache Form, und die kennt
           keine Knöpfe */
        delete optionen.actions;
        return new Notification(titel, optionen);
    }
    /* Was vorbei ist, muss nicht in der Leiste liegen bleiben */
    async function aufraeumen(reg, jetzt) {
        if (!reg || !reg.getNotifications)
            return;
        for (const n of await reg.getNotifications())
            if (n.data && n.data.ende && n.data.ende < jetzt)
                n.close();
    }
    async function zeigeFaellige(reg, wie) {
        const jetzt = Date.now();
        const { frist, vorgriff, sichtbar } = wie || {};
        const dran = await nehmen(jetzt, frist, vorgriff);
        for (const e of dran) {
            /* Ist die App offen, klingelt der Fokus-Timer dort selbst */
            if (e.art === "fokus" && sichtbar)
                continue;
            await zeige(reg, e, jetzt);
        }
        await aufraeumen(reg, jetzt).catch(() => { });
        return dran;
    }

    /* ── Der Dienst, der von außen weckt ───────────────────── */
    function schluesselBytes(s) {
        const roh = atob(String(s).replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (s.length % 4)) % 4));
        return Uint8Array.from(roh, (c) => c.charCodeAt(0));
    }
    async function anmeldung(reg, schluessel) {
        let sub = await reg.pushManager.getSubscription();
        const soll = schluesselBytes(schluessel);
        /* Eine Anmeldung gilt nur für den Schlüssel, mit dem sie entstand.
           Passt er nicht mehr, wird jeder Weckruf abgelehnt — also neu. */
        const ist = sub && sub.options && sub.options.applicationServerKey;
        if (ist && new Uint8Array(ist).join() !== soll.join()) {
            await sub.unsubscribe();
            sub = null;
        }
        return sub || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: soll });
    }
    const adresseZu = (dienst, pfad) => String(dienst.adresse).replace(/\/$/, "") + pfad;
    /* Die nächsten Weckzeiten hinschicken. Titel bleiben ausdrücklich hier.
       Hat sich nichts geändert, bleibt die Leitung still: Jede Meldung kostet
       beim Dienst einen Schreibvorgang, und die sind am Tag gezählt. */
    async function dienstMelden(reg, dienst, sofort) {
        const sub = await anmeldung(reg, dienst.schluessel);
        const jetzt = Date.now();
        const zeiten = weckzeiten(await alle(), jetzt);
        const alt = await zettel("_dienst");
        if (!sofort && alt && alt.endpoint === sub.endpoint && jetzt - alt.zeit < 12 * 60 * MIN
            && alt.zeiten.filter((z) => z > jetzt).join() === zeiten.join())
            return { ok: true, gleich: true, fassung: alt.fassung };
        /* Als schlichter Text, nicht als JSON ausgewiesen: Dann fragt der
           Browser nicht erst um Erlaubnis und die Meldung geht auch noch
           hinaus, während die App schon geschlossen wird. */
        const antwort = await fetch(adresseZu(dienst, "/anmelden"), {
            method: "POST", keepalive: true,
            body: JSON.stringify({ subscription: sub.toJSON ? sub.toJSON() : sub, weckzeiten: zeiten }),
        });
        const daten = await antwort.json().catch(() => null);
        if (!antwort.ok || !daten || !daten.ok)
            throw new Error((daten && daten.grund) || "http " + antwort.status);
        /* Die erste Fassung des Dienstes sagt nicht, welche sie ist */
        const fassung = daten.fassung || 1;
        await zettelSchreiben("_dienst", {
            adresse: dienst.adresse, schluessel: dienst.schluessel,
            endpoint: sub.endpoint, zeiten: zeiten, zeit: jetzt, fassung: fassung,
        });
        return { ok: true, gleich: false, fassung: fassung };
    }
    /* Ausschalten heißt: Der Dienst vergisst dieses Gerät, und hier bleibt
       nichts liegen, was noch klingeln könnte. */
    async function abmelden(reg, dienst) {
        await leeren().catch(() => { });
        const sub = reg && reg.pushManager && await reg.pushManager.getSubscription();
        if (!sub)
            return;
        await fetch(adresseZu(dienst, "/abmelden"), {
            method: "POST", keepalive: true, body: JSON.stringify({ endpoint: sub.endpoint }),
        }).catch(() => { });
        await sub.unsubscribe();
    }

    /* ── Ereignisse im Hintergrunddienst ───────────────────── */
    const fensterVon = async (sw) => (await sw.clients.matchAll({ type: "window", includeUncontrolled: true }))
        .filter((f) => f.url.indexOf(sw.registration.scope) === 0);
    async function sagDerApp(sw, was) {
        for (const f of await fensterVon(sw))
            f.postMessage({ planerHinweis: was });
    }
    /* Der Dienst hat angeklopft. Mehr als das sagt er nicht — was ansteht,
       steht hier im Gerät. */
    async function beiWeckruf(sw) {
        const reg = sw.registration;
        const sichtbar = (await fensterVon(sw)).some((f) => f.visibilityState === "visible");
        let gelesen = true, dran = [], probe = null, vorrat = 0;
        try {
            probe = await zettel("_probe");
            dran = await zeigeFaellige(reg, { sichtbar: sichtbar, vorgriff: VORGRIFF });
            vorrat = (await alle()).length;
        }
        catch (e) {
            gelesen = false;
        }
        if (probe && !probe.angekommen && Date.now() - probe.zeit < 3 * MIN) {
            await zettelSchreiben("_probe", { ...probe, angekommen: Date.now() });
            await reg.showNotification("Klappt!", {
                body: "So kommt eine Erinnerung an — auch wenn der Planer zu ist.",
                icon: "icon-192.png", badge: "hinweis-symbol.png", tag: "planer-probe", renotify: true, lang: "de",
            });
            return;
        }
        if (dran.length) {
            await sagDerApp(sw, "gezeigt");
            return;
        }
        /* Nichts fällig: Die offene App war schneller, oder der Termin ist
           gerade gelöscht worden. Dann ist Schweigen richtig — "Gleich geht
           etwas los" ohne zu sagen was hat noch niemandem geholfen. */
        if (gelesen && vorrat)
            return;
        /* Der Speicher ist leer oder kaputt. Das muss man wissen, sonst
           wartet man vergeblich auf den nächsten Hinweis. */
        await reg.showNotification("Schau kurz in den Planer", {
            body: "Es steht etwas an, aber was, ist auf diesem Gerät nicht mehr gespeichert. Einmal öffnen genügt.",
            icon: "icon-192.png", badge: "hinweis-symbol.png", tag: "planer-allgemein", lang: "de",
        });
    }
    async function beiTipp(sw, ereignis) {
        const hinweis = ereignis.notification;
        const e = hinweis.data && hinweis.data.eintrag;
        hinweis.close();
        if (e && ereignis.action === "erledigt") {
            await handgriffDazu({ was: "erledigt", art: e.art, routine: e.routine, tag: e.tag });
            await sagDerApp(sw, "handgriff");
            return;
        }
        if (e && ereignis.action === "spaeter") {
            const jetzt = Date.now();
            const basis = String(e.id).replace(SPAETER, "");
            const neu = { ...e, id: basis + SPAETER, weckzeit: spaeterZeit(e, hinweis.data.wahl, jetzt) };
            delete neu.gezeigt;
            await imSpeicher((laden) => { laden.put(neu); });
            await sagDerApp(sw, "gestellt");
            const dienst = await zettel("_dienst");
            if (dienst)
                await dienstMelden(sw.registration, dienst);
            return;
        }
        for (const f of await fensterVon(sw))
            if ("focus" in f)
                return f.focus();
        if (sw.clients.openWindow)
            return sw.clients.openWindow("./index.html");
    }
    /* Der Browser hat die Anmeldung ausgetauscht. Ohne neue Meldung ginge
       jeder Weckruf ab jetzt ins Leere. */
    async function beiNeuerAnmeldung(sw) {
        const dienst = await zettel("_dienst");
        if (dienst)
            await dienstMelden(sw.registration, dienst, true);
    }

    welt.Hinweise = {
        NACHFRIST, SPAETER, zeitpunkt, uhr, dauerWort, text, brauchbar, spaeterWahl, spaeterWort, spaeterZeit,
        mischen, faellige, kommende, weckzeiten, anzeige, alle, ablegen, nehmen, zettel, zettelSchreiben, leeren,
        handgriffDazu, handgriffeHolen, zeige, zeigeFaellige, anmeldung, dienstMelden, abmelden,
        beiWeckruf, beiTipp, beiNeuerAnmeldung,
    };
})(typeof self !== "undefined" ? self : this);

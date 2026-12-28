# Push-Dienst einrichten

Damit der Planer dich auch dann erinnert, wenn er geschlossen ist.

Alles im Browser — **nichts zu installieren**, kein Node nötig.

**Warum das nötig ist:** Eine Webseite kann sich nicht selbst wecken. Es
muss jemand von außen anklopfen. Dieser kleine Dienst ist dieser Jemand.

**Was er über dich erfährt:** nur Zeitpunkte — „wecke das Gerät um 14:45".
Keine Titel, keine Orte, keinen Inhalt. Was ansteht, liest der Planer beim
Aufwachen aus deinem Gerät.

**Kosten:** keine. Die kostenlose Stufe reicht.

**In der eigenen Android-App braucht es das alles nicht:** Dort stellt das
Handy die Wecker selbst. Der Dienst ist für den Planer im Browser da.

Rechne mit zehn Minuten.

---

## 1. Konto anlegen

[dash.cloudflare.com/sign-up](https://dash.cloudflare.com/sign-up) —
Mailadresse und Passwort genügen, keine Zahlungsdaten. Mail bestätigen.

## 2. Speicher anlegen

Links im Menü **Storage & Databases → KV**, dann **Create instance**.

Als Namen genau `PLANER` eintragen, anlegen.

## 3. Worker anlegen

Links **Compute (Workers) → Workers & Pages**, dann **Create** →
**Start with Hello World** → **Deploy**.

Als Namen `planer-push` eintragen (dann heißt deine Adresse später
`planer-push.…`).

## 4. Code einsetzen

Im Worker auf **Edit code** (oder `</> Edit code`).

Im Editor **alles markieren und löschen**, dann den kompletten Inhalt von
**worker.js** aus diesem Ordner einfügen. Oben rechts **Deploy**.

## 5. Speicher verbinden

Im Worker auf **Settings → Bindings → Add**.

- Art: **KV namespace**
- Variable name: `PLANER`  ← genau so
- KV namespace: den eben angelegten auswählen

Speichern.

## 6. Schlüssel hinterlegen

Weiterhin unter **Settings**, Abschnitt **Variables and Secrets → Add**.

Drei Einträge:

| Art | Name | Wert |
|---|---|---|
| **Secret** | `VAPID_JWK` | die lange Zeile aus *Planer-Push-Zugangsdaten.txt*, beginnt mit `{"kty":"EC"` |
| Text | `VAPID_PUBLIC` | `BOIKB_JD4m1QY-f_7I8TGkAmJawcnwRxkhhXU5f9v87FbjBpThJZk6qonvJIjl5pmlOnDPdHz4Jhmbxg1H4yRJE` |
| Text | `VAPID_SUBJECT` | `mailto:harrerjonathan49@gmail.com` |

Beim ersten Eintrag unbedingt **Secret** wählen, nicht Text — dann ist er
danach nicht mehr lesbar. Genau so soll es sein.

Speichern, dann **Deploy**.

## 7. Wecker stellen

**Settings → Trigger Events → Add → Cron Trigger**.

Dort eintragen:

```
* * * * *
```

Das heißt „jede Minute nachsehen". Speichern.

## 8. Adresse holen

Oben im Worker steht die Adresse, etwa:

```
https://planer-push.deinname.workers.dev
```

Ruf sie einmal im Browser auf — es sollte
**„Push-Dienst des Wochenplaners"** erscheinen. Dann läuft er.

**Diese Adresse mir schicken** — ich trage sie in `config.js` ein und lade
sie hoch. Danach ist es fertig.

---

## Neue Fassung einspielen

Ändert sich `worker.js`, muss die Datei einmal von Hand hinüber. Das
dauert zwei Minuten; Speicher, Schlüssel und Wecker bleiben, wie sie sind.

1. [worker.js](https://raw.githubusercontent.com/obamaslastname69/planer/main/push-worker/worker.js)
   öffnen, alles markieren und kopieren.
2. In Cloudflare **Workers & Pages → planer-push → Edit code**. Dort alles
   markieren und löschen, das Kopierte einfügen, **Deploy**.
3. Die eigene Adresse mit `/status` am Ende aufrufen. Dort muss jetzt
   `"fassung": 2` stehen.

---

## Wenn nichts kommt

**Zuerst im Planer:** Unter *Erinnerungen* auf **Ausprobieren** tippen. Das
geht die ganze Kette durch und sagt, wo es hakt.

**Kommt es nur bis zum späten Nachmittag?** Dann läuft hier noch die alte
Fassung, siehe oben. Sie hat bei jedem Blick auf die Uhr etwas
aufgeschrieben und damit jeden Tag das Kontingent aufgebraucht.

**Kommt „Push-Dienst des Wochenplaners"?** Wenn nicht, ist Schritt 4 oder
das Deploy schiefgegangen.

**Fehler im Worker sehen:** Im Worker auf **Logs** → **Begin log stream**.
Dort steht live, was ankommt.

**Auf dem Handy:** Android-Einstellungen → Apps → Chrome →
Benachrichtigungen erlauben, und unter Akku „Keine Beschränkung" wählen —
sonst schläft der Browser weg.

**In der eigenen App:** Was sie bremst, steht unter *Erinnerungen*, mit
einem Knopf zur richtigen Einstellung. Auf Xiaomi braucht sie den
**Autostart**, sonst sind alle Wecker weg, sobald du sie wegwischst.

**Das Kontingent im Blick:** Die kostenlose Stufe erlaubt am Tag 100.000-mal
lesen, aber nur je 1.000-mal schreiben und auflisten. Der Dienst braucht
davon rund 4.500, 170 und 50. Neu gezählt wird ab Mitternacht Weltzeit,
also ab 1 Uhr früh, im Sommer ab 2.

---

# Dauerhafte Anmeldung einrichten

Damit Schluss ist mit „Abgleich schläft — zum Anmelden antippen".

**Warum das nötig ist:** Googles Zugang gilt genau **eine Stunde**. Danach
braucht es einen neuen. Google gibt dafür einen Erneuerungsschlüssel
heraus, mit dem sich beliebig oft ein frischer Zugang holen lässt — aber
nur gegen das **Client-Geheimnis**, und das darf nicht in den Planer: Die
Dateien liegen offen im Netz, jeder könnte es auslesen. Dein
Cloudflare-Dienst ist der einzige Ort, an dem es liegen kann. Er tauscht
den Erneuerungsschlüssel gegen stündliche Zugänge und gibt dem Planer nur
die heraus. Der Erneuerungsschlüssel verlässt den Dienst nie.

**Danach:** einmal anmelden, nie wieder. Auf dem Handy, am Rechner und in
der Android-App gleich.

Rechne mit fünfzehn Minuten. Der Push-Dienst oben muss schon laufen.

---

## 1. Anwendung auf „In production" stellen

**Das ist der wichtigste Schritt.** Steht die Anwendung bei Google noch auf
„Testing", verfallen Erneuerungsschlüssel nach **sieben Tagen** — dann
hätte die ganze Arbeit sieben Tage gebracht statt eine Stunde.

[console.cloud.google.com/auth/audience](https://console.cloud.google.com/auth/audience)
— richtiges Projekt oben auswählen. Falls der Link nicht mehr passt:
**APIs & Services → Google Auth Platform → Audience**.

Unter **Publishing status** auf **Publish app** klicken und bestätigen.

Google verlangt dafür keine Prüfung. Weil die Anwendung ungeprüft ist,
zeigt sie bei der Anmeldung einmal „Google hat diese App nicht
überprüft" — das ist dein eigener Planer, da gehst du über
**Erweitert → Weiter zu …**.

Ist der Knopf ausgegraut, fehlen oben unter **Branding** noch ein
Anwendungsname und eine Kontaktmailadresse. Nachtragen, dann geht er.

## 2. Client-Geheimnis holen

[console.cloud.google.com/auth/clients](https://console.cloud.google.com/auth/clients)
— oder **Google Auth Platform → Clients**. Auf den vorhandenen
OAuth-Client klicken (denselben, dessen ID in `config.js` steht; sie
fängt mit `746363255529-` an).

Rechts steht **Client secret**. Wenn keines da ist: **Add secret**.

> **Das Geheimnis gehört in kein Gespräch und in keine Datei des Planers.**
> Kopiere es direkt aus der Google-Seite in das Cloudflare-Feld in
> Schritt 4. Schick es mir nicht — ich brauche es nicht und soll es nicht
> sehen.

Nebenbei prüfen: Unter **Authorized redirect URIs** muss
`https://obamaslastname69.github.io/Planer/` stehen. Für die Anmeldung am
Handy steht sie schon dort; ändern musst du nichts.

## 3. Worker-Code erneuern

Im Cloudflare-Dashboard: **Compute → Workers & Pages → planer-push →
Edit code**.

Den ganzen Inhalt von `push-worker/worker.js` hineinkopieren (alles
markieren, ersetzen), dann **Deploy**.

## 4. Geheimnis hinterlegen

Im Worker: **Settings → Variables and Secrets → Add**.

| Typ    | Name                   | Wert                                  |
| ------ | ---------------------- | ------------------------------------- |
| Secret | `GOOGLE_CLIENT_SECRET` | das Geheimnis aus Schritt 2           |
| Text   | `GOOGLE_CLIENT_ID`     | die Client-ID aus `config.js`         |

Bei **Secret** zeigt Cloudflare den Wert danach nie wieder an — genau
deshalb ist es ein Secret. Speichern, dann **Deploy**.

## 5. Nachsehen, ob alles sitzt

Ruf im Browser auf:

```
https://planer-push.harrerjonathan49.workers.dev/status
```

Dort müssen jetzt stehen:

```
"kalenderClientIdHinterlegt": true,
"kalenderGeheimnisHinterlegt": true,
```

Steht dort `false`, ist Schritt 4 nicht angekommen.

## 6. Mir Bescheid sagen

Dann trage ich die Adresse in `config.js` ein (`PLANER_AUTH_URL`) und lade
es hoch. **Vorher passiert nichts** — solange die Zeile leer ist, bleibt
alles beim Alten. Das ist Absicht: Ein Worker in der alten Fassung kennt
die neuen Wege nicht, und dann ginge die Anmeldung gar nicht mehr.

## 7. Einmal anmelden

Planer öffnen, auf das Abgleich-Band tippen. Google fragt einmal nach der
Erlaubnis — diesmal ausführlich, inklusive des Hinweises aus Schritt 1.
Bestätigen.

Danach nie wieder.

---

## Wenn es nicht klappt

**„Im eigenen Dienst fehlt das Google-Client-Geheimnis"** — Schritt 4
wurde nicht gespeichert oder nicht neu deployed. `/status` prüfen.

**„Google gab keinen Dauerzugang heraus"** — Google gibt den
Erneuerungsschlüssel nur heraus, wenn die Erlaubnis in dem Moment neu
erteilt wird. Unter
[myaccount.google.com/connections](https://myaccount.google.com/connections)
den Planer einmal entfernen, dann neu anmelden.

**Nach sieben Tagen wieder „zum Anmelden antippen"** — dann steht die
Anwendung doch noch auf „Testing". Schritt 1 nachholen und einmal neu
anmelden; der alte Schlüssel behält die alte Frist.

**Wieder abschalten:** In `config.js` die Zeile `PLANER_AUTH_URL` leeren.
Dann läuft wieder der alte Weg, ohne dass im Dienst etwas zu ändern ist.

**Erlaubnis ganz zurückziehen:** Im Planer unter *Mehr → Konto vergessen*.
Das widerruft den Erneuerungsschlüssel auch bei Google, nicht nur auf dem
Gerät.

---

## Was das für die Sicherheit heißt

Ehrlich gesagt, damit du es weißt:

**Im Dienst liegt jetzt dauerhaft ein Schlüssel zu deinem Kalender.** Vorher
lag dort nichts dergleichen. Wer Zugang zu deinem Cloudflare-Konto hätte,
käme damit an deine Kalendertermine und an den App-Ordner im Drive — nicht
an Mails, Fotos oder Dateien, denn mehr erlaubt der Planer nie.

**Auf jedem angemeldeten Gerät liegt ein Geräteschlüssel** im Speicher des
Browsers. Mit ihm lassen sich beim Dienst stündliche Zugänge abholen. Er
ist damit so schützenswert wie das Gerät selbst — aber nicht schlimmer als
vorher, denn dort lag ohnehin ein gültiger Zugang.

**Was im Dienst NICHT liegt:** dein Google-Passwort, deine Termine, deine
Mails. Nur der Erneuerungsschlüssel, und der ist auf die beiden
Berechtigungen beschränkt, die der Planer braucht.

**Zum Prüfen:** `push-worker/selbsttest.html` über einen lokalen Server
öffnen. Die Seite spielt den ganzen Ablauf und einen vollen Tag
Erinnerungen durch, mit nachgebautem Speicher und nachgebautem Google —
ohne Netz, ohne Konto, ohne Schlüssel.

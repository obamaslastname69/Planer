/* Service Worker
   Eigene Dateien: Netzwerk zuerst, Cache nur als Rückfall (offline).
   React von unpkg: Cache zuerst, die Fassung steht in der Adresse.
   Alles andere geht am Cache vorbei.
   Dadurch siehst du Änderungen sofort, bleibst aber offline nutzbar. */

const CACHE = 'planer-v23';

const CORE = [
  './', './index.html', './style.css', './schrift/overpass.woff2', './app.js', './hinweise.js', './verse.js', './chess.min.js', './aufgaben.js', './eigene-aufgaben.js', './config.js', './manifest.json', './icon.svg', './icon-192.png', './hinweis-symbol.png',
  './pruefungstrainer/index.html', './pruefungstrainer/bruecke.js', './pruefungstrainer/zeichnen.js', './pruefungstrainer/symbole.js', './pruefungstrainer/bilder-apa.js', './pruefungstrainer/stoff-apa.js', './pruefungstrainer/rechnen-apa.js', './pruefungstrainer/formeln-apa.js', './pruefungstrainer/app.js',
  'https://unpkg.com/react@18.3.1/umd/react.production.min.js',
  'https://unpkg.com/react-dom@18.3.1/umd/react-dom.production.min.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.allSettled(CORE.map((u) => c.add(u))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* ── Erinnerungen ───────────────────────────────────────────
   Der Push-Dienst schickt nur ein leeres Wecksignal. Was ansteht, liegt
   hier im Gerät — deshalb weiß auswärts niemand, was du vorhast. Alles
   Weitere steht in hinweise.js, dieselbe Datei nutzt auch die App. */
importScripts('./hinweise.js');

self.addEventListener('push', (e) => e.waitUntil(Hinweise.beiWeckruf(self)));
/* Antippen bringt den Planer nach vorne, die Knöpfe erledigen das Ihre */
self.addEventListener('notificationclick', (e) => e.waitUntil(Hinweise.beiTipp(self, e)));
self.addEventListener('pushsubscriptionchange', (e) => e.waitUntil(Hinweise.beiNeuerAnmeldung(self)));

self.addEventListener('fetch', (e) => {
  const url = e.request.url;
  if (e.request.method !== 'GET') return;
  const sameOrigin = url.startsWith(self.location.origin);

  if (sameOrigin) {
    // Netzwerk zuerst: neue Fassung gewinnt, Cache springt nur offline ein.
    // 'no-store' geht am Zwischenspeicher des Browsers vorbei. Ohne das
    // liefert GitHub Pages bis zu zehn Minuten lang (max-age=600) die alte
    // Fassung, und eine frisch veroeffentlichte Aenderung kaeme erst
    // verspaetet an. Der eigene Cache unten bleibt davon unberuehrt und
    // traegt weiterhin den Offline-Betrieb.
    e.respondWith(
      fetch(e.request, { cache: 'no-store' })
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(e.request, copy));
          }
          return res;
        })
        .catch(() => caches.match(e.request).then((hit) => hit || caches.match('./index.html')))
    );
    return;
  }

  // Was von anderswo kommt, sind Auskünfte: Push-Dienst, Postfach, Todoist,
  // Kalender, Partien. Die müssen frisch sein. Hier stand einmal für alles
  // "Cache zuerst", und dann blieb die erste Antwort für immer stehen.
  if (!url.startsWith('https://unpkg.com/')) return;
  e.respondWith(
    caches.match(e.request).then((hit) => hit || fetch(e.request).then((res) => {
      if (res && res.status === 200) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
      }
      return res;
    }))
  );
});

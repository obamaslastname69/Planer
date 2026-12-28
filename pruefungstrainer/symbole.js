// Symbole und Berge, alles selbst gezeichnet. Der Trainer gehört zum "Bergkamm" im Planer: Ein Thema ist ein Berg, die Prüfung der Gipfel,
// und der rote Punkt heißt überall "hier bist du".

// 24 × 24, Strich in der Schriftfarbe. Klasse p ist die gefüllte Stelle, l eine Linie in ihrer Farbe. In den Tabs wird p rot, wo man gerade ist.
window.SYM = {
  // Tabs. Diese drei stehen genauso im Planer (app.js, ICONS), dort sitzt der Umschalter im Himmel.
  heute: '<path d="M4.4 15.5L2 19.6H22L16.6 9L14.4 11.6L11 5L8.6 8.8"/><circle class="p" cx="6.5" cy="12.1" r="2.5"/>',
  themen: '<path d="M3 6.4L9 3.8L15 6.4L21 3.8V17.6L15 20.2L9 17.6L3 20.2ZM9 3.8V17.6M15 11V20.2"/><circle class="p" cx="15" cy="11.4" r="2.5"/>',
  ueben: '<path d="M6 3.5H12.4V8.6L18.6 11.7A3.6 3.6 0 0 1 20.6 15V16.6H4.2V13.4C5.6 11 6 8 6 3.5Z"/><path d="M4.2 16.6V20H8.6L9.8 18.6H12.2L13.4 20H20.6V16.6M14.7 9.8L13.4 12.2"/><circle class="p" cx="9.2" cy="11.6" r="1.8"/>',
  // Übungen
  nochmal: '<path d="M19.9 13.4A8.1 8.1 0 1 1 17.6 6.2L20.2 8.6M20.2 3.8V8.6H15.4"/><path class="p" d="M6.6 15.8L10.8 8.9L12.7 11.8L13.9 10.4L17.2 15.8Z"/>',
  mix: '<rect x="3.6" y="3.6" width="16.8" height="16.8" rx="4"/><path class="punkte" d="M8.4 8.4v.01M15.6 8.4v.01M12 12v.01M8.4 15.6v.01M15.6 15.6v.01"/>',
  rechnen: '<path d="M7 3.6V10M3.8 6.8H10.2M14 6.8H20.4M4.7 15L9.3 19.6M9.3 15L4.7 19.6"/><path class="l" d="M14 15.4H20.4M14 19.2H20.4"/>',
  erklaeren: '<path d="M3.6 4.4H20.4V16.6H11.6L7 20.6V16.6H3.6Z"/><path class="p" d="M7 13.6L10.6 7.7L12.4 10.5L13.6 9.1L16.8 13.6Z"/>',
  probe: '<path d="M2.8 20.4L10 9.4L13.4 14.4L15.2 12L21.2 20.4ZM10 9.4V2.6"/><path class="p" d="M10 1.9L16.8 4.8L10 7.7Z"/>',
  notizen: '<path d="M16.6 5.6V3.6H4.4V20.4H16.6V13.6M7.8 9H11.4M7.8 12.8H11.4M7.8 16.4H13"/><path class="p" d="M14.2 7.4H21.4L19.4 9.8L21.4 12.2H14.2Z"/>',
  // Kleines
  zurueck: '<path d="M15 18L9 12L15 6"/>', vor: '<path d="M9 18L15 12L9 6"/>', haken: '<path d="M20 6L9 17L4 12"/>', kreuz: '<path d="M18 6L6 18M6 6L18 18"/>',
  blase: '<path d="M3.6 4.4H20.4V16.6H11.6L7 20.6V16.6H3.6Z"/>', auf: '<path d="M12 19V5M6 11L12 5L18 11"/>',
  auge: '<path d="M2.4 12C4.6 7.8 8 5.6 12 5.6S19.4 7.8 21.6 12C19.4 16.2 16 18.4 12 18.4S4.6 16.2 2.4 12Z"/><circle class="p" cx="12" cy="12" r="2.8"/>',
  fahne: '<path d="M7 20.6V4"/><path class="p" d="M7 3.2L19 7.8L7 12.4Z"/>',
  // Blatt mit Wurzelzeichen: der Formelzettel. Funke: was Claude selbst rechnet.
  formeln: '<path d="M4.6 3.4H19.4V20.6H4.6Z"/><path class="p" d="M7.8 12.6H9.7L11.3 16.9L14.2 8.1H17.3"/>',
  reden: '<path d="M4.4 5.2h15.2v10.4H12l-4.4 3.6v-3.6H4.4Z"/><path class="p" d="M8.2 9.1h7.6v1.9H8.2Z"/>',
  funke: '<path d="M10.6 3.6L12.3 8L16.7 9.7L12.3 11.4L10.6 15.8L8.9 11.4L4.5 9.7L8.9 8Z"/><path class="p" d="M18.1 14.7L18.8 16.6L20.7 17.3L18.8 18L18.1 19.9L17.4 18L15.5 17.3L17.4 16.6Z"/>',
};
for (const k in SYM) SYM[k] = `<svg class="sym" viewBox="0 0 24 24" aria-hidden="true">${SYM[k]}</svg>`;

// ---------- Berge ----------
// Dieselben sieben Formen wie im Kopf der Woche (app.js im Planer, BERG_FORMEN), in Hundertsteln: Gipfel, dann je zwei Schultern links und rechts.
const FORMEN = [
  [48, 24, 40, 31, 48, 67, 44, 73, 36], [53, 25, 48, 32, 56, 68, 52, 74, 44], [46, 21, 46, 28, 52, 62, 40, 69, 47], [55, 27, 37, 35, 45, 71, 47, 78, 39],
  [44, 18, 50, 25, 56, 60, 38, 66, 29], [52, 26, 45, 34, 52, 69, 56, 77, 48], [49, 22, 41, 30, 50, 66, 46, 74, 53],
];
// Umriss und Schattenseite, eingepasst in ein Kästchen ab (x, y) mit Breite b und Höhe h
const umriss = (n, x, y, b, h) => {
  const f = FORMEN[n % 7], p = (u, v) => `${(x + u * b / 100).toFixed(1)} ${(y + v * h / 100).toFixed(1)}`;
  return [`M${p(0, 100)}L${p(f[1], f[2])}L${p(f[3], f[4])}L${p(f[0], 0)}L${p(f[5], f[6])}L${p(f[7], f[8])}L${p(100, 100)}Z`,
    `M${p(f[0], 0)}L${p(f[5], f[6])}L${p(f[7], f[8])}L${p(100, 100)}H${(x + (f[0] + 20) * b / 100).toFixed(1)}L${p(f[0] + 12, 66)}L${p(f[0] + 2, 46)}Z`];
};
// Ein Thema als Berg: hoch zwischen 0 und 1, gefüllt bis zum anteil. Ganz geschafft steckt oben das Fähnchen.
window.gipfel = (n, hoch, anteil) => {
  const h = 19 + 9 * hoch, y = 38 - h, [d, s] = umriss(n, 1, y, 42, h), v = h * Math.min(1, anteil), x = 1 + FORMEN[n % 7][0] * .42;
  return `<svg class="gipfel" viewBox="0 4 44 40" aria-hidden="true"><path class="leer" d="${d}"/>${v ? `<svg y="${(38 - v).toFixed(1)}" width="44" height="${v.toFixed(1)}" viewBox="0 ${(38 - v).toFixed(1)} 44 ${v.toFixed(1)}"><path class="voll" d="${d}"/></svg>` : ''}<path class="schatten" d="${s}"/>
    ${anteil >= 1 ? `<path class="mast" d="M${x.toFixed(1)} ${y.toFixed(1)}v-8.4"/><path class="tuch" d="M${x.toFixed(1)} ${(y - 9).toFixed(1)}l7.6 2.7l-7.6 2.7z"/>` : ''}</svg>`;
};

// Ein Weg über gerade Stücke in einem Kästchen von b × h. ort(0) ist der Einstieg, ort(1) der Gipfel, dazwischen zählt die Weglänge.
// Zurück kommen Prozent vom Kästchen, damit der Punkt auch stimmt, wenn das Bild gestreckt wird.
const weg = (b, h, ecken) => {
  const l = [0]; ecken.slice(1).forEach(([x, y], i) => l.push(l[i] + Math.hypot(x - ecken[i][0], y - ecken[i][1])));
  const ganz = l.at(-1), ort = a => {
    const s = Math.max(0, Math.min(1, a)) * ganz, i = Math.max(1, l.findIndex(x => x >= s - 1e-9)), t = (s - l[i - 1]) / (l[i] - l[i - 1]), [p, q] = [ecken[i - 1], ecken[i]];
    return [(p[0] + (q[0] - p[0]) * t) / b * 100, (p[1] + (q[1] - p[1]) * t) / h * 100];
  };
  // Bewegung von einem Stand zum anderen, über jede Ecke dazwischen: Der Punkt bleibt am Hang, statt quer durch den Berg zu gehen
  const strecke = (von, bis) => [von, ...l.map(x => x / ganz).filter(x => (x - von) * (bis - x) > 0).sort((p, q) => (p - q) * (bis - von)), bis]
    .map(a => { const [x, y] = ort(a); return { left: x + '%', top: y + '%', offset: (a - von) / (bis - von) }; });
  return { ort, strecke, d: ecken.map(p => p.join(' ')).join('L') };
};
window.WEGE = {
  // Startseite: vom linken Rand hinauf zur Prüfung
  pruefung: weg(390, 170, [[14, 150.4], [38, 139], [60, 147], [116, 116], [146, 125], [200, 83], [220, 90], [262, 42], [276, 49], [304, 10]]),
  // Fragerunde: jede Antwort ein Stück weiter am Kamm entlang
  runde: weg(390, 48, [[14, 35], [34, 27], [58, 33], [98, 20], [124, 27], [170, 16], [200, 24], [246, 13], [270, 19], [312, 9], [334, 15], [364, 5]]),
};
const punkt = ([x, y], dazu = '') => `<i class="wanderer" style="left:${x.toFixed(2)}%;top:${y.toFixed(2)}%"${dazu}></i>`;
const wanderer = (name, a) => punkt(WEGE[name].ort(a), ` data-weg="${name}" data-bis="${a}"`);
const fahne = ([x, y]) => `<svg class="ziel" style="left:${x.toFixed(2)}%;top:${y.toFixed(2)}%" viewBox="0 0 14 18" aria-hidden="true"><path class="mast" d="M2 18V1.6"/><path class="tuch" d="M2 1L13 4.8L2 8.6Z"/></svg>`;

// Der Berg auf der Startseite. Links und rechts fällt er bis auf den Boden, dort geht der Kamm weiter wie auf den anderen Seiten.
window.pruefungsberg = (anteil, text) => `<div class="berg" role="img" aria-label="${text}"><svg viewBox="0 0 390 170" aria-hidden="true">
  <path class="fern" d="M-150 172L-84 143L-58 148L-10 124L34 112L62 122L108 100L150 112L196 70L214 78L246 50L276 66L330 22L352 36L384 14L432 58L470 46L540 92L600 80L664 124L690 118L790 172Z"/>
  <path class="gipfelschnee" d="M-110 172L-52 158L-34 161L0 157L${WEGE.pruefung.d}L328 47L342 43L372 88L398 100L440 134L476 128L560 172Z"/>
  <path class="schatten" d="M304 10L328 47L342 43L372 88L398 100L440 134L476 128L532 157L488 152L452 161L414 149L384 157L356 130L360 108L322 80L326 60Z"/></svg>
  <p class="stand" aria-hidden="true"><b>${Math.round(anteil * 100)} %</b>geschafft</p>${fahne(WEGE.pruefung.ort(1))}${wanderer('pruefung', anteil)}</div>`;
// Der Hang eines Bergs von links unten bis zum Gipfel, für den roten Punkt
const hang = n => { const f = FORMEN[n % 7]; return weg(100, 100, [[0, 100], [f[1], f[2]], [f[3], f[4]], [f[0], 0]]); };
// Ein Berg, der im Kopf einer Seite aus dem Kamm ragt: weiß wie der Schnee, der Punkt steht so weit oben, wie du bist.
window.kammberg = (n, hoch, anteil) => { const [d, s] = umriss(n % 7, 0, 0, 100, 100), w = hang(n);
  return `<div class="kammberg" style="--h:${Math.round(52 + 22 * hoch)}px" aria-hidden="true"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path class="gipfelschnee" d="${d}"/><path class="schatten" d="${s}"/></svg>${anteil >= 1 ? fahne(w.ort(1)) : ''}${punkt(w.ort(.34 + .66 * Math.min(1, anteil)))}</div>`; };
// Der Kamm über einer Fragerunde
window.rundenkamm = anteil => `<div class="rundenkamm" aria-hidden="true"><div><svg viewBox="0 0 390 48" preserveAspectRatio="none"><path class="schnee" d="M-70 49L-30 36L-18 41L14 35L${WEGE.runde.d}L388 21L400 25L450 49Z"/></svg>${fahne(WEGE.runde.ort(1))}${wanderer('runde', anteil)}</div></div>`;
// Ein Tag im Kalender. n = Wochentag, hoch in Pixeln, gefüllt bis zum anteil, dazu die Fahne (Prüfung) oder der rote Punkt (heute)
const tagform = n => `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${umriss(n, 0, 0, 100, 100)[0]}"/></svg>`;
window.tagberg = (n, hoch, anteil, dazu) => {
  const w = hang(n);
  return `<span class="tagberg" style="--h:${hoch}px">${tagform(n)}${anteil ? `<i style="height:${(anteil * 100).toFixed(1)}%">${tagform(n)}</i>` : ''}${dazu === 'fahne' ? fahne(w.ort(1)) : dazu ? punkt(hoch < 5 ? [50, 0] : w.ort(.2 + .8 * anteil)) : ''}</span>`;
};

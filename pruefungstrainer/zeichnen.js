// Zeichenwerkzeug für die Schaubilder: kurze Funktionen, die SVG-Text liefern.
// Farben haben eine feste Bedeutung: h = Dampf (rot), k = Wasser/Kondensat (blau), ohne = alles andere.
window.Z = (() => {
  // Linie. Klassen: h, k, g (grün), d (strichliert), n (dünn, grau), a / ah / ak (Pfeilspitze)
  const P = (d, c = '', x = '') => `<path class="s ${c}" d="${d}" ${x}/>`;
  // Fläche. Klassen: fi (Tinte), fh (rot), wa (Wasser), da (Dampf), so (hellgrau), bg (Hintergrund)
  const Q = (d, c = 'fi') => `<path class="${c}" d="${d}"/>`;
  const box = (x, y, w, h, r = 4, c = '') => `<rect class="s ${c}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
  const fl = (x, y, w, h, r = 0, c = 'wa') => `<rect class="${c}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
  const kr = (x, y, r, c = '') => `<circle class="s ${c}" cx="${x}" cy="${y}" r="${r}"/>`;
  // Beschriftung. o: a = Ausrichtung, b = fett, f = fix (wird nicht verdeckt), c = Farbklasse, g = Größe
  const T = (x, y, s, o = {}) => {
    const a = o.a || 'start', z = (Array.isArray(s) ? s : [s]).map(String), g = o.g || 12.5;
    const w = Math.max(...z.map(t => t.length)) * g * .52 + 10, h = z.length * 15 + 4;
    const l = a === 'middle' ? x - w / 2 : a === 'end' ? x - w + 5 : x - 5;
    return `<g class="l ${o.c || ''}"${o.f ? '' : ' data-l'}><rect x="${l.toFixed(1)}" y="${y - 12.5}" width="${w.toFixed(1)}" height="${h}" rx="5"/>` +
      `<text x="${x}" y="${y}" text-anchor="${a}" font-size="${g}"${o.b ? ' font-weight="650"' : ''}>` +
      z.map((t, i) => i ? `<tspan x="${x}" dy="15">${t}</tspan>` : t).join('') + `</text></g>`;
  };
  // Symbole
  const ventil = (x, y, v = 0, regel = 0) => `<g transform="translate(${x} ${y}) rotate(${v ? 90 : 0})">` +
    Q('M-10 -7V7L10 -7V7Z', 'bg') + P('M-10 -7V7L10 -7V7Z') + `</g>` +
    (regel ? (v ? P(`M${x} ${y}H${x + 12}`) + Q(`M${x + 12} ${y - 7}A7 7 0 0 1 ${x + 12} ${y + 7}Z`, 'bg') + P(`M${x + 12} ${y - 7}A7 7 0 0 1 ${x + 12} ${y + 7}Z`)
      : P(`M${x} ${y}V${y - 11}`) + Q(`M${x - 7} ${y - 11}A7 7 0 0 1 ${x + 7} ${y - 11}Z`, 'bg') + P(`M${x - 7} ${y - 11}A7 7 0 0 1 ${x + 7} ${y - 11}Z`)) : '');
  const ableiter = (x, y) => `<circle class="bg" cx="${x}" cy="${y}" r="8"/>` + Q(`M${x - 5.7} ${y + 5.7}A8 8 0 0 0 ${x + 5.7} ${y - 5.7}Z`) + kr(x, y, 8);
  const pumpe = (x, y, r = 'r') => {
    const w = { r: 0, u: 90, l: 180, o: 270 }[r];
    return `<g transform="translate(${x} ${y}) rotate(${w})"><circle class="bg" r="11"/><circle class="s" r="11"/>` + P('M-5 -9.8L11 0L-5 9.8') + `</g>`;
  };
  const wt = (x, y) => `<circle class="bg" cx="${x}" cy="${y}" r="13"/>` + kr(x, y, 13) + P(`M${x - 13} ${y}H${x - 7}L${x - 3} ${y - 7}L${x + 3} ${y + 7}L${x + 7} ${y}H${x + 13}`);
  const regler = (x, y, t = 'TIC') => `<circle class="bg" cx="${x}" cy="${y}" r="11"/>` + kr(x, y, 11) + `<text x="${x}" y="${y + 3.5}" text-anchor="middle" font-size="9.5">${t}</text>`;
  const bild = (w, h, label, ...teile) => `<svg class="z" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${teile.join('')}</svg>`;
  return { P, Q, T, box, fl, kr, ventil, ableiter, pumpe, wt, regler, bild };
})();

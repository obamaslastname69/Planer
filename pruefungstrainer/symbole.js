// Symbole (24 × 24, Strich in der Schriftfarbe) und das Titelbild. Alles selbst gezeichnet.
window.SYM = {
  // je Thema eines
  t1: '<rect x="8" y="6.5" width="8" height="11" rx="2.2"/><path d="M1.8 12h4.7M4.4 9.7 6.7 12l-2.3 2.3M17.5 12h4.7M19.9 9.7l2.3 2.3-2.3 2.3"/>',
  t2: '<path d="M12.4 2.8c.9 3.7 5.4 5.8 5.4 11a5.8 5.8 0 0 1-11.6 0c0-2.3 1.1-3.7 2.3-4.8.3 1.6.9 2.5 1.9 2.9-.5-3.5.2-6.6 2-9.1z"/><path d="M12 19.4a2.4 2.4 0 0 1-2.4-2.5c0-1.3 1.2-2 2.4-3.3 1.2 1.3 2.4 2 2.4 3.3a2.4 2.4 0 0 1-2.4 2.5z"/>',
  t3: '<path d="M6.5 20.5c-2.6-2.9 2.6-5.6 0-8.5s2.6-5.6 0-8.5M12 20.5c-2.6-2.9 2.6-5.6 0-8.5s2.6-5.6 0-8.5M17.5 20.5c-2.6-2.9 2.6-5.6 0-8.5s2.6-5.6 0-8.5"/>',
  t4: '<path d="M3 10.5v9l18-9v9zM12 15V8.8"/><path d="M7.4 8.8a4.6 4.6 0 0 1 9.2 0z"/>',
  t5: '<rect x="2.5" y="8.5" width="16.5" height="10" rx="4"/><circle cx="8" cy="13.5" r="2.4"/><path d="M15 8.5V3.2h4.2M6 18.5v2.6M15.5 18.5v2.6M13.5 13.5h2.5"/>',
  t6: '<path d="M12 2.9s6.3 6.7 6.3 11.6a6.3 6.3 0 0 1-12.6 0C5.7 9.6 12 2.9 12 2.9z"/><path d="M9 14.8a3.1 3.1 0 0 0 2.7 3"/>',
  t7: '<path d="M1.8 9h5.4M1.8 15h5.4M16.8 9h5.4M16.8 15h5.4"/><rect x="7.2" y="5.8" width="2.9" height="12.4" rx=".9"/><rect x="13.9" y="5.8" width="2.9" height="12.4" rx=".9"/>',
  t8: '<path d="M4.2 11.2A8 8 0 0 1 18.6 7.4M19.8 12.8A8 8 0 0 1 5.4 16.6"/><path d="M19 3.4v4.2h-4.2M5 20.6v-4.2h4.2"/><path d="M12 8.8s2.2 2.5 2.2 4.2a2.2 2.2 0 0 1-4.4 0c0-1.7 2.2-4.2 2.2-4.2z"/>',
  t9: '<rect x="5.5" y="2.8" width="13" height="15.2" rx="5.5"/><path d="M5.5 11.2c2.2-1.9 4.3 1.9 6.5 0s4.3-1.9 6.5 0M12 18v3.4M8.5 21.4h7"/>',
  t10: '<path d="M5.5 8c0-2.9 13-2.9 13 0v7.6c0 2.9-13 2.9-13 0z"/><path d="M12 5.8V2.9M9.9 2.9h4.2M8 17.5v3.7M16 17.5v3.7"/>',
  t11: '<circle cx="12" cy="12" r="8.6"/><path d="M8.3 4.3 20.5 12 8.3 19.7"/>',
  t12: '<path d="M3.6 17.5a9 9 0 1 1 16.8 0"/><path d="M12 14.5l4.3-5"/><circle cx="12" cy="14.8" r="1.2"/><path d="M12 5.2v1.7M5.3 11.2l1.5.6M18.7 11.2l-1.5.6"/>',
  t13: '<path d="M7.5 2.8v18.4M16.5 2.8v18.4M7.5 7h9M7.5 12h9M7.5 17h9"/>',
  t14: '<path d="M10.3 4.2a2 2 0 0 1 3.4 0l7.6 13.2a2 2 0 0 1-1.7 3H4.4a2 2 0 0 1-1.7-3z"/><path d="M12 9.3v4.6M12 17v.1"/>',
  // Bereiche und Übungen
  heute: '<rect x="3.5" y="4.8" width="17" height="15.7" rx="3.4"/><path d="M3.5 9.8h17M8 2.9v3.6M16 2.9v3.6M8.8 14.8l2.2 2.2 4.2-4.3"/>',
  themen: '<path d="M12 6.8C10 5.2 7 4.6 3.3 5v13.4c3.7-.4 6.7.2 8.7 1.8 2-1.6 5-2.2 8.7-1.8V5C17 4.6 14 5.2 12 6.8zM12 6.8v13.4"/>',
  ueben: '<path d="M4 20l1.1-4.7L16.2 4.2a2.1 2.1 0 0 1 3 0l.6.6a2.1 2.1 0 0 1 0 3L8.7 18.9zM14 6.4l3.6 3.6"/>',
  nochmal: '<path d="M20 12a8 8 0 1 1-2.5-5.8M20 3.6v4.6h-4.6"/>',
  mix: '<path d="M3 7h3.2c2.3 0 3.6 1.5 4.8 5s2.5 5 4.8 5H21M3 17h3.2c1.5 0 2.6-.7 3.5-2M21 7h-5.2c-1.5 0-2.6.7-3.5 2M18.3 4.3 21 7l-2.7 2.7M18.3 14.3 21 17l-2.7 2.7"/>',
  rechnen: '<rect x="4.5" y="2.8" width="15" height="18.4" rx="3"/><path d="M8 7h8M8.2 12v.1M12 12v.1M15.8 12v.1M8.2 16.5v.1M12 16.5v.1M15.8 16.5v.1"/>',
  erklaeren: '<path d="M4 5.8A2.8 2.8 0 0 1 6.8 3h10.4A2.8 2.8 0 0 1 20 5.8v7.4a2.8 2.8 0 0 1-2.8 2.8H11l-4.6 4.2V16A2.6 2.6 0 0 1 4 13.2z"/><path d="M8 7.8h8M8 11.3h5"/>',
  probe: '<circle cx="12" cy="13.3" r="7.9"/><path d="M12 9.2v4.3l2.8 1.7M9.5 2.6h5M12 2.6v2.8M18.7 6.5l1.2-1.2"/>',
  notizen: '<path d="M6 3h8.5L19 7.5V21H6z"/><path d="M14.3 3v4.7H19M9.3 12h6.4M9.3 16h4.4"/>',
  // Kleines
  zurueck: '<path d="M14.5 5.5 8 12l6.5 6.5"/>', vor: '<path d="M9.5 5.5 16 12l-6.5 6.5"/>', haken: '<path d="M5 12.6l4.6 4.6L19 7.6"/>', kreuz: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  blase: '<path d="M4 6.3A2.3 2.3 0 0 1 6.3 4h11.4A2.3 2.3 0 0 1 20 6.3v7.4a2.3 2.3 0 0 1-2.3 2.3H11l-4.5 4v-4A2.3 2.3 0 0 1 4 13.7z"/>',
  auge: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
  fahne: '<path d="M6 21.2V3.6h11.5l-2.3 4.2 2.3 4.2H6"/>', auf: '<path d="M12 19V5M6 11l6-6 6 6"/>',
};
for (const k in SYM) SYM[k] = `<svg class="sym" viewBox="0 0 24 24" aria-hidden="true">${SYM[k]}</svg>`;

// Titelbild: Kessel und Behälter unter der Sonne. Der Behälter füllt sich mit dem Fortschritt (anteil 0 bis 1) und steigt vom vorigen Stand aus.
window.anlage = (anteil, text, vorher) => {
  const oben = 74, unten = 178, hoch = a => unten - (unten - oben) * Math.max(.05, Math.min(1, a)), y = hoch(anteil).toFixed(1), von = vorher == null ? 40 : hoch(vorher) - y;
  const rohr = (d, f) => `<path d="${d}" fill="none" stroke="#11304a" stroke-width="11" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${f}" stroke-width="6.4" stroke-linejoin="round"/>`;
  const flansch = (x, y, v) => `<rect x="${x - (v ? 9 : 2.5)}" y="${y - (v ? 2.5 : 9)}" width="${v ? 18 : 5}" height="${v ? 5 : 18}" rx="2" fill="#fff" stroke="#11304a" stroke-width="2.2"/>`;
  const tank = 'M212 82C212 62 312 62 312 82V168C312 188 212 188 212 168Z';
  return `<svg class="anlage" viewBox="0 0 380 206" role="img" aria-label="${text}"><defs>
    <linearGradient id="gStahl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#cfe0ef"/></linearGradient>
    <linearGradient id="gWasser" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd3ff"/><stop offset="1" stop-color="#3f9df0"/></linearGradient>
    <linearGradient id="gGlas" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff"/><stop offset=".62" stop-color="#fff"/><stop offset="1" stop-color="#e3eef8"/></linearGradient>
    <clipPath id="cTank"><path d="${tank}"/></clipPath></defs>
    <circle cx="338" cy="44" r="38" fill="#fff6cf" opacity=".7"/><circle cx="338" cy="44" r="25" fill="#ffcf33"/>
    <g fill="#fff" opacity=".55"><rect x="150" y="112" width="30" height="88" rx="9"/><rect x="184" y="136" width="22" height="64" rx="7"/><rect x="330" y="118" width="34" height="82" rx="10"/><rect x="0" y="146" width="16" height="54" rx="6"/></g>
    <g fill="#fff"><circle cx="106" cy="34" r="13"/><circle cx="126" cy="24" r="17"/><circle cx="150" cy="27" r="15"/><circle cx="171" cy="35" r="11"/><rect x="100" y="32" width="76" height="15" rx="7.5"/></g>
    <rect x="94" y="58" width="22" height="60" rx="3" fill="url(#gStahl)" stroke="#11304a" stroke-width="2.6"/><path d="M90 58h30" stroke="#11304a" stroke-width="5" stroke-linecap="round"/>
    ${rohr('M62 112V92H262V128', '#f0563c')}${flansch(150, 92)}${flansch(198, 92)}
    <circle cx="174" cy="92" r="13" fill="#fff" stroke="#11304a" stroke-width="2.6"/><path d="M167 87v10l14-10v10z" fill="#f0563c" stroke="#11304a" stroke-width="1.8" stroke-linejoin="round"/>
    ${rohr('M214 160H128', '#2f8fee')}
    <path d="M42 176v21M112 176v21" stroke="#11304a" stroke-width="7" stroke-linecap="round"/>
    <rect x="16" y="110" width="122" height="72" rx="27" fill="url(#gStahl)" stroke="#11304a" stroke-width="2.8"/><path d="M112 111.5V180.5" stroke="#11304a" stroke-width="1.6" opacity=".35"/>
    <circle cx="54" cy="146" r="21" fill="#fff" stroke="#11304a" stroke-width="2.6"/><path d="M54.5 130c1.2 6 9.5 9 9.5 17a9.7 9.7 0 0 1-19.4 0c0-3.6 1.8-6 3.8-7.7.4 2.5 1.5 4 3 4.5-.8-5.5.2-10 3.1-13.8z" fill="#ff8a3c"/><path d="M54.3 156.5a4.6 4.6 0 0 1-4.6-4.8c0-2.4 2.2-3.7 4.6-6 2.3 2.3 4.5 3.6 4.5 6a4.6 4.6 0 0 1-4.5 4.8z" fill="#ffd54a"/>
    <circle cx="94" cy="134" r="8.5" fill="#fff" stroke="#11304a" stroke-width="2.2"/><path d="M94 134l3.6-4.2" stroke="#f0563c" stroke-width="2.2" stroke-linecap="round"/>
    <circle cx="176" cy="160" r="14" fill="#fff" stroke="#11304a" stroke-width="2.6"/><path d="M181.5 147.3 162.2 160l19.3 12.7" fill="none" stroke="#11304a" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M232 178v19M292 178v19" stroke="#11304a" stroke-width="7" stroke-linecap="round"/>
    <path d="${tank}" fill="url(#gGlas)"/><g clip-path="url(#cTank)"><g class="pegel" style="--von:${von.toFixed(1)}px"><path d="M200 ${y}c14-7 28 7 42 0s28-7 42 0 28 7 42 0V206H200Z" fill="url(#gWasser)"/></g></g>
    <path d="M312 104h-9M312 126h-9M312 148h-9" stroke="#11304a" stroke-width="2" stroke-linecap="round" opacity=".55"/>
    <path d="${tank}" fill="none" stroke="#11304a" stroke-width="2.8"/><path d="M262 66V58M253 57h18" stroke="#11304a" stroke-width="3" stroke-linecap="round"/>
    <text x="259" y="128" text-anchor="middle" class="prozent">${Math.round(anteil * 100)} %</text><text x="259" y="146" text-anchor="middle" class="geschafft">geschafft</text></svg>`;
};

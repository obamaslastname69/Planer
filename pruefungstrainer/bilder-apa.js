// Schaubilder für Anlagenplanung. Selbst gezeichnet nach den Folien der Vorlesung.
window.BILD = window.BILD || {};
{
  const { P, Q, T, box, fl, kr, ventil, ableiter, pumpe, wt, regler, bild } = Z;

  BILD.trockner = () => bild(360, 288, 'Fließbild Trockner mit drei Bilanzgrenzen',
    P('M12 137H126', 'a'), P('M216 137H350', 'a'), P('M171 112V56H297', 'a'), P('M300 56V8', 'a'),
    P('M300 56V236H176', 'a'), P('M171 236V165', 'a'), P('M12 236H167', 'a'),
    wt(62, 236), box(128, 112, 86, 50), T(171, 141, 'Trockner', { a: 'middle', b: 1, f: 1 }),
    box(100, 32, 228, 226, 2, 'h d'), box(155, 220, 32, 32, 2, 'k d'), box(284, 40, 32, 32, 2, 'g d'),
    T(12, 128, 'm1 Aufgabe'), T(228, 128, 'm2 Produkt'), T(181, 202, 'm3 Mischluft'),
    T(181, 49, 'm4 Abluft'), T(12, 272, 'm5 Frischluft'), T(276, 229, 'm6 Rückluft', { a: 'end' }), T(292, 20, 'm7 Fortluft', { a: 'end' }),
    T(62, 216, 'W100', { a: 'middle', f: 1 }));

  BILD.enthalpie = () => bild(360, 246, 'Temperatur über zugeführter Energie für 1 kg Wasser bei 1 bar',
    P('M44 14V202H350', 'n'), P('M44 87.7H350', 'n d'),
    P('M44 202L89 87.7', 'k'), P('M89 87.7H331.7', 'h'), P('M331.7 87.7L336 65', 'h'),
    T(36, 206, '0', { a: 'end', f: 1, c: 'mu' }), T(38, 92, '100 °C', { a: 'end', f: 1, c: 'mu', g: 11 }),
    P('M89 202V207', 'n'), P('M331.7 202V207', 'n'),
    T(89, 221, '419', { a: 'middle', f: 1, c: 'mu' }), T(331, 221, '2.676', { a: 'middle', f: 1, c: 'mu' }),
    T(197, 240, 'zugeführte Energie in kJ/kg', { a: 'middle', f: 1, c: 'mu' }),
    T(84, 158, ['Wasser erwärmen', '419 kJ/kg']), T(210, 77, 'Verdampfen 2.257 kJ/kg', { a: 'middle', b: 1 }),
    T(350, 46, 'Überhitzen auf 120 °C: 40 kJ/kg', { a: 'end' }));

  BILD.siedekurve = () => {
    const X = p => 44 + p / 20 * 300, Y = t => 206 - (t - 80) / 140 * 184;
    const k = [[.5, 81.3], [.7, 89.9], [1, 99.6], [1.5, 111.4], [2, 120.2], [3, 133.5], [4, 143.6], [5, 151.8], [6, 158.8], [8, 170.4], [10, 179.9], [12, 188], [14, 195], [16, 201.4], [18, 207.1], [20, 212.4]];
    const d = k.map(([p, t], i) => (i ? 'L' : 'M') + X(p).toFixed(1) + ' ' + Y(t).toFixed(1)).join('');
    return bild(360, 246, 'Siedekurve von Wasser: Temperatur über Druck',
      Q(d + `L344 206H${X(.5)}Z`, 'wa'), Q(d + `V14H${X(.5)}Z`, 'da'), P('M44 14V206H350', 'n'), P(d, 'r'),
      ...[100, 140, 180, 220].map(t => T(38, Y(t) + 4, t, { a: 'end', f: 1, c: 'mu', g: 11.5 })), ...[1, 5, 10, 15, 20].map(p => T(X(p), 222, p, { a: 'middle', f: 1, c: 'mu', g: 11.5 })),
      T(197, 241, 'Druck in bar(a)', { a: 'middle', f: 1, c: 'mu' }), T(50, 24, '°C', { f: 1, c: 'mu', g: 11.5 }),
      T(110, 50, 'Dampf', { b: 1, c: 'ho' }), T(250, 160, 'Wasser', { b: 1, c: 'co' }),
      ...[[1, 99.6, '1 bar: 100 °C', 12, 14], [5, 151.8, '5 bar: 152 °C', 8, 18], [10, 179.9, '10 bar: 180 °C', 8, 18]].map(([p, t, s, dx, dy]) => `<circle class="bg" cx="${X(p)}" cy="${Y(t)}" r="4.5"/>` + kr(X(p), Y(t), 4.5) + T(X(p) + dx, Y(t) + dy, s)));
  };

  const apparat = (stau) => (stau ? `<clipPath id="wtc"><rect x="150" y="62" width="110" height="52" rx="20"/></clipPath><rect class="wa" clip-path="url(#wtc)" x="150" y="86" width="110" height="30"/>` : '') +
    P('M172 74H238M172 84H238M172 94H238M172 104H238', 'n') + box(150, 62, 110, 52, 20) + P('M172 62V114M238 62V114', 'n');
  BILD.dampfseitig = () => bild(360, 190, 'Dampfseitige Regelung: Regelventil in der Dampfleitung',
    P('M12 40H200V60', 'h ah'), apparat(0), P('M262 78H322V34', 'a'), P('M322 150V100H263', 'a'),
    P('M275 78V65', 'n'), P('M275 43V14H95V20', 'n d'), regler(275, 54), ventil(95, 40, 0, 1),
    P('M190 114V132', 'k'), ableiter(190, 142), P('M190 151V182', 'k ak'),
    T(12, 31, 'Heizdampf'), T(95, 66, 'Regelventil', { a: 'middle', b: 1 }), T(174, 146, 'Kondensatableiter', { a: 'end' }), T(200, 178, 'Kondensat'),
    T(356, 26, 'Produkt warm', { a: 'end', f: 1 }), T(356, 166, 'Produkt kalt', { a: 'end', f: 1 }));
  BILD.kondensatseitig = () => bild(360, 206, 'Kondensatseitige Regelung: Regelventil in der Kondensatleitung, Kondensat staut auf',
    P('M12 40H200V60', 'h ah'), apparat(1), P('M262 78H322V34', 'a'), P('M322 176V100H263', 'a'),
    P('M275 78V65', 'n'), P('M286 54H346V139H209', 'n d'), regler(275, 54),
    P('M190 114V128', 'k'), ventil(190, 139, 1, 1), P('M190 150V160', 'k'), ableiter(190, 168), P('M190 177V200', 'k ak'),
    T(12, 31, 'Heizdampf'), T(174, 143, 'Regelventil', { a: 'end', b: 1 }), T(140, 104, 'Kondensat staut', { a: 'end' }), T(174, 172, 'Kondensatableiter', { a: 'end' }),
    T(356, 26, 'Produkt warm', { a: 'end', f: 1 }), T(356, 192, 'Produkt kalt', { a: 'end', f: 1 }));

  const nr = (x, y, n) => `<circle class="bg" cx="${x}" cy="${y}" r="8"/>` + kr(x, y, 8) + `<text x="${x}" y="${y + 4}" text-anchor="middle" font-size="11.5" font-weight="650">${n}</text>`;
  BILD.kessel = () => bild(360, 226, 'Flammrohr-Rauchrohr-Kessel im Längsschnitt mit drei Zügen',
    fl(52, 78, 232, 84, 0), Q('M52 160V166A18 18 0 0 0 70 184H266A18 18 0 0 0 284 166V160Z', 'wa'), box(52, 34, 232, 150, 18),
    P('M52 78H284', 'k n'), fl(52, 134, 204, 34, 0, 'bg'), P('M52 134H256V168H52'), fl(52, 111, 204, 12, 0, 'bg'), P('M52 111H256M52 123H256'),
    fl(52, 90, 232, 12, 0, 'bg'), P('M52 90H284M52 102H284'), box(256, 107, 18, 65, 3), box(34, 86, 18, 41, 3),
    P('M38 151H265V117H43V96H326V16', 'r a'), P('M106 34V8', 'h ah'),
    P('M10 140H38V162H10Z'), T(3, 180, 'Brenner'),
    nr(150, 151, 1), nr(196, 117, 2), nr(150, 96, 3),
    T(168, 62, 'Dampfraum', { a: 'middle' }), T(168, 181, 'Wasser', { a: 'middle' }), T(114, 20, 'Dampf', { c: 'ho' }), T(318, 28, 'Rauchgas', { a: 'end' }),
    T(52, 210, '1 Flammrohr', { b: 1 }), T(150, 210, '2 und 3 Rauchrohre', { b: 1 }));

  BILD.kesselhaus = () => bild(360, 268, 'Kessel mit Sicherheitsventilen, Economizer, Kamin und Absalzung',
    Q('M100 132H192V164A8 8 0 0 1 184 172H108A8 8 0 0 1 100 164Z', 'wa'), box(100, 110, 92, 62, 8), T(146, 146, 'Kessel', { a: 'middle', b: 1, f: 1 }),
    P('M100 122H14', 'h ah'), T(14, 114, 'Dampf', { c: 'ho' }),
    P('M126 110V96M166 110V96'), ventil(126, 86, 1), ventil(166, 86, 1), P('M126 75V56H166V75M146 56V16', 'a'),
    T(112, 74, ['Zwei Sicherheits-', 'ventile'], { a: 'end' }), T(155, 24, 'über Dach'),
    P('M192 140H253', 'r a'), P('M280 140H306', 'r a'), wt(266, 140), Q('M306 160L311 26H325L330 160Z', 'so'), P('M306 160L311 26H325L330 160'),
    P('M266 246V154', 'k ak'), P('M256 149V204H176V174', 'k ak'),
    T(249, 130, 'Rauchgas', { a: 'end' }), T(276, 178, 'Economizer', { b: 1 }), T(274, 240, 'Speisewasser'), T(354, 204, ['Kamin', '12–17 m/s'], { a: 'end' }),
    P('M120 172V188', 'k'), ventil(120, 199, 1), P('M120 210V236', 'k ak'), T(106, 200, ['Absalzen,', 'Abschlämmen'], { a: 'end' }));

  BILD.speisewasser = () => {
    const y = [34, 102, 170, 238, 304];
    const t = [['Ionentauscher', 'holt die Härte heraus'], ['Umkehrosmose', 'hält die Salze zurück'], ['Thermische Entgasung', 'treibt O₂ und CO₂ aus'],
      ['Chemische Bindung', 'bindet den Rest-Sauerstoff'], ['Kessel', '']];
    return bild(360, 330, 'Aufbereitung von Kesselspeisewasser in fünf Stationen',
      P('M52 6V14', 'k ak'), ...[0, 1, 2, 3].map(i => P(`M52 ${y[i] + 21}V${y[i + 1] - 23}`, 'k ak')),
      box(30, 16, 18, 38, 8), box(56, 16, 18, 38, 8), P('M30 40H48M56 40H74', 'n'),
      box(24, 84, 56, 36, 3), P('M24 120L80 84'),
      fl(22, 172, 60, 16, 8), box(22, 160, 60, 28, 13), box(44, 149, 16, 11, 3), P('M66 160V148', 'n a'),
      box(36, 222, 32, 34, 3), fl(37, 238, 30, 17, 2), P('M52 222V214', 'n'),
      box(18, 284, 68, 38, 9), fl(19, 302, 66, 19, 8),
      ...t.map((z, i) => T(108, y[i] + (z[1] ? -2 : 4), z[0], { b: 1 }) + (z[1] ? T(108, y[i] + 16, z[1], { c: 'mu', f: 1 }) : '')));
  };

  BILD.isolierung = () => bild(360, 226, 'Querschnitt einer isolierten Dampfleitung mit vier Gründen für die Isolierung',
    `<circle class="so" cx="98" cy="104" r="76"/><circle class="s" cx="98" cy="104" r="78" stroke-width="3"/><circle class="bg" cx="98" cy="104" r="40"/><circle class="da" cx="98" cy="104" r="36"/>`,
    kr(98, 104, 40), kr(98, 104, 36), T(98, 108, 'Dampf', { a: 'middle', f: 1, c: 'ho', b: 1 }),
    P('M98 158V206', 'n'), P('M42 158L30 206', 'n'), P('M130 128L176 206', 'n'),
    T(98, 220, 'Mineralwolle', { a: 'middle' }), T(4, 220, 'Blech'), T(178, 220, 'Rohr', { a: 'middle' }),
    ...[['Energie bleibt drin', 30], ['Außen max. 60 °C', 78], ['Weniger Kondensat', 126], ['Weniger Lärm', 174]].map(([t, y], i) =>
      P(`M${[158, 174, 174, 158][i]} ${[56, 86, 122, 152][i]}L212 ${y - 4}`, 'n') + `<circle class="fh" cx="212" cy="${y - 4}" r="3.2"/>` + T(222, y, t, { b: 1 })));

  BILD.dehnung = () => {
    const wand = (x, y, h = 30, r = 1) => P(`M${x} ${y - h / 2}V${y + h / 2}`) + P([0, 1, 2, 3].map(i => `M${x} ${y - h / 2 + 4 + i * 8}l${-6 * r} 5`).join(''), 'n');
    return bild(360, 158, 'Rohr frei, beidseitig eingespannt und mit U-Bogen',
      wand(14, 50), P('M14 45H92V55H14'), fl(92, 45, 12, 10, 0, 'fh'), P('M92 45H104V55H92', 'h n'), P('M94 72H112', 'h ah'),
      wand(134, 50), wand(226, 50, 30, -1), P('M134 45Q180 25 226 45M134 55Q180 35 226 55'), P('M148 76H166', 'a'), P('M212 76H194', 'a'),
      wand(254, 62), wand(350, 62, 30, -1), P('M254 62H288V20H316V62H350', '', 'stroke-width="4"'), P('M282 62Q291 40 288 22M322 62Q313 40 316 22', 'h n'),
      T(60, 112, ['Frei:', 'wird länger'], { a: 'middle' }), T(180, 112, ['Fest:', 'knickt aus'], { a: 'middle' }), T(302, 112, ['U-Bogen:', 'federt'], { a: 'middle', b: 1 }));
  };

  BILD.verlegen = () => bild(360, 232, 'Dampfleitung mit Gefälle, Entwässerung, Abzweig nach oben und Entlüfter',
    P('M8 66L120 82V58L236 74V50L334 64', 'h', 'stroke-width="5"'),
    P('M178 64V20H214', 'h ah'), T(168, 24, 'Abzweig nach oben', { a: 'end' }), T(8, 50, 'Gefälle 1:100 bis 1:200', { b: 1 }),
    P('M334 64V38', 'h'), box(326, 24, 16, 14, 3), T(352, 16, 'Entlüfter', { a: 'end' }),
    ...[120, 236, 334].map(x => P(`M${x} ${x === 334 ? 66 : x === 120 ? 84 : 76}V104`, 'k') + ableiter(x, 113) + P(`M${x} 122V${(196 - (x - 12) * .02).toFixed(1)}`, 'k')),
    P('M346 188L14 197', 'k ak'), T(108, 111, ['Kondensat-', 'ableiter'], { a: 'end' }),
    P('M126 152H230', 'n a'), P('M230 152H126', 'n a'), T(178, 145, 'alle 25–35 m', { a: 'middle', b: 1 }), T(14, 218, 'Kondensat zurück zum Kessel'));

  BILD.entwaesserung = () => bild(360, 268, 'Entwässerungsstutzen mit Ableiter, Schmutzfänger, Bypass und exzentrischer Reduktion',
    fl(8, 14, 344, 26, 0, 'da'), P('M8 14H352M8 40H62M94 40H352'), P('M62 40V104H94V40'), fl(63, 78, 30, 25, 0),
    P('M78 104V118', 'k'), ventil(78, 129, 1), P('M78 140V160', 'k ak'), T(90, 158, 'Schmutzablass'),
    P('M94 76H340', 'k ak'), ventil(132, 76), Q('M156 68H172V84H156Z', 'bg'), box(156, 68, 16, 16, 2), P('M166 84L178 98M156 84L172 68', ''),
    ableiter(212, 76), ventil(252, 76), P('M112 76V116H286V76', 'k'), ventil(212, 116),
    T(170, 60, 'Schmutzfänger', { a: 'middle' }), T(224, 60, 'Ableiter'), T(212, 140, 'Bypass für die Wartung', { a: 'middle' }), T(56, 66, 'Stutzen', { a: 'end' }),
    P('M20 196H70L92 208H140M20 228H140'), Q('M20 220H140V228H20Z', 'wa'), T(80, 250, ['Exzentrisch: läuft ab'], { a: 'middle', b: 1 }),
    P('M210 192H262L284 200H336M210 228H262L284 220H336'), Q('M210 216H273L262 228H210Z', 'wa'), T(272, 250, 'Konzentrisch: Wassersack', { a: 'middle' }));

  BILD.kreislauf = () => {
    const y = x => 34 + 12 * (x - 24) / 318;
    return bild(360, 336, 'Dampf-Kondensat-Kreislauf vom Kessel über Verbraucher zurück zum Kessel',
      P(`M24 236V34L342 46`, 'h'), P('M24 140V120', 'h ah'), T(84, 27, 'Dampf', { c: 'ho', b: 1 }),
      P('M342 46V28', 'h'), box(334, 14, 16, 14, 3), T(326, 24, 'Entlüftung', { a: 'end' }),
      ...[236, 290].map(x => P(`M${x} ${y(x)}V71`, 'h') + wt(x, 84) + P(`M${x} 97V115`, 'k')), P('M342 46V115', 'h'),
      ...[236, 290, 342].map(x => ableiter(x, 124) + P(`M${x} 133V${(153 + (342 - x) * .09).toFixed(1)}`, 'k')),
      P('M342 153L200 166V173', 'k ak'),
      T(230, 67, 'Verbraucher', { a: 'end', b: 1 }), T(222, 121, ['Kondensat-', 'ableiter'], { a: 'end', b: 1 }),
      fl(164, 184, 48, 17, 0), box(164, 174, 48, 28, 3), P('M174 174V158', 'n a'), T(220, 187, ['Kondensat-', 'sammelbehälter'], { b: 1 }),
      P('M188 202V226H179', 'k'), P('M157 226H154V118H111', 'k ak'), pumpe(168, 226, 'l'),
      fl(63, 143, 72, 14, 9), box(62, 128, 74, 29, 12), box(90, 112, 18, 16, 3), T(62, 88, ['Speisewasser-', 'behälter'], { b: 1 }),
      P('M350 266H262', 'k'), box(232, 248, 12, 32, 5), box(250, 248, 12, 32, 5), P('M232 266H146V143H138', 'k ak'),
      T(352, 258, 'Frischwasser', { a: 'end' }), T(247, 297, ['Wasser-', 'aufbereitung'], { a: 'middle' }),
      P('M90 157V188', 'k'), P('M90 211V234', 'k ak'), pumpe(90, 200, 'u'), T(76, 197, ['Speise-', 'pumpe'], { a: 'end' }),
      fl(15, 262, 90, 30, 8), box(14, 238, 92, 55, 9), T(114, 288, 'Dampferzeuger', { b: 1 }),
      P('M34 293V322', 'k ak'), T(44, 324, 'Absalzen, Abschlämmen'));
  };

  BILD.rueckstau = () => bild(360, 238, 'Kondensatrückstau: Dampfdruck p1 kleiner als Gegendruck p2',
    P('M8 44H182V70', 'h'), ventil(64, 44, 0, 1), T(64, 70, ['Regelventil', 'fast zu'], { a: 'middle' }),
    P('M132 44V32', 'n'), kr(132, 22, 10), T(148, 26, 'p1 Dampfdruck', { b: 1 }),
    `<clipPath id="rsc"><rect x="152" y="72" width="116" height="54" rx="22"/></clipPath><rect class="wa" clip-path="url(#rsc)" x="152" y="90" width="116" height="38"/>`,
    box(152, 72, 116, 54, 22), P('M268 88H190Q178 99 190 110H268'), P('M268 72V126'), P('M268 88H326V60', 'a'), P('M326 142V110H270', 'a'),
    T(352, 54, 'Produkt', { a: 'end', f: 1 }), T(208, 144, 'Kondensat staut auf', { b: 1 }),
    P('M196 126V160', 'k'), ableiter(196, 170), P('M196 179V204H40V112', 'k ak'), T(210, 174, 'Kondensatableiter'),
    P('M116 204V190', 'n'), kr(116, 180, 10), T(132, 196, '', { f: 1 }), T(116, 226, 'p2 Gegendruck', { a: 'middle', b: 1 }), T(50, 130, ['Kondensat', 'muss hinauf']));

  BILD.heisswasser = () => bild(360, 268, 'Heißwasserkreis mit Druckhaltegefäß auf der Saugseite der Pumpe',
    P('M92 128V38H302V92', 'h ah'), box(70, 130, 44, 70, 6), P('M70 200L114 130', 'n'), T(122, 160, ['Wärme-', 'tauscher', '(mit Dampf)']),
    wt(302, 106), P('M302 119V230H164', 'k ak'), P('M139 230H92V202', 'k ak'), pumpe(151, 230, 'l'),
    P('M232 230V206', 'k'), fl(215, 184, 34, 21, 6), box(214, 154, 36, 52, 10), P('M214 184Q232 172 250 184'),
    T(236, 146, 'Druckhaltegefäß', { a: 'middle', b: 1 }), T(256, 172, ['Gas', 'Wasser'], { c: 'mu' }), T(151, 256, 'Kreislaufpumpe', { a: 'middle' }), T(290, 246, 'Saugseite', { a: 'end' }),
    T(284, 110, 'Verbraucher', { a: 'end' }), T(197, 28, 'Höchster Punkt: hier verdampft es zuerst', { a: 'middle', b: 1 }),
    P('M92 84H64'), ventil(54, 84), P('M44 84H34V70', 'a'), T(4, 104, ['Sicherheits-', 'ventil'], {}));

  BILD.behaelter = () => bild(360, 306, 'Stehender Behälter mit Stutzen, Mannloch und Tragelementen',
    Q('M130 90A50 26 0 0 1 230 90V212A50 26 0 0 1 130 212Z', 'so'), P('M130 90A50 26 0 0 1 230 90V212A50 26 0 0 1 130 212Z'), P('M130 90H230M130 212H230', 'n'),
    P('M140 226V288M130 288H150M220 226V288M210 288H230', '', 'stroke-width="2.6"'),
    P('M172 65V48H188V65M167 48H193'), P('M206 69V56H220V74M202 56H224'), P('M148 72A6 6 0 1 1 156 69'),
    P('M230 128H250V152H230M250 122V158'), P('M130 118H112V136L130 142M106 118H130', '', 'stroke-width="2.4"'), P('M172 237V256H188V237M167 256H193'), P('M230 196H240V204H230'),
    T(180, 38, 'Stutzen', { a: 'middle', b: 1 }), P('M224 52L252 40', 'n'), T(256, 42, 'Mannloch'), P('M148 66L112 48', 'n'), T(110, 48, 'Hebeöse', { a: 'end' }),
    T(258, 144, ['Stutzen, DN', 'wie das Rohr']), T(100, 122, ['Pratze', '(am Stahlbau)'], { a: 'end' }), T(248, 204, 'Erdungslasche'),
    P('M126 224L104 214', 'n'), T(102, 206, ['Gewölbter', 'Boden'], { a: 'end', b: 1 }), T(122, 276, ['Füße oder', 'Standzarge'], { a: 'end' }), T(180, 274, 'Entleerung', { a: 'middle' }));

  // Wärmetauscher-Bauformen als drei kleine Skizzen
  BILD.wtRohr = () => bild(132, 84, 'Rohrbündel', fl(26, 18, 80, 46, 0, 'so'), box(26, 18, 80, 46, 2), P('M26 18Q6 41 26 64M106 18Q126 41 106 64'),
    P('M26 28H106M26 38H106M26 48H106M26 58H106', 'n'), P('M52 18V52M80 30V64'), P('M36 4V16', 'h ah'), P('M96 64V80', 'k ak'), P('M130 41H118', 'a'), P('M14 41H2', 'a'));
  BILD.wtPlatte = () => bild(132, 84, 'Platten', ...[0, 1, 2, 3, 4].map(i => `<g transform="translate(${22 + i * 19} ${8 + (4 - i) * 2})">` + Q('M0 0L16 -4V56L0 60Z', i % 2 ? 'wa' : 'da') + P('M0 0L16 -4V56L0 60Z') + P(i % 2 ? 'M8 44V14' : 'M8 12V42', i % 2 ? 'k ak' : 'h ah') + `</g>`));
  BILD.wtSpirale = () => {
    const sp = o => { let d = ''; for (let i = 0; i <= 110; i++) { const a = i / 110 * 6 * Math.PI, r = 6 + i / 110 * 32; d += `${i ? 'L' : 'M'}${(66 + r * Math.cos(a + o)).toFixed(1)} ${(42 + r * Math.sin(a + o)).toFixed(1)}`; } return d; };
    return bild(132, 84, 'Spirale', P(sp(0), 'h'), P(sp(Math.PI), 'k'));
  };

  BILD.rohrtempo = () => {
    const d = [['Wasser, längere Leitung', .5, 1, 'k'], ['Öl', 1, 2, ''], ['Wasser nach Kreiselpumpe', 1.5, 3, 'k'], ['Gas, niedriger Druck', 5, 30, ''], ['Dampf 1–10 bar', 15, 20, 'h'], ['Dampf 10–40 bar', 20, 40, 'h'], ['Dampf 40–125 bar', 30, 60, 'h']];
    const x = v => 12 + Math.log(v / .5) / Math.log(120) * 336;
    return bild(360, 268, 'Übliche Strömungsgeschwindigkeiten in Rohrleitungen',
      ...[.5, 1, 2, 5, 10, 20, 60].map(v => P(`M${x(v)} 6V244`, 'n li') + T(x(v), 260, String(v).replace('.', ','), { a: v === .5 ? 'start' : v === 60 ? 'end' : 'middle', f: 1, c: 'mu', g: 11.5 })),
      ...d.map((r, i) => { const y = 16 + i * 33, l = x(r[1]), e = x(r[2]); return `<rect class="b${r[3] || 'i'}" x="${l.toFixed(1)}" y="${y + 9}" width="${(e - l).toFixed(1)}" height="9" rx="4.5"/>` +
        T(l > 180 ? e : l, y + 3, `${r[0]}: ${String(r[1]).replace('.', ',')}–${r[2]}`, { a: l > 180 ? 'end' : 'start' }); }));
  };

  BILD.signale = () => bild(360, 214, 'Ein- und Ausgänge einer Anlagensteuerung',
    box(138, 14, 84, 176, 8), T(180, 106, 'Steuerung', { a: 'middle', b: 1, f: 1 }),
    P('M104 50H136', 'k ak'), P('M104 146H136', 'k ak'), P('M224 50H256', 'h ah'), P('M224 146H256', 'h ah'),
    T(120, 42, 'AI', { a: 'middle', b: 1 }), T(120, 138, 'DI', { a: 'middle', b: 1 }), T(240, 42, 'DO', { a: 'middle', b: 1 }), T(240, 138, 'AO', { a: 'middle', b: 1 }),
    T(98, 40, ['Messwert', '4–20 mA'], { a: 'end', f: 1 }), T(98, 129, ['Rückmeldung', '„Ventil offen“,', 'Störung'], { a: 'end', f: 1 }),
    T(262, 40, ['EIN / AUS', 'zum Antrieb'], { f: 1 }), T(262, 129, ['mehr / weniger', 'Regelventil,', 'Drehzahl'], { f: 1 }), T(180, 208, 'Eingänge links, Ausgänge rechts', { a: 'middle', f: 1, c: 'mu' }));

  BILD.gelaender = () => bild(360, 206, 'Geländer nach EN 14122 mit Maßen',
    P('M60 172H300', '', 'stroke-width="2.4"'), P([70, 100, 130, 160, 190, 220, 250, 280].map(x => `M${x} 172l-8 8`).join(''), 'n'),
    P('M80 172V28M280 172V28'), P('M66 28H294', '', 'stroke-width="5"'), P('M80 92H280', '', 'stroke-width="3"'), Q('M80 152H280V169H80Z', 'fi'),
    P('M180 32V88', 'n a'), P('M180 88V32', 'n a'), P('M180 96V150', 'n a'), P('M180 150V96', 'n a'), T(188, 64, 'max. 500 mm'), T(188, 126, 'max. 500 mm'),
    P('M320 172V28M314 172H326M314 28H326', 'n'), T(354, 96, ['min.', '1.100', 'mm'], { a: 'end', b: 1 }),
    P('M44 152V172M38 152H50M38 172H50', 'n'), T(34, 150, ['min.', '100', 'mm'], { a: 'end', g: 11 }),
    T(180, 18, 'Handlauf', { a: 'middle', b: 1 }), T(92, 86, 'Knieleiste'), T(180, 200, 'Fußleiste, Spalt max. 10 mm', { a: 'middle' }));

  const mensch = (x, y, c = '') => kr(x, y, 6, c) + P(`M${x} ${y + 6}V${y + 26}M${x - 9} ${y + 13}L${x} ${y + 10}L${x + 9} ${y + 13}M${x} ${y + 26}L${x - 7} ${y + 42}M${x} ${y + 26}L${x + 7} ${y + 42}`, c);
  BILD.befahren = () => bild(360, 292, 'Sicheres Arbeiten in einem Behälter',
    Q('M112 128H256V252A72 22 0 0 1 112 252Z', 'so'), P('M166 128H112V252A72 22 0 0 0 256 252V128H202'),
    P('M184 40L150 128M184 40L218 128', '', 'stroke-width="2.4"'), kr(184, 38, 5), P('M184 43V180', 'n'), mensch(184, 188), P('M176 200H192', 'h'),
    mensch(290, 74), T(306, 86, ['Person', 'außen']), T(184, 22, 'Dreibock, Gurt, Höhensicherung', { a: 'middle', b: 1 }),
    P('M20 150H68V108H140V170', 'k ak'), T(6, 142, 'Frischluft'), T(8, 172, ['nie', 'Sauerstoff'], { c: 'ho' }),
    P('M270 210H258'), P('M340 210H282'), P('M270 200V220M282 200V220', '', 'stroke-width="3.4"'), T(356, 238, ['Steckscheibe,', 'Armatur gesichert'], { a: 'end' }),
    P('M224 128V236M212 236H236M212 230V242M236 230V242'), box(214, 112, 20, 16, 2), P('M264 150L237 124', 'n'), T(268, 156, ['Rührwerk', 'gesperrt']),
    box(126, 206, 26, 18, 3), T(139, 219, 'O₂', { a: 'middle', f: 1, g: 11 }), T(104, 214, ['O₂ und Ex-Gas', 'messen'], { a: 'end' }), T(184, 288, 'Vorher entleeren, reinigen, spülen', { a: 'middle' }));

  BILD.exdreieck = () => bild(360, 208, 'Explosionsdreieck und Ex-Zonen',
    Q('M92 28L166 156H18Z', 'da'), P('M92 28L166 156H18Z', 'h', 'stroke-width="4"'), T(92, 128, 'Explosion', { a: 'middle', f: 1, b: 1, c: 'ho' }),
    T(6, 178, 'Brennstoff', { b: 1 }), T(92, 18, 'Zündquelle', { a: 'middle', b: 1 }), T(180, 178, 'Oxidationsmittel', { a: 'end', b: 1 }),
    `<circle class="z2" cx="272" cy="98" r="82"/><circle class="z1" cx="272" cy="118" r="60"/><circle class="z0" cx="272" cy="140" r="36"/>`,
    T(272, 36, 'Zone 2 / 22', { a: 'middle', b: 1 }), T(272, 51, 'fast nie, kurz', { a: 'middle', f: 1, g: 11.5 }), T(272, 78, 'Zone 1 / 21', { a: 'middle', b: 1 }), T(272, 93, 'gelegentlich', { a: 'middle', f: 1, g: 11.5 }),
    T(272, 138, 'Zone 0 / 20', { a: 'middle', b: 1, c: 'hi0' }), T(272, 153, 'dauerhaft', { a: 'middle', f: 1, c: 'hi0', g: 11.5 }), T(272, 200, 'Gas und Dampf / Staub', { a: 'middle', f: 1, c: 'mu' }));

  // Bilder zu den Rechenbeispielen
  BILD.r12 = () => bild(360, 150, 'Plattenwärmetauscher mit Ethanol und Kühlmedium im Gegenstrom',
    box(120, 34, 120, 74, 4), P('M150 34V108M180 34V108M210 34V108', 'n'), P('M12 54H118', 'a'), P('M240 54H348', 'a'), P('M348 90H242', 'k ak'), P('M120 90H12', 'k ak'),
    T(12, 45, 'Ethanol warm', { f: 1 }), T(348, 45, 'Ethanol kalt', { a: 'end', f: 1 }), T(348, 108, 'Kühlmedium ein', { a: 'end', f: 1, c: 'co' }), T(12, 108, 'Kühlmedium aus', { f: 1, c: 'co' }),
    P('M180 6V32', 'h ah'), T(190, 18, 'Wärme aus der Umgebung (b)', { f: 1, g: 11.5 }), T(180, 134, 'Plattenwärmetauscher', { a: 'middle', f: 1 }));
  BILD.r13 = v => bild(360, 206, 'Dampfbeheizter Wärmetauscher mit Kondensatableiter und zwei Bilanzgrenzen',
    P('M10 60H190', 'h ah'), P('M190 74H84V122', 'k'), P('M204 168V82', 'a'), P('M204 54V20H300', 'a'), wt(204, 67), ableiter(84, 132), P('M84 141V186', 'k ak'),
    box(168, 38, 72, 62, 2, 'h d'), box(60, 108, 48, 46, 2, 'k d'), T(248, 60, 'Grenze 1', { f: 1, c: 'ho' }), T(116, 126, 'Grenze 2', { f: 1, c: 'co' }),
    T(10, 51, `Sattdampf ${v ? v.pD : 10} bar(a)`, { f: 1, c: 'ho' }), T(300, 40, `${v ? v.T2 : 160} °C`, { a: 'end', f: 1 }), T(214, 164, `Produkt ${v ? v.T1 : 120} °C`, { f: 1 }), T(94, 184, `Kondensat und Entspannungsdampf, ${v ? String(v.pK).replace('.', ',') : 3} bar(a)`, { f: 1, c: 'co' }));
  BILD.r14 = () => bild(360, 212, 'Eindampfanlage mit Kondensator',
    P('M8 82H88', 'a'), fl(91, 86, 56, 62, 0), box(90, 52, 58, 97, 6), P('M148 124H118L110 116L126 108H148', 'h'), P('M119 52V22H270V56', 'h ah'),
    wt(270, 70), P('M270 83V130', 'k ak'), P('M350 78H284', 'k ak'), P('M284 62H350', 'k ak'), P('M119 149V180H142', ''), pumpe(154, 180), P('M165 180H206', 'a'),
    T(8, 73, 'Zuckerlösung', { f: 1 }), T(194, 15, 'Brüden', { a: 'middle', f: 1, c: 'ho' }), T(270, 146, 'Brüdenkondensat', { a: 'middle', f: 1, c: 'co' }), T(352, 53, 'Kühlwasser', { a: 'end', f: 1, c: 'co' }), T(212, 184, 'Konzentrat', { f: 1 }), T(250, 104, 'W1', { a: 'end', f: 1 }), T(154, 206, 'P1', { a: 'middle', f: 1 }));
  BILD.r15 = () => bild(360, 262, 'Ammoniakwäscher mit Kreislauf',
    fl(151, 188, 68, 26, 0), box(150, 44, 70, 172, 20), P('M150 92H220M150 160H220M150 92L220 160M220 92L150 160', 'n'), P('M185 44V16H300', 'a'), P('M10 180H148', 'a'), P('M100 236V182', 'a'), P('M10 236H100', ''),
    P('M185 216V240H292V64H190', 'k ak'), P('M185 64L176 76M185 64V78M185 64L194 76', 'k'), pumpe(292, 180, 'o'), wt(292, 122), P('M350 256H292V242', 'a'),
    T(10, 171, '[1] Luft', { f: 1 }), T(10, 227, '[2] Ammoniak', { f: 1 }), T(196, 30, '[4] Reingas', { f: 1 }), T(352, 249, '[3] Säure', { a: 'end', f: 1 }), T(200, 234, '[5]', { f: 1, c: 'co' }), T(308, 126, 'Kühler', { f: 1 }), T(308, 184, 'Pumpe', { f: 1 }), T(140, 126, 'Wäscher', { a: 'end', f: 1 }));
}

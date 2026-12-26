// Rechenbeispiele für Anlagenplanung. r11–r15 sind die Beispiele 1.1–1.5 aus der Vorlesung mit den Zahlen von dort,
// k1–k7 sind kurze Rechnungen zu den Folien. "neu" liefert andere Zahlen, "loes" rechnet, "wege" zeigt den Lösungsweg.
{
  // Zahl schreiben: 1.234,5
  const z = (x, n = 0) => Number(x).toLocaleString('de-DE', { minimumFractionDigits: n, maximumFractionDigits: n }).replace('-', '−');
  const DN = [15, 20, 25, 32, 40, 50, 65, 80, 100, 125, 150, 200, 250, 300, 350, 400];
  const dn = d => DN.find(x => x >= d) || DN.at(-1);
  // Sattdampf: Temperatur, h', Verdampfungsenthalpie. Kondensat: Temperatur, h', h'', v''
  const SATT = { 6: [158.8, 671, 2086], 8: [170.4, 721, 2047], 10: [179.9, 763, 2015], 12: [188.0, 799, 1985] };
  const KOND = { 2: [120.2, 505, 2706, .886], 2.5: [127.4, 535, 2717, .719], 3: [133.5, 562, 2725, .606], 4: [143.6, 605, 2738, .462] };

  FAECHER.find(f => f.id === 'apa5').rechnen = [
    { id: 'r11', t: 1, name: '1.1 Trockner mit Umluft', bild: 'trockner',
      start: { m1: 1000, w1: 60, w2: 10, m3: 50000, w4: 5, w5: 1.2 },
      neu: w => ({ m1: w([800, 1200, 1500, 2000]), w1: w([55, 60, 65, 70]), w2: w([8, 10, 12]), m3: w([60000, 70000, 80000]), w4: w([4.5, 5, 5.5]), w5: w([1, 1.2]) }),
      angabe: v => [`In den Trockner gehen m1 = ${z(v.m1)} kg/h Gut mit ${z(v.w1)} % Wasser. Das Produkt m2 hat noch ${z(v.w2)} % Wasser.`,
        `Getrocknet wird mit m3 = ${z(v.m3)} kg/h Mischluft. Die Abluft enthält ${z(v.w4, v.w4 % 1 ? 1 : 0)} % Wasser, die Frischluft ${z(v.w5, 1)} %.`, 'Berechne alle anderen Ströme und den Wassergehalt der Mischluft.'],
      loes: v => {
        const m2 = v.m1 * (100 - v.w1) / (100 - v.w2), W = v.m1 - m2, k = (100 - v.w4) / (100 - v.w5), m7 = W / (1 - k), m5 = k * m7, m6 = v.m3 - m5, m4 = m6 + m7;
        return { m2, W, k, m7, m5, m6, m4, w3: (m5 * v.w5 + m6 * v.w4) / v.m3 };
      },
      felder: [['m2', 'Produkt m2', 'kg/h', 0], ['m7', 'Fortluft m7', 'kg/h', 0], ['m5', 'Frischluft m5', 'kg/h', 0], ['m6', 'Rückluft m6', 'kg/h', 0], ['m4', 'Abluft m4', 'kg/h', 0], ['w3', 'Wasser in der Mischluft', '%', 2]],
      wege: (v, l) => [
        ['Trockenmasse bleibt gleich (Grenze Rot)', `m2 = m1 · (1 − ${z(v.w1 / 100, 2)}) / (1 − ${z(v.w2 / 100, 2)}) = ${z(v.m1)} · ${z(1 - v.w1 / 100, 2)} / ${z(1 - v.w2 / 100, 2)} = ${z(l.m2)} kg/h`],
        ['Verdampftes Wasser', `m1 − m2 = ${z(v.m1)} − ${z(l.m2)} = ${z(l.W)} kg/h. Das nimmt die Luft mit: m7 = m5 + ${z(l.W)}`],
        ['Trockene Luft bleibt gleich', `m5 · (1 − ${z(v.w5 / 100, 3)}) = m7 · (1 − ${z(v.w4 / 100, 3)}), also m5 = ${z(l.k, 4)} · m7`],
        ['Einsetzen', `m7 · (1 − ${z(l.k, 4)}) = ${z(l.W)}, also m7 = ${z(l.m7)} kg/h und m5 = ${z(l.m5)} kg/h`],
        ['Mischpunkt (Grenze Blau)', `m6 = m3 − m5 = ${z(v.m3)} − ${z(l.m5)} = ${z(l.m6)} kg/h`],
        ['Abluftknoten (Grenze Grün)', `m4 = m6 + m7 = ${z(l.m6)} + ${z(l.m7)} = ${z(l.m4)} kg/h`],
        ['Wasser in der Mischluft', `(m5 · ${z(v.w5, 1)} % + m6 · ${z(v.w4, 1)} %) / m3 = ${z(l.w3, 2)} %`],
        ['Passt das?', `Hinein: m1 + m5 = ${z(v.m1 + l.m5)} kg/h. Hinaus: m2 + m7 = ${z(l.m2 + l.m7)} kg/h.`],
      ] },

    { id: 'r12', t: 2, name: '1.2 Ethanol kühlen', bild: 'r12',
      start: { mE: 3400, T1: 20, T2: 2, mK: 2500, pg: 40, Tk: -15, Qu: 4 },
      neu: w => ({ mE: w([2800, 3000, 3600, 4000]), T1: w([18, 20, 22]), T2: w([2, 4, 5]), mK: w([2800, 3200, 3600]), pg: w([30, 35, 45]), Tk: w([-15, -12, -10]), Qu: w([3, 5, 6]) }),
      angabe: v => [`${z(v.mE)} kg/h Ethanol werden von ${v.T1} auf ${v.T2} °C gekühlt. Kühlmedium: ${z(v.mK)} kg/h mit ${v.pg} % Propylenglykol und ${100 - v.pg} % Wasser, Eintritt ${z(v.Tk)} °C.`,
        'cp: Ethanol 106 kJ/(kmol·K) bei 46,07 kg/kmol, Propylenglykol 189 J/(mol·K) bei 76,1 g/mol, Wasser 4,2 kJ/(kg·K).',
        `a) Wie warm kommt das Kühlmedium heraus? b) Wie warm, wenn noch ${v.Qu} MJ/h aus der Umgebung dazukommen?`],
      loes: v => {
        const cE = 106 / 46.07, cP = 189 / 76.1, cK = v.pg / 100 * cP + (1 - v.pg / 100) * 4.2, Qh = v.mE * cE * (v.T1 - v.T2), dT = Qh / (v.mK * cK), dTb = (Qh + v.Qu * 1000) / (v.mK * cK);
        return { cE, cP, cK, Qh, Q: Qh / 3600, dT, dTb, Ta: v.Tk + dT, Tb: v.Tk + dTb };
      },
      felder: [['cK', 'cp vom Kühlmedium', 'kJ/(kg·K)', 2], ['Q', 'Wärmestrom', 'kW', 1], ['Ta', 'a) Austritt', '°C', 1, .3], ['Tb', 'b) Austritt', '°C', 1, .3]],
      wege: (v, l) => [
        ['cp auf kg umrechnen', `Ethanol: 106 / 46,07 = ${z(l.cE, 2)} kJ/(kg·K). Propylenglykol: 189 / 76,1 = ${z(l.cP, 2)} kJ/(kg·K)`],
        ['cp vom Gemisch', `${z(v.pg / 100, 2)} · ${z(l.cP, 2)} + ${z(1 - v.pg / 100, 2)} · 4,2 = ${z(l.cK, 2)} kJ/(kg·K)`],
        ['Was das Ethanol abgibt', `Q = m · cp · ΔT = ${z(v.mE)} · ${z(l.cE, 2)} · ${v.T1 - v.T2} = ${z(l.Qh)} kJ/h = ${z(l.Q, 1)} kW`],
        ['a) Erwärmung vom Kühlmedium', `ΔT = Q / (m · cp) = ${z(l.Qh)} / (${z(v.mK)} · ${z(l.cK, 2)}) = ${z(l.dT, 1)} K, also ${z(v.Tk)} + ${z(l.dT, 1)} = ${z(l.Ta, 1)} °C`],
        ['b) Mit Wärme aus der Umgebung', `ΔT = (${z(l.Qh)} + ${z(v.Qu * 1000)}) / (${z(v.mK)} · ${z(l.cK, 2)}) = ${z(l.dTb, 1)} K, also ${z(l.Tb, 1)} °C`],
        ['Passt das?', `Das Kühlmedium bleibt kälter als der Ethanol-Eintritt (${v.T1} °C). Im Gegenstrom geht das. Gleichstrom ginge nur, wenn es unter ${v.T2} °C bleibt.`],
      ] },

    { id: 'r13', t: 8, name: '1.3 Entspannungsdampf', bild: 'r13',
      start: { m: 10000, cp: 3.2, T1: 120, T2: 160, pD: 10, pK: 3 },
      neu: w => { const pD = w([8, 10, 12]); return { m: w([6000, 8000, 12000, 15000]), cp: w([3.2, 3.6, 3.9]), T1: w([90, 100, 110]), T2: { 8: 150, 10: 160, 12: 165 }[pD], pD, pK: w([2, 2.5, 3, 4]) }; },
      angabe: v => { const a = SATT[v.pD], b = KOND[v.pK]; return [`${z(v.m)} kg/h Produkt (cp = ${z(v.cp, 1)} kJ/(kg·K)) werden mit Sattdampf von ${v.pD} bar(a) von ${v.T1} auf ${v.T2} °C erhitzt. Hinter dem Kondensatableiter herrschen ${z(v.pK, v.pK % 1 ? 1 : 0)} bar(a).`,
        `Dampftafel: Δh_v = ${z(a[2])} und h' = ${z(a[1])} kJ/kg bei ${v.pD} bar(a). h' = ${z(b[1])} und h'' = ${z(b[2])} kJ/kg bei ${z(v.pK, v.pK % 1 ? 1 : 0)} bar(a).`, 'a) Wie viel Dampf brauchst du? b) Wie viel Entspannungsdampf entsteht?']; },
      loes: v => { const [, h1, hv] = SATT[v.pD], [, g1, g2, vd] = KOND[v.pK], Qh = v.m * v.cp * (v.T2 - v.T1), mD = Qh / hv, x = (h1 - g1) / (g2 - g1); return { h1, hv, g1, g2, vd, Qh, Q: Qh / 3600, mD, x: x * 100, mE: x * mD, Vd: x * mD * vd, Vw: (1 - x) * mD / 930 }; },
      felder: [['Q', 'Wärmestrom', 'kW', 0], ['mD', 'a) Dampf', 'kg/h', 0], ['x', 'b) Anteil, der verdampft', '%', 1], ['mE', 'b) Entspannungsdampf', 'kg/h', 0]],
      wege: (v, l) => [
        ['Was das Produkt braucht', `Q = m · cp · ΔT = ${z(v.m)} · ${z(v.cp, 1)} · ${v.T2 - v.T1} = ${z(l.Qh)} kJ/h = ${z(l.Q)} kW`],
        ['a) Dampf (Grenze 1)', `m = Q / Δh_v = ${z(l.Qh)} / ${z(l.hv)} = ${z(l.mD)} kg/h`],
        ['Warum es nachverdampft', `Das Kondensat bringt h' = ${z(l.h1)} kJ/kg mit. Bei ${z(v.pK, v.pK % 1 ? 1 : 0)} bar(a) kann Wasser nur ${z(l.g1)} kJ/kg halten. Der Rest verdampft einen Teil.`],
        ['b) Anteil (Grenze 2)', `x = (${z(l.h1)} − ${z(l.g1)}) / (${z(l.g2)} − ${z(l.g1)}) = ${z(l.x, 1)} %`],
        ['b) Menge', `${z(l.x / 100, 3)} · ${z(l.mD)} = ${z(l.mE)} kg/h`],
        ['Was heißt das für die Leitung?', `Der Dampf braucht ${z(l.Vd)} m^3/h, das Wasser nur ${z(l.Vw, 1)} m^3/h. Deshalb bestimmt der Entspannungsdampf die Nennweite.`],
      ] },

    { id: 'r14', t: 12, name: '1.4 Zuckerlösung eindampfen', bild: 'r14',
      start: { m: 3000, x1: 3, x2: 30, dK: 12, w: 2, rho: 1130 },
      neu: w => ({ m: w([2000, 2500, 4000]), x1: w([4, 5, 6]), x2: w([30, 40]), dK: w([8, 10, 15]), w: w([1.5, 2]), rho: w([1130, 1180]) }),
      angabe: v => [`${z(v.m)} kg/h Zuckerlösung werden bei 1,1 bar(a) von ${v.x1} % auf ${v.x2} % Zucker eingedampft. Der Brüden hat 106 °C und kondensiert bei 102 °C.`,
        `Dampf: cp = 2,1 kJ/(kg·K), Δh_v = 2.250 kJ/kg. Kühlwasser: cp = 4,2 kJ/(kg·K), darf sich um ${v.dK} K erwärmen, höchstens ${z(v.w, v.w % 1 ? 1 : 0)} m/s. Konzentrat: ${z(v.rho)} kg/m^3.`,
        'a) Leistung vom Kondensator, b) Kühlwasser, c) Durchmesser der Kühlwasserleitung, d) Volumenstrom vom Konzentrat.'],
      loes: v => { const mK = v.m * v.x1 / v.x2, mB = v.m - mK, Qh = mB * (2.1 * 4 + 2250), mW = Qh / (4.2 * v.dK), V = mW / 1000 / 3600, d = Math.sqrt(4 * V / (Math.PI * v.w)) * 1000; return { mK, mB, Qh, Q: Qh / 3600, mW, tW: mW / 1000, V, d, vK: mK / v.rho * 1000 }; },
      felder: [['mK', 'Konzentrat', 'kg/h', 0], ['Q', 'a) Leistung', 'kW', 0], ['tW', 'b) Kühlwasser', 't/h', 0], ['d', 'c) Innendurchmesser', 'mm', 0], ['vK', 'd) Konzentrat', 'l/h', 0]],
      wege: (v, l) => [
        ['Zucker bleibt gleich', `Konzentrat = ${z(v.m)} · ${v.x1} / ${v.x2} = ${z(l.mK)} kg/h, Brüden = ${z(v.m)} − ${z(l.mK)} = ${z(l.mB)} kg/h`],
        ['a) Brüden abkühlen und kondensieren', `Q = ${z(l.mB)} · (2,1 · (106 − 102) + 2.250) = ${z(l.Qh)} kJ/h = ${z(l.Q)} kW`],
        ['b) Kühlwasser', `m = Q / (cp · ΔT) = ${z(l.Qh)} / (4,2 · ${v.dK}) = ${z(l.mW)} kg/h, rund ${z(l.tW)} t/h`],
        ['c) Leitung', `V = ${z(l.tW)} m^3/h = ${z(l.V, 4)} m^3/s. d = √(4 · V / (π · w)) = ${z(l.d / 1000, 3)} m, also DN ${dn(l.d)}`],
        ['d) Pumpe', `V = ${z(l.mK)} / ${z(v.rho)} = ${z(l.vK / 1000, 3)} m^3/h = ${z(l.vK)} l/h`],
        ['Merk dir', `Das Abkühlen um 4 K bringt nur 8,4 kJ/kg, das Kondensieren 2.250 kJ/kg.`],
      ] },

    { id: 'r15', t: 1, name: '1.5 Ammoniakwäscher', bild: 'r15',
      start: { V1: 500, V4: 506, a: 89, u: 10, y: .010, h: 5 },
      neu: w => { const V1 = w([400, 600, 800, 1000]); return { V1, V4: V1 * 1.012, a: w([85, 90, 92]), u: w([5, 10, 15]), y: w([.008, .010, .012]), h: w([4, 6, 8]) }; },
      angabe: v => [`Ein Wäscher holt ${v.a} % vom Ammoniak aus der Luft. Hinein gehen ${z(v.V1)} Nm^3/h Luft mit 1,92 Mol-% H2O, dazu 25-prozentige Ammoniaklösung (907 kg/m^3). Heraus kommen ${z(v.V4, v.V4 % 1 ? 1 : 0)} Nm^3/h Reingas mit 3,07 Mol-% H2O und ${z(v.y, 3)} Mol-% NH3.`,
        `Gewaschen wird mit 30-prozentiger Schwefelsäure, ${v.u} % Überschuss auf das zugeführte Ammoniak: 2 NH3 + H2SO4 → (NH4)2SO4. Im Kreislauf sind am Anfang 600 kg Wasser.`,
        `a) Wie viel Ammoniaklösung? b) Wie viel Säure? c) Wie viel Wasser ist nach ${v.h} h im Kreislauf?`],
      loes: v => {
        const n4 = v.V4 * 1000 / 22.41, nr = n4 * v.y / 100, n2 = nr / (1 - v.a / 100), g2 = n2 * 17, L = g2 / .25, l = L / 907, nS = n2 / 2 * (1 + v.u / 100), gS = nS * 98.1, S = gS / .3 / 1000;
        const w1 = v.V1 * 1000 / 22.41 * .0192 * 18 / 1000, w2 = L * .75 / 1000, w3 = S * .7, w4 = n4 * .0307 * 18 / 1000, d = w1 + w2 + w3 - w4;
        return { n4, nr, n2, g2, L, l, nS, gS, S, w1, w2, w3, w4, d, W: 600 + d * v.h };
      },
      felder: [['l', 'a) Ammoniaklösung', 'l/h', 2, .04], ['S', 'b) Schwefelsäure 30 %', 'kg/h', 2], ['W', 'c) Wasser im Kreislauf', 'kg', 1, .6]],
      wege: (v, l) => [
        ['NH3 im Reingas', `n = ${z(v.V4 * 1000)} l / 22,41 l/mol = ${z(l.n4)} mol/h, davon ${z(v.y, 3)} % = ${z(l.nr, 2)} mol/h`],
        ['Das ist der Rest', `${v.a} % werden abgeschieden, ${100 - v.a} % bleiben im Gas. Zugabe = ${z(l.nr, 2)} / ${z(1 - v.a / 100, 2)} = ${z(l.n2, 1)} mol/h`],
        ['a) Ammoniaklösung', `${z(l.n2, 1)} mol/h · 17 g/mol = ${z(l.g2)} g/h. Als 25-prozentige Lösung: ${z(l.g2)} / 0,25 = ${z(l.L)} g/h. Durch 907 g/l = ${z(l.l, 2)} l/h`],
        ['Reaktion', `2 mol NH3 brauchen 1 mol Säure. Mit ${v.u} % Überschuss: ${z(l.n2, 1)} / 2 · ${z(1 + v.u / 100, 2)} = ${z(l.nS, 1)} mol/h`],
        ['b) Säure', `${z(l.nS, 1)} · 98,1 g/mol = ${z(l.gS)} g/h. Als 30-prozentige Säure: ${z(l.S, 2)} kg/h`],
        ['Wasserbilanz pro Stunde', `Luft ${z(l.w1, 2)} + Ammoniaklösung ${z(l.w2, 2)} + Säure ${z(l.w3, 2)} − Reingas ${z(l.w4, 2)} = ${z(l.d, 2)} kg/h`],
        ['c) Nach ' + v.h + ' h', `600 ${l.d < 0 ? '−' : '+'} ${v.h} · ${z(Math.abs(l.d), 2)} = ${z(l.W, 1)} kg`],
      ] },

    { id: 'k1', kurz: 1, t: 7, name: 'Wärmedehnung',
      start: { L: 10, dT: 150, b: 17 }, neu: w => ({ L: w([6, 12, 25, 40]), dT: w([80, 110, 130, 165]), b: w([12, 17]) }),
      angabe: v => [`Ein Rohr aus ${v.b === 17 ? 'Edelstahl' : 'C-Stahl'} ist ${v.L} m lang und wird um ${v.dT} K wärmer. β = ${v.b} · 10^−6 1/K. Um wie viel wird es länger?`],
      loes: v => ({ d: v.L * v.b * v.dT / 1000 }), felder: [['d', 'Längenänderung', 'mm', 1]],
      wege: (v, l) => [['Einsetzen', `ΔL = L · β · ΔT = ${v.L} m · ${v.b} · 10^−6 · ${v.dT} = ${z(l.d / 1000, 4)} m = ${z(l.d, 1)} mm`]] },

    { id: 'k7', kurz: 1, t: 3, name: 'Dampfmenge',
      start: { Q: 200, p: 5, hv: 2108 }, neu: w => { const p = w([2, 3, 4, 10]); return { Q: w([80, 150, 320, 500]), p, hv: { 2: 2202, 3: 2163, 4: 2133, 10: 2015 }[p] }; },
      angabe: v => [`Ein Wärmetauscher braucht ${v.Q} kW. Geheizt wird mit Sattdampf von ${v.p} bar(a), Δh_v = ${z(v.hv)} kJ/kg. Wie viel Dampf ist das pro Stunde?`],
      loes: v => ({ m: v.Q * 3600 / v.hv }), felder: [['m', 'Dampf', 'kg/h', 0]],
      wege: (v, l) => [['kW in kJ/h', `${v.Q} kW · 3.600 = ${z(v.Q * 3600)} kJ/h`], ['Durch die Verdampfungsenthalpie', `m = ${z(v.Q * 3600)} / ${z(v.hv)} = ${z(l.m)} kg/h`]] },

    { id: 'k2', kurz: 1, t: 12, name: 'Nennweite',
      start: { V: 20, w: 2 }, neu: w => ({ V: w([5, 12, 35, 60, 90]), w: w([1.5, 2, 2.5]) }),
      angabe: v => [`${v.V} m^3/h Wasser sollen mit ${z(v.w, v.w % 1 ? 1 : 0)} m/s durch ein Rohr. Wie groß ist der Innendurchmesser, und welche Nennweite nimmst du?`],
      loes: v => ({ d: Math.sqrt(4 * v.V / 3600 / (Math.PI * v.w)) * 1000 }), felder: [['d', 'Innendurchmesser', 'mm', 0]],
      wege: (v, l) => [['In m^3/s umrechnen', `${v.V} / 3.600 = ${z(v.V / 3600, 5)} m^3/s`], ['Durchmesser', `d = √(4 · V / (π · w)) = ${z(l.d / 1000, 4)} m = ${z(l.d)} mm`], ['Nächste Nennweite', `DN ${dn(l.d)}. Danach den Druckverlust prüfen.`]] },

    { id: 'k3', kurz: 1, t: 11, name: 'Förderhöhe',
      start: { h: 8, p: 1.2, r: 998 }, neu: w => ({ h: w([4, 6, 12, 15]), p: w([.8, 1.5, 2.1]), r: w([998, 1130, 789]) }),
      angabe: v => [`Eine Pumpe fördert eine Flüssigkeit (ρ = ${z(v.r)} kg/m^3) ${v.h} m hinauf. Rohre und Apparate kosten ${z(v.p, 1)} bar. Wie groß ist die Förderhöhe?`],
      loes: v => ({ a: v.p * 1e5 / v.r / 9.81, H: v.h + v.p * 1e5 / v.r / 9.81 }), felder: [['H', 'Förderhöhe', 'm', 1]],
      wege: (v, l) => [['Druckverlust in m', `Δp / (ρ · g) = ${z(v.p * 1e5)} Pa / (${z(v.r)} · 9,81) = ${z(l.a, 1)} m`], ['Plus Höhe', `H = ${v.h} + ${z(l.a, 1)} = ${z(l.H, 1)} m`]] },

    { id: 'k4', kurz: 1, t: 11, name: 'Drehzahl ändern',
      start: { n1: 1450, n2: 1160, Q: 40, H: 20, P: 3.5 }, neu: w => ({ n1: 1450, n2: w([725, 1015, 1305]), Q: w([25, 60, 80]), H: w([15, 25, 32]), P: w([2.2, 5.5, 7.5]) }),
      angabe: v => [`Eine Kreiselpumpe läuft mit ${z(v.n1)} 1/min, fördert ${v.Q} m^3/h auf ${v.H} m und braucht ${z(v.P, 1)} kW. Jetzt läuft sie mit ${z(v.n2)} 1/min. Was ändert sich?`],
      loes: v => { const f = v.n2 / v.n1; return { f, Q: v.Q * f, H: v.H * f ** 2, P: v.P * f ** 3 }; }, felder: [['Q', 'Menge', 'm^3/h', 1], ['H', 'Förderhöhe', 'm', 1], ['P', 'Leistung', 'kW', 2]],
      wege: (v, l) => [['Verhältnis', `${z(v.n2)} / ${z(v.n1)} = ${z(l.f, 2)}`], ['Menge ~ n', `${v.Q} · ${z(l.f, 2)} = ${z(l.Q, 1)} m^3/h`], ['Höhe ~ n^2', `${v.H} · ${z(l.f ** 2, 2)} = ${z(l.H, 1)} m`], ['Leistung ~ n^3', `${z(v.P, 1)} · ${z(l.f ** 3, 3)} = ${z(l.P, 2)} kW`]] },

    { id: 'k5', kurz: 1, t: 11, name: 'NPSH prüfen',
      start: { T: 95, h: 3, v: .6, P: 3 }, neu: w => ({ T: w([80, 90, 95]), h: w([1, 1.5, 2, 4]), v: w([.3, .5, .8]), P: w([2, 2.5, 4]) }),
      angabe: v => { const [pD, r] = { 80: [.474, 972], 90: [.702, 965], 95: [.846, 962] }[v.T]; return [`Kondensat mit ${v.T} °C steht in einem offenen Behälter (1,013 bar(a)). Der Spiegel liegt ${z(v.h, v.h % 1 ? 1 : 0)} m über dem Pumpeneintritt, die Saugleitung kostet ${z(v.v, 1)} m. Dampfdruck ${z(pD, 3)} bar, ρ = ${r} kg/m^3.`, `Wie groß ist NPSH_A, und reicht das für eine Pumpe mit NPSH_P = ${z(v.P, 1)} m? Die Geschwindigkeit kannst du vernachlässigen.`]; },
      loes: v => { const [pD, r] = { 80: [.474, 972], 90: [.702, 965], 95: [.846, 962] }[v.T], a = (1.013 - pD) * 1e5 / r / 9.81; return { pD, r, a, N: v.h - v.v + a }; }, felder: [['N', 'NPSH der Anlage', 'm', 1, .15]],
      wege: (v, l) => [['Abstand zum Dampfdruck', `(1,013 − ${z(l.pD, 3)}) · 10^5 / (${l.r} · 9,81) = ${z(l.a, 1)} m`], ['Höhe und Verlust', `NPSH_A = ${z(v.h, 1)} − ${z(v.v, 1)} + ${z(l.a, 1)} = ${z(l.N, 1)} m`],
        ['Bedingung', `Nötig sind NPSH_P + 0,5 = ${z(v.P + .5, 1)} m. ${l.N > v.P + .5 ? 'Das reicht, keine Kavitation.' : 'Das reicht nicht. Behälter höher stellen oder eine andere Pumpe nehmen.'}`]] },

    { id: 'k6', kurz: 1, t: 10, name: 'Datenblatt W102 prüfen',
      start: { m: 95, V: 7.7, dT: 7 }, neu: w => { const m = w([60, 120, 150, 210]); const dT = w([5, 6, 8]); return { m, dT, V: Math.round(m * 2358 / (998 * 4.18 * dT) * 10) / 10 }; },
      angabe: v => [`Im Datenblatt steht: ${v.m} kg/h Dampf kondensieren bei 0,2 bar(a), Δh_v = 2.358 kJ/kg. Das Kühlwasser (${z(v.V, 1)} m^3/h, ρ = 998 kg/m^3, cp = 4,18 kJ/(kg·K)) wird um ${v.dT} K wärmer.`, 'Passen die beiden Seiten zusammen?'],
      loes: v => ({ a: v.m * 2358 / 3600, b: v.V * 998 * 4.18 * v.dT / 3600 }), felder: [['a', 'Leistung Dampfseite', 'kW', 1], ['b', 'Leistung Wasserseite', 'kW', 1]],
      wege: (v, l) => [['Dampfseite', `${v.m} · 2.358 / 3.600 = ${z(l.a, 1)} kW`], ['Wasserseite', `${z(v.V, 1)} · 998 · 4,18 · ${v.dT} / 3.600 = ${z(l.b, 1)} kW`], ['Vergleich', `Abweichung ${z(Math.abs(l.a - l.b) / l.a * 100, 1)} %. Das passt zusammen.`]] },
  ];
  window.zahl = z;
}

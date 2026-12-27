// Formelzettel für Anlagenplanung. Jede Formel steht so, wie sie in den Folien oder in den
// Rechenbeispielen vorkommt — nichts aus einem Lehrbuch dazuerfunden. t = Thema, auf das die
// Formel zurückgeht; daraus holt die Seite Farbe und Link. g = Zeichen, n = Hinweis.
{
  FAECHER.find(f => f.id === 'apa5').formeln = [
    { name: 'Bilanzen', zeilen: [

      { t: 1, name: 'Massenbilanz', f: 'Eintritt = Austritt + Reaktion + Akkumulation',
        n: 'Stationär und ohne Reaktion bleibt: Eintritt = Austritt. Gilt für die Gesamtmasse und für jede Komponente einzeln.' },

      { t: 1, name: 'Trockenmasse bleibt gleich', f: 'm1 · (1 − w1) = m2 · (1 − w2),  also  m2 = m1 · (1 − w1) / (1 − w2)',
        g: [['m1, m2', 'Massenstrom vor und nach dem Trocknen', 'kg/h'], ['w1, w2', 'Wasseranteil vor und nach dem Trocknen', '–']],
        n: 'Verdampftes Wasser: W = m1 − m2. Dieselbe Rechnung trägt die Luftseite, dort mit der trockenen Luft statt der Trockenmasse.' },

      { t: 1, name: 'Mischpunkt', f: 'w3 = (m5 · w5 + m6 · w4) / m3',
        n: 'Zwei Ströme treffen sich: Der gemeinsame Gehalt ist das mit den Mengen gewichtete Mittel.' },

      { t: 2, name: 'Enthalpiestrom', f: 'H = m · h',
        g: [['H', 'Enthalpiestrom', 'kJ/h'], ['m', 'Massenstrom', 'kg/h'], ['h', 'spezifische Enthalpie', 'kJ/kg']],
        n: 'Einheitenprobe: kJ/h = kg/h · kJ/kg.' },

      { t: 2, name: 'Spezifische Enthalpie', f: 'h = cp · (T − T_ref)     mit Phasenwechsel:  h = cp · (T − T_ref) + Δh_U',
        n: 'T_ref ist frei wählbar, muss aber in der ganzen Rechnung dieselbe bleiben. Δh_U ist die Umwandlungsenthalpie, beim Wasser das Verdampfen.' },

      { t: 2, name: 'Energiebilanz', f: 'H_ein = H_aus + H_r + Q_ex + dQ/dt',
        n: 'Im stationären Betrieb ist dQ/dt = 0. H_r ist die Reaktionsenthalpie, Q_ex der Austausch mit der Umgebung.' },

      { t: 2, name: 'Fühlbare Wärme', f: 'Q = m · cp · ΔT',
        n: 'Erwärmen oder Kühlen ohne Phasenwechsel. Für kW durch 3.600 teilen, wenn m in kg/h steht.' },

      { t: 2, name: 'Wärmedurchgang', f: 'Q = U · A · ΔT',
        g: [['U', 'Wärmedurchgangskoeffizient', 'W/(m^2·K)'], ['A', 'Fläche', 'm^2'], ['ΔT', 'treibende Temperaturdifferenz', 'K']],
        n: 'Die Gleichung legt den Apparat aus: Q kommt aus der Energiebilanz, gesucht ist meist A.' },

      { t: 2, name: 'cp eines Gemisches', f: 'cp = x_a · cp_a + x_b · cp_b',
        n: 'Nach Massenanteilen gewichtet. Steht cp molar da, erst umrechnen: cp [kJ/(kg·K)] = cp [kJ/(kmol·K)] / M [kg/kmol].' },
    ] },

    { name: 'Medienversorgung', zeilen: [

      { t: 3, name: 'Dampfmenge', f: 'm_D = Q / Δh_v',
        g: [['Q', 'Wärmebedarf', 'kJ/h'], ['Δh_v', 'Verdampfungsenthalpie beim Dampfdruck', 'kJ/kg']],
        n: 'Dampf heizt mit dem Kondensieren, nicht mit dem Abkühlen — deshalb Δh_v und nicht cp · ΔT. Q in kW mal 3.600 ergibt kJ/h.' },

      { t: 8, name: 'Entspannungsdampf', f: 'x = (h\'_1 − h\'_2) / (h\'\'_2 − h\'_2),     m_E = x · m_D',
        g: [['h\'_1', 'Flüssigkeitsenthalpie vor dem Ableiter', 'kJ/kg'], ['h\'_2, h\'\'_2', 'Flüssigkeit und Dampf nach dem Ableiter', 'kJ/kg']],
        n: 'Das Kondensat bringt mehr Wärme mit, als es beim niedrigeren Druck halten kann. Der Überschuss verdampft — darum die Leitung größer wählen.' },

      { t: 7, name: 'Wärmedehnung', f: 'ΔL = L · β · ΔT',
        g: [['β', 'Edelstahl 17 · 10^−6, C-Stahl 12 · 10^−6', '1/K']],
        n: 'Ab etwa 70 °C prüfen. Aufnehmen mit L-, Z- oder U-Bögen oder Kompensatoren, dazu Fixpunkte und Gleitlager.' },
    ] },

    { name: 'Spezifikation', zeilen: [

      { t: 12, name: 'Rohrdurchmesser', f: 'd = √(4 · V / (π · w))',
        g: [['V', 'Volumenstrom', 'm^3/s'], ['w', 'Strömungsgeschwindigkeit', 'm/s']],
        n: 'V erst von m^3/h auf m^3/s bringen (durch 3.600). Danach auf die nächste Nennweite aufrunden und den Druckverlust prüfen.' },

      { t: 11, name: 'Förderhöhe', f: 'H = h_geo + Δp / (ρ · g)',
        g: [['h_geo', 'geodätische Höhe', 'm'], ['Δp', 'Druckverlust in Rohren und Apparaten', 'Pa'], ['g', '9,81', 'm/s^2']],
        n: 'bar mal 10^5 ergibt Pa. Die Menge kommt aus der Massenbilanz, die Höhe aus der Aufstellung.' },

      { t: 11, name: 'Drehzahl ändern', f: 'Q ~ n,     H ~ n^2,     P ~ n^3',
        n: 'Halbe Drehzahl heißt halbe Menge, ein Viertel Förderhöhe und ein Achtel Leistung. Deshalb spart Drehzahlregelung so viel Strom.' },

      { t: 11, name: 'NPSH', f: 'NPSH_A = h_geo − h_v + (p_amb − p_D) / (ρ · g)',
        g: [['h_v', 'Verlust in der Saugleitung', 'm'], ['p_D', 'Dampfdruck bei Fördertemperatur', 'Pa']],
        n: 'Bedingung: NPSH_A ≥ NPSH_P + 0,5 m. Reicht es nicht, den Behälter höher stellen oder eine andere Pumpe nehmen — sonst kavitiert sie.' },
    ] },

    { name: 'Umrechnen', zeilen: [

      { name: 'Leistung und Wärme', f: 'kW · 3.600 = kJ/h       kJ/h / 3.600 = kW' },
      { name: 'Druck', f: 'bar · 10^5 = Pa' },
      { name: 'Volumenstrom', f: 'm^3/h / 3.600 = m^3/s       V = m / ρ' },
      { name: 'Molar auf Masse', f: 'kJ/(kmol·K) / M [kg/kmol] = kJ/(kg·K)' },
    ] },
  ];
}

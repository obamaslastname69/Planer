"use strict";
/* ── Erscheinungsbild ──────────────────────────────────────
   "Bergkamm": oben der Himmel, darunter die Karte, und die Karte selbst
   wächst als Kamm in den Himmel hinein. Jeder Tag ist ein Berg, so hoch
   wie seine geplanten Stunden.

   Farben kommen aus gespeicherten Kategorien, aus Google und aus der
   Palette - auch in Tönen, die auf dem jeweiligen Grund niemand lesen
   kann. Deshalb wird keine davon roh gezeichnet: lift() macht sie als
   Schrift lesbar, satt() als Fläche unter weißer Schrift, blockTon()
   als Termin im Raster. */
let DARK = true;

/* Gerechnet wird in OKLCH: Nur dort heißt gleiche Helligkeit auch fürs
   Auge gleich hell. In RGB wäre ein Gelb mit denselben Zahlen viel
   heller als ein Blau, und jede Kategorie bräuchte ihren Sonderfall. */
const lichtAn = (v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
const lichtAus = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);
function hexLicht(hex) {
    const n = parseInt(hex.slice(1, 7), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => lichtAn(v / 255));
}
function leuchtdichte(hex) {
    const c = hexLicht(hex);
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function kontrast(a, b) {
    const x = leuchtdichte(a), y = leuchtdichte(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
function inOklch(hex) {
    const c = hexLicht(hex), r = c[0], g = c[1], b = c[2];
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
    const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
    return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(A, B), Math.atan2(B, A)];
}
/* Zurück nach Hex. Was der Bildschirm nicht zeigen kann, verliert so
   lange Sättigung, bis es geht - Farbton und Helligkeit bleiben. */
function ausOklch(L, C, h) {
    for (let c = Math.max(0, C); ; c = Math.max(0, c - 0.004)) {
        const A = c * Math.cos(h), B = c * Math.sin(h);
        const l = Math.pow(L + 0.3963377774 * A + 0.2158037573 * B, 3);
        const m = Math.pow(L - 0.1055613458 * A - 0.0638541728 * B, 3);
        const s = Math.pow(L - 0.0894841775 * A - 1.291485548 * B, 3);
        const rgb = [
            4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
            -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
            -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
        ];
        if (c === 0 || rgb.every((v) => v > -0.0005 && v < 1.0005))
            return "#" + rgb.map((v) => ("0" + Math.round(lichtAus(Math.max(0, Math.min(1, v))) * 255).toString(16)).slice(-2)).join("");
    }
}
const istHex = (hex) => typeof hex === "string" && /^#[0-9a-f]{6}/i.test(hex);
/* So wenig wie möglich verschieben, bis der Kontrast reicht */
function lesbarAuf(hex, grund, ziel) {
    if (kontrast(hex, grund) >= ziel)
        return hex;
    const f = inOklch(hex), abdunkeln = leuchtdichte(grund) > 0.18;
    let gut = abdunkeln ? 0 : 1, schlecht = f[0];
    for (let i = 0; i < 12; i++) {
        const mitte = (gut + schlecht) / 2;
        if (kontrast(ausOklch(mitte, f[1], f[2]), grund) >= ziel)
            gut = mitte;
        else
            schlecht = mitte;
    }
    return ausOklch(gut, f[1], f[2]);
}
function mischen(a, b, anteil) {
    const x = parseInt(a.slice(1, 7), 16), y = parseInt(b.slice(1, 7), 16);
    return "#" + [16, 8, 0].map((v) => {
        const p = (x >> v) & 255, q = (y >> v) & 255;
        return ("0" + Math.round(p + (q - p) * anteil).toString(16)).slice(-2);
    }).join("");
}
/* Dieselben paar Farben werden bei jedem Zeichnen hundertfach gebraucht */
const farbSpeicher = {};
function einmal(art, hex, rechnen) {
    const k = art + (DARK ? "d" : "h") + hex.toLowerCase();
    return farbSpeicher[k] || (farbSpeicher[k] = rechnen());
}
const kartenTon = () => (DARK ? "#1A2B3E" : "#FFFFFF");
/* Die Grundfarben von früher, so wie sie in gespeicherten Kategorien
   stehen: einmal wie gedacht und einmal in der aufgehellten Fassung, die
   beim ersten Ändern einer Kategorie mitgesichert wurde. Umgerechnet
   wird nur beim Zeichnen - was gespeichert ist, bleibt, wie es ist. */
const FRUEHER = {
    "#2b4b8f": "#2B6296", "#8497be": "#2B6296",
    "#5b3fa0": "#5F4F9C", "#a090c8": "#5F4F9C",
    "#8a4e1c": "#80541F", "#bb987b": "#80541F",
    "#1e6e5a": "#2B6C44", "#7dab9f": "#2B6C44",
    "#a03a5e": "#8D3B48", "#c88da2": "#8D3B48",
    "#12657f": "#246A70", "#76a6b5": "#246A70",
    "#6f7a72": "#5F7388",
};
const grundton = (hex) => FRUEHER[hex.toLowerCase()] || hex;
/* Nachts liegen Fenster eine Stufe heller als die Karte dahinter -
   farbige Schrift muss auf beiden zu lesen sein */
const schriftGrund = () => (DARK ? "#23384F" : "#FFFFFF");

/* Als Schrift oder dünne Linie auf der Karte. Nachts wird aufgehellt,
   tags abgedunkelt - vorher nur das Erste, und eine einmal aufgehellte
   Farbe stand am Tag als blasser Titel auf Weiß. */
function lift(hex) {
    return istHex(hex) ? einmal("schrift", hex, () => lesbarAuf(grundton(hex), schriftGrund(), 5.4)) : hex;
}
/* Als Fläche, auf der weiße Schrift steht. Nachts so hell, wie die
   weiße Schrift es erlaubt, sonst versänke der Knopf in der Karte. */
function satt(hex) {
    if (!istHex(hex))
        return hex;
    return einmal("satt", hex, () => {
        const f = inOklch(grundton(hex));
        return lesbarAuf(DARK ? ausOklch(0.62, f[1], f[2]) : grundton(hex), "#FFFFFF", 4.7);
    });
}
/* Farbige Schrift auf ihrer eigenen Tönung, etwa „gewonnen" auf blassem
   Grün. Die Tönung nimmt der Schrift Kontrast weg - hier bekommt sie
   ihn zurück, gerechnet auf dem ungünstigsten Grund. */
const deckung = (a) => (DARK ? Math.min(0.55, a * 1.7) : a);
function getoent(hex, a) {
    const ton = lift(hex);
    if (!istHex(ton))
        return { background: "transparent", color: ton };
    return einmal("toenung" + a, hex, () => ({
        background: hexA(ton, a),
        color: lesbarAuf(ton, mischen(DARK ? schriftGrund() : "#E8F0F8", ton, deckung(a)), 4.6),
    }));
}
/* Ein Termin im Raster. Tags helle Fläche mit dunkler Schrift, nachts
   umgekehrt - und zwar aus jeder Farbe, die daherkommt: Übernommen wird
   der Farbton, die Helligkeit gehört dem Raster. So passen Kategorien,
   eigene Farben und die aus Google von selbst zusammen. */
function blockTon(hex) {
    const roh = istHex(hex) ? hex : "#5F7388";
    return einmal("block", roh, () => {
        const f = inOklch(grundton(roh));
        const grad = ((f[2] * 180) / Math.PI + 360) % 360;
        /* Ein Grau bleibt grau, statt einen Farbstich zu bekommen */
        const bunt = Math.min(1, f[1] / 0.05);
        /* Gelb und Orange wirken bei gleicher Sättigung matter */
        const warm = grad > 45 && grad < 115 ? 1.25 : 1;
        /* Ein Rest der eigenen Helligkeit bleibt, damit zwei Töne
           derselben Farbe auseinanderzuhalten sind */
        const eigen = Math.max(-0.035, Math.min(0.04, (f[0] - 0.475) * 0.32));
        const flaeche = DARK
            ? ausOklch(0.48 + eigen, (0.035 + 0.62 * Math.min(f[1], 0.16)) * bunt, f[2])
            : ausOklch(0.84 + eigen, (0.043 + 0.24 * Math.min(f[1], 0.17)) * bunt * warm, f[2]);
        return {
            flaeche: flaeche,
            schrift: DARK ? "#FFFFFF" : "#132A42",
            /* Erledigt tritt zurück, bleibt aber in seiner Farbe. Der
               feine Rand hält ihn auch auf der getönten Spalte von heute
               als Kästchen zusammen. */
            fertig: mischen(flaeche, kartenTon(), DARK ? 0.74 : 0.72),
            fertigRand: mischen(flaeche, kartenTon(), DARK ? 0.48 : 0.42),
            fertigSchrift: DARK ? "#B3C5D7" : "#4B6076",
        };
    });
}

/* Flächen: heller Grund braucht andere Grautöne als dunkler */
function surf(hell, dunkel) { return DARK ? dunkel : hell; }

/* Die Hausfarbe der App: das Rot der Wegmarken. Sie heißt immer "hier
   bist du" - der Punkt am Berg, die Jetzt-Linie, der heutige Tag - und
   steht deshalb sonst nirgends.
   Eine Funktion, keine Konstante: DARK wechselt zur Laufzeit, eine
   einmal berechnete Konstante bliebe auf dem Startwert stehen. */
function akzent() { return DARK ? "#F0525A" : "#D6242C"; }


/* ── Icons: lucide-Pfade, lokal eingebettet ── */
const ICONS = { "ChevronLeft": "<path d=\"m15 18-6-6 6-6\"/>", "ChevronRight": "<path d=\"m9 18 6-6-6-6\"/>", "Plus": "<path d=\"M5 12h14\"/><path d=\"M12 5v14\"/>", "Check": "<path d=\"M20 6 9 17l-5-5\"/>", "X": "<path d=\"M18 6 6 18\"/><path d=\"m6 6 12 12\"/>", "ArrowRight": "<path d=\"M5 12h14\"/><path d=\"m12 5 7 7-7 7\"/>", "Trash2": "<path d=\"M3 6h18\"/><path d=\"M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6\"/><path d=\"M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2\"/><path d=\"M10 11v6\"/><path d=\"M14 11v6\"/>", "RefreshCw": "<path d=\"M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8\"/><path d=\"M21 3v5h-5\"/><path d=\"M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16\"/><path d=\"M8 16H3v5\"/>", "Calendar": "<rect width=\"18\" height=\"18\" x=\"3\" y=\"4\" rx=\"2\"/><path d=\"M16 2v4\"/><path d=\"M8 2v4\"/><path d=\"M3 10h18\"/>", "List": "<path d=\"M8 6h13\"/><path d=\"M8 12h13\"/><path d=\"M8 18h13\"/><path d=\"M3 6h.01\"/><path d=\"M3 12h.01\"/><path d=\"M3 18h.01\"/>", "Repeat": "<path d=\"m17 2 4 4-4 4\"/><path d=\"M3 11v-1a4 4 0 0 1 4-4h14\"/><path d=\"m7 22-4-4 4-4\"/><path d=\"M21 13v1a4 4 0 0 1-4 4H3\"/>", "UploadCloud": "<path d=\"M12 13v8\"/><path d=\"M4 14.9A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.24\"/><path d=\"m8 17 4-4 4 4\"/>", "AlertCircle": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M12 8v4\"/><path d=\"M12 16h.01\"/>", "LayoutGrid": "<rect width=\"7\" height=\"7\" x=\"3\" y=\"3\" rx=\"1\"/><rect width=\"7\" height=\"7\" x=\"14\" y=\"3\" rx=\"1\"/><rect width=\"7\" height=\"7\" x=\"14\" y=\"14\" rx=\"1\"/><rect width=\"7\" height=\"7\" x=\"3\" y=\"14\" rx=\"1\"/>", "Target": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><circle cx=\"12\" cy=\"12\" r=\"6\"/><circle cx=\"12\" cy=\"12\" r=\"2\"/>", "Undo2": "<path d=\"M9 14 4 9l5-5\"/><path d=\"M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11\"/>", "Moon": "<path d=\"M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z\"/>", "Sun": "<circle cx=\"12\" cy=\"12\" r=\"4\"/><path d=\"M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4\"/>", "Hoehe": "<path d=\"m7 15 5 5 5-5\"/><path d=\"m7 9 5-5 5 5\"/>", "Timer": "<circle cx=\"12\" cy=\"13\" r=\"8\"/><path d=\"M12 9v4l2 2\"/><path d=\"M9 2h6\"/>", "Flame": "<path d=\"M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z\"/>" };
function mkIcon(name) {
    return function Icon(props) {
        const p = props || {};
        return React.createElement("svg", {
            width: p.size || 16, height: p.size || 16, viewBox: "0 0 24 24", fill: "none",
            stroke: p.color || "currentColor", strokeWidth: 2,
            strokeLinecap: "round", strokeLinejoin: "round",
            className: p.className || "", style: p.style || {},
            dangerouslySetInnerHTML: { __html: ICONS[name] },
        });
    };
}
const ChevronLeft = mkIcon("ChevronLeft");
const ChevronRight = mkIcon("ChevronRight");
const Plus = mkIcon("Plus");
const Check = mkIcon("Check");
const X = mkIcon("X");
const ArrowRight = mkIcon("ArrowRight");
const Trash2 = mkIcon("Trash2");
const RefreshCw = mkIcon("RefreshCw");
const Calendar = mkIcon("Calendar");
const List = mkIcon("List");
const Repeat = mkIcon("Repeat");
const UploadCloud = mkIcon("UploadCloud");
const AlertCircle = mkIcon("AlertCircle");
const LayoutGrid = mkIcon("LayoutGrid");
const Target = mkIcon("Target");
const Flame = mkIcon("Flame");
const Hoehe = mkIcon("Hoehe");
/* Lupe für die Suche - nachgetragen, damit die lange Icon-Zeile oben
   nicht angefasst werden muss */
ICONS.Search = "<circle cx=\"11\" cy=\"11\" r=\"8\"/><path d=\"m21 21-4.3-4.3\"/>";
const Lupe = mkIcon("Search");
ICONS.Ort = "<path d=\"M20 10c0 5-5.5 10.2-7.4 11.8a1 1 0 0 1-1.2 0C9.5 20.2 4 15 4 10a8 8 0 0 1 16 0\"/><circle cx=\"12\" cy=\"10\" r=\"3\"/>";
const OrtIcon = mkIcon("Ort");
ICONS.TonAn = "<path d=\"M11 5 6 9H2v6h4l5 4z\"/><path d=\"M15.5 8.5a5 5 0 0 1 0 7\"/><path d=\"M18.5 5.5a9 9 0 0 1 0 13\"/>";
ICONS.TonAus = "<path d=\"M11 5 6 9H2v6h4l5 4z\"/><path d=\"m22 9-6 6\"/><path d=\"m16 9 6 6\"/>";
const TonAn = mkIcon("TonAn");
const TonAus = mkIcon("TonAus");
/* Symbole für die untere Leiste und „Mehr". Jedes hat einen Umriss und ein
   ausgefülltes Stück (Klasse p) - dieselbe Sprache wie im Lernbereich.
   Nachgetragen, damit die lange Icon-Zeile oben nicht angefasst werden muss. */
ICONS.Woche7 = "<rect x=\"3\" y=\"4.4\" width=\"18\" height=\"16.2\" rx=\"2.4\"/><path d=\"M3 9.6h18M8 2.6v3.4M16 2.6v3.4\"/><rect class=\"p\" x=\"10.4\" y=\"12.6\" width=\"3.2\" height=\"3.2\" rx=\".9\"/>";
/* Training hat eine Hantel statt der Flamme: Flammen heißen in fast jeder App
   „Serie", nicht „trainieren". Die Flamme bleibt, sie trägt noch die Serien. */
ICONS.Hantel = "<path d=\"M3.2 9.8v4.4M6.4 7.4v9.2M17.6 7.4v9.2M20.8 9.8v4.4\"/><path class=\"p\" d=\"M6.4 10.9h11.2v2.2H6.4Z\"/>";
ICONS.Bauer = "<circle class=\"p\" cx=\"12\" cy=\"6\" r=\"2.8\"/><path d=\"M9.6 9.2c-1 .8-1.6 1.8-1.6 3s.6 2.2 1.5 2.9L8.8 18h6.4l-.7-2.9c.9-.7 1.5-1.7 1.5-2.9s-.6-2.2-1.6-3\"/><path d=\"M6.6 21h10.8l-.8-3H7.4Z\"/>";
/* Lernen ist ein Gipfel mit Fahne, kein Doktorhut: Dahinter liegt der
   Bergkamm, und ein Buch hätte sich mit der Bibel daneben verwechselt. */
ICONS.Gipfel = "<path d=\"M1.8 19.6L8.4 8.2L12 14.2L14 11.4L22.2 19.6Z\"/><path d=\"M8.4 8.2V2.8\"/><path class=\"p\" d=\"M8.4 2.2L15 4.9L8.4 7.6Z\"/>";
ICONS.Saeulen = "<path d=\"M3 20.6h18\"/><path d=\"M6.8 20.6V13.2M17.2 20.6V10.2\"/><path class=\"p\" d=\"M10.6 6.8h2.8v13.8h-2.8Z\"/>";
ICONS.Topf = "<path d=\"M3.8 11.8h16.4v3.8a4.4 4.4 0 0 1-4.4 4.4H8.2a4.4 4.4 0 0 1-4.4-4.4Z\"/><path d=\"M3.8 13.6H2.2M20.2 13.6h1.6M12 9.4V7.2\"/><path class=\"p\" d=\"M3.2 9.4h17.6v2.2H3.2Z\"/>";
ICONS.Buch = "<path d=\"M5.4 3.4h13.2v17.2H5.4Z\"/><path d=\"M5.4 17.4h13.2\"/><path class=\"p\" d=\"M14.2 3.4h3.8v7.2l-1.9-1.7-1.9 1.7Z\"/>";
/* Lernen: die drei Seiten vom Prüfungstrainer (dieselben Zeichnungen wie
   in pruefungstrainer/symbole.js) und der Wegweiser für den Lernplan.
   Klasse p ist die gefüllte Stelle, sie wird rot, wo man gerade ist. */
ICONS.LernHeute = "<path d=\"M4.4 15.5L2 19.6H22L16.6 9L14.4 11.6L11 5L8.6 8.8\"/><circle class=\"p\" cx=\"6.5\" cy=\"12.1\" r=\"2.5\"/>";
ICONS.LernThemen = "<path d=\"M3 6.4L9 3.8L15 6.4L21 3.8V17.6L15 20.2L9 17.6L3 20.2ZM9 3.8V17.6M15 11V20.2\"/><circle class=\"p\" cx=\"15\" cy=\"11.4\" r=\"2.5\"/>";
ICONS.LernUeben = "<path d=\"M6 3.5H12.4V8.6L18.6 11.7A3.6 3.6 0 0 1 20.6 15V16.6H4.2V13.4C5.6 11 6 8 6 3.5Z\"/><path d=\"M4.2 16.6V20H8.6L9.8 18.6H12.2L13.4 20H20.6V16.6M14.7 9.8L13.4 12.2\"/><circle class=\"p\" cx=\"9.2\" cy=\"11.6\" r=\"1.8\"/>";
ICONS.Wegweiser = "<path d=\"M12 3.4V5M12 10.4V12.6M12 18V21M8.4 21H15.6M4.4 5H15.8L19.4 7.7L15.8 10.4H4.4ZM19.6 12.6H8.2L4.6 15.3L8.2 18H19.6Z\"/><circle class=\"p\" cx=\"12\" cy=\"2.6\" r=\"1.7\"/>";
const LernHeute = mkIcon("LernHeute");
const LernThemen = mkIcon("LernThemen");
const LernUeben = mkIcon("LernUeben");
const Wegweiser = mkIcon("Wegweiser");
const Woche7 = mkIcon("Woche7");
const Bauer = mkIcon("Bauer");
const Gipfel = mkIcon("Gipfel");
const Hantel = mkIcon("Hantel");
const Saeulen = mkIcon("Saeulen");
const Topf = mkIcon("Topf");
const Buch = mkIcon("Buch");
const Undo2 = mkIcon("Undo2");
const Timer = mkIcon("Timer");
const Moon = mkIcon("Moon");
const Sun = mkIcon("Sun");
const { useState, useEffect, useLayoutEffect, useRef, useMemo, useCallback } = React;
/* ────────────────────────────────────────────────────────────
   Design-Tokens
   Die Kategoriefarben tragen die Information. Hier stehen die reinen
   Grundtöne; wie sie im Raster, als Schrift oder als Knopf aussehen,
   rechnen blockTon(), lift() und satt() je nach Erscheinungsbild aus.
──────────────────────────────────────────────────────────── */
const DEFAULT_CATS = {
    uni: { label: "Uni", color: "#2B6296" },
    fokus: { label: "Lernen", color: "#5F4F9C" },
    arbeit: { label: "Arbeit", color: "#80541F" },
    training: { label: "Training", color: "#2B6C44" },
    privat: { label: "Privat", color: "#8D3B48" },
    glaube: { label: "Glauben", color: "#246A70" },
};
/* Farbe einer Kategorie, auch wenn es sie nicht mehr gibt */
const katFarbe = (k) => (CATS[k] && CATS[k].color) || "#6F7A72";
/* Wird beim Laden aus den gespeicherten Daten befüllt */
let CATS = { ...DEFAULT_CATS };
let CAT_KEYS = Object.keys(CATS);
function applyCats(custom) {
    CATS = custom && Object.keys(custom).length ? { ...custom } : { ...DEFAULT_CATS };
    CAT_KEYS = Object.keys(CATS);
}
/* Farbpalette zur Auswahl */
const PALETTE = [
    "#2B6296", "#3F51B5", "#5F4F9C", "#7A3F9E", "#8D3B48", "#C2185B",
    "#B3261E", "#D14343", "#C2410C", "#80541F", "#A8761A", "#8C7211",
    "#5E7A1E", "#3F8A1E", "#2B6C44", "#0F7A6C", "#246A70", "#0B6E8F",
    "#546E7A", "#5D4037", "#6D4C6E", "#37474F", "#7A5C3E", "#4A5D23",
];
const DAY_START = 6; // 06:00
const DAY_END = 23; // 23:00
const SLOT = 15; // Minuten-Raster
/* ── Rezepte ────────────────────────────────────────────────
   Zutaten liegen zerlegt vor (Menge / Einheit / Name), damit sich die
   Mengen auf eine andere Portionszahl umrechnen lassen. */
const RECIPE_CATS = {
    fruehstueck: { label: "Frühstück", color: "#A8761A" },
    hauptgericht: { label: "Hauptgericht", color: "#1E6E5A" },
    beilage: { label: "Beilage", color: "#5E7A1E" },
    snack: { label: "Snack", color: "#C2410C" },
    backen: { label: "Backen", color: "#8A4E1C" },
    mealprep: { label: "Meal Prep", color: "#12657F" },
    getraenk: { label: "Getränk", color: "#0B6E8F" },
};
const RECIPE_CAT_KEYS = Object.keys(RECIPE_CATS);
const UNITS = ["g", "kg", "ml", "l", "Stk", "Scheibe", "EL", "TL", "Prise", "Spritzer", "Bund", "Dose"];
/* Haushaltsmaße in Gramm. Das sind Näherungen — ein Esslöffel Mehl und
   einer Honig wiegen nicht gleich. Für Stück und Scheibe steht das Gewicht
   an der Zutat selbst, weil ein Ei und ein Apfel nichts gemeinsam haben. */
const EINHEIT_GRAMM = {
    g: 1, ml: 1, kg: 1000, l: 1000,
    EL: 12, TL: 4, Prise: 0.5, Spritzer: 2, Bund: 25, Dose: 400,
};
/* Nährwerte je 100 g: kcal, Kohlenhydrate, Eiweiß, Fett.
   "stk" und "scheibe" geben das Gewicht eines Stücks bzw. einer Scheibe. */
const NAEHRWERTE = {
    /* Getreide, Beilagen */
    "haferflocken": { kcal: 372, kh: 59, protein: 13, fett: 7 },
    "reis": { kcal: 349, kh: 78, protein: 7, fett: 1 },
    "nudeln": { kcal: 358, kh: 71, protein: 12, fett: 2 },
    "vollkornnudeln": { kcal: 340, kh: 64, protein: 14, fett: 3 },
    "mehl": { kcal: 348, kh: 72, protein: 10, fett: 1 },
    "vollkornmehl": { kcal: 324, kh: 60, protein: 12, fett: 2 },
    "brot": { kcal: 250, kh: 45, protein: 8, fett: 3, scheibe: 40 },
    "vollkornbrot": { kcal: 218, kh: 37, protein: 9, fett: 3, scheibe: 45 },
    "toast": { kcal: 275, kh: 50, protein: 9, fett: 4, scheibe: 25 },
    "semmel": { kcal: 275, kh: 55, protein: 9, fett: 1, stk: 50 },
    "kartoffel": { kcal: 77, kh: 17, protein: 2, fett: 0, stk: 120 },
    "süßkartoffel": { kcal: 86, kh: 20, protein: 2, fett: 0, stk: 200 },
    "couscous": { kcal: 376, kh: 72, protein: 13, fett: 2 },
    "bulgur": { kcal: 342, kh: 76, protein: 12, fett: 1 },
    "quinoa": { kcal: 368, kh: 64, protein: 14, fett: 6 },
    "polenta": { kcal: 358, kh: 79, protein: 8, fett: 1 },
    "semmelbrösel": { kcal: 350, kh: 72, protein: 11, fett: 3 },
    /* Hülsenfrüchte */
    "rote linsen": { kcal: 347, kh: 52, protein: 24, fett: 1 },
    "linsen": { kcal: 336, kh: 49, protein: 24, fett: 2 },
    "kichererbsen": { kcal: 364, kh: 44, protein: 19, fett: 6 },
    "bohnen": { kcal: 333, kh: 50, protein: 21, fett: 1 },
    "kidneybohnen": { kcal: 127, kh: 20, protein: 9, fett: 1 },
    "erbsen": { kcal: 81, kh: 14, protein: 5, fett: 0 },
    "sojaschnetzel": { kcal: 340, kh: 22, protein: 50, fett: 4 },
    "tofu": { kcal: 144, kh: 3, protein: 16, fett: 8 },
    /* Milch und Eier */
    "milch": { kcal: 64, kh: 5, protein: 3, fett: 4 },
    "magermilch": { kcal: 35, kh: 5, protein: 3, fett: 0 },
    "joghurt": { kcal: 61, kh: 5, protein: 4, fett: 3 },
    "naturjoghurt": { kcal: 61, kh: 5, protein: 4, fett: 3 },
    "griechischer joghurt": { kcal: 133, kh: 4, protein: 6, fett: 10 },
    "skyr": { kcal: 63, kh: 4, protein: 11, fett: 0 },
    "topfen": { kcal: 103, kh: 3, protein: 13, fett: 5 },
    "quark": { kcal: 103, kh: 3, protein: 13, fett: 5 },
    "magertopfen": { kcal: 67, kh: 4, protein: 13, fett: 0 },
    "sahne": { kcal: 292, kh: 3, protein: 2, fett: 30 },
    "schlagobers": { kcal: 292, kh: 3, protein: 2, fett: 30 },
    "sauerrahm": { kcal: 162, kh: 3, protein: 3, fett: 15 },
    "frischkäse": { kcal: 253, kh: 3, protein: 8, fett: 23 },
    "käse": { kcal: 356, kh: 0, protein: 25, fett: 28, scheibe: 30 },
    "gouda": { kcal: 356, kh: 0, protein: 25, fett: 28, scheibe: 30 },
    "mozzarella": { kcal: 254, kh: 1, protein: 18, fett: 20 },
    "parmesan": { kcal: 402, kh: 0, protein: 36, fett: 29 },
    "feta": { kcal: 264, kh: 4, protein: 14, fett: 21 },
    "butter": { kcal: 741, kh: 1, protein: 1, fett: 82 },
    "ei": { kcal: 137, kh: 1, protein: 12, fett: 10, stk: 58 },
    "eiweiß": { kcal: 52, kh: 1, protein: 11, fett: 0 },
    /* Fleisch und Fisch */
    "hühnerbrust": { kcal: 105, kh: 0, protein: 23, fett: 1 },
    "hühnerfleisch": { kcal: 144, kh: 0, protein: 20, fett: 7 },
    "putenbrust": { kcal: 105, kh: 0, protein: 24, fett: 1 },
    "faschiertes": { kcal: 216, kh: 0, protein: 19, fett: 15 },
    "rindfleisch": { kcal: 187, kh: 0, protein: 21, fett: 11 },
    "schweinefleisch": { kcal: 212, kh: 0, protein: 20, fett: 14 },
    "speck": { kcal: 393, kh: 0, protein: 17, fett: 36 },
    "schinken": { kcal: 110, kh: 1, protein: 20, fett: 3, scheibe: 25 },
    "thunfisch": { kcal: 116, kh: 0, protein: 26, fett: 1 },
    "lachs": { kcal: 202, kh: 0, protein: 20, fett: 13 },
    "garnelen": { kcal: 99, kh: 0, protein: 24, fett: 0 },
    /* Gemüse */
    "zwiebel": { kcal: 40, kh: 9, protein: 1, fett: 0, stk: 110 },
    "knoblauch": { kcal: 149, kh: 33, protein: 6, fett: 1, stk: 4 },
    "karotte": { kcal: 41, kh: 10, protein: 1, fett: 0, stk: 80 },
    "paprika": { kcal: 31, kh: 6, protein: 1, fett: 0, stk: 150 },
    "tomate": { kcal: 18, kh: 4, protein: 1, fett: 0, stk: 100 },
    "tomatenpassata": { kcal: 34, kh: 6, protein: 2, fett: 0 },
    "tomatenmark": { kcal: 82, kh: 15, protein: 4, fett: 1 },
    "zucchini": { kcal: 17, kh: 3, protein: 1, fett: 0, stk: 250 },
    "melanzani": { kcal: 25, kh: 6, protein: 1, fett: 0, stk: 300 },
    "brokkoli": { kcal: 34, kh: 7, protein: 3, fett: 0 },
    "karfiol": { kcal: 25, kh: 5, protein: 2, fett: 0 },
    "spinat": { kcal: 23, kh: 4, protein: 3, fett: 0 },
    "champignons": { kcal: 22, kh: 3, protein: 3, fett: 0 },
    "gurke": { kcal: 15, kh: 4, protein: 1, fett: 0, stk: 300 },
    "kraut": { kcal: 25, kh: 6, protein: 1, fett: 0 },
    "lauch": { kcal: 61, kh: 14, protein: 1, fett: 0, stk: 150 },
    "sellerie": { kcal: 16, kh: 3, protein: 1, fett: 0 },
    "mais": { kcal: 86, kh: 19, protein: 3, fett: 1 },
    "salat": { kcal: 15, kh: 3, protein: 1, fett: 0 },
    "ingwer": { kcal: 80, kh: 18, protein: 2, fett: 1 },
    /* Obst */
    "apfel": { kcal: 52, kh: 14, protein: 0, fett: 0, stk: 150 },
    "banane": { kcal: 89, kh: 23, protein: 1, fett: 0, stk: 120 },
    "orange": { kcal: 47, kh: 12, protein: 1, fett: 0, stk: 180 },
    "zitrone": { kcal: 29, kh: 9, protein: 1, fett: 0, stk: 100 },
    "beeren": { kcal: 45, kh: 10, protein: 1, fett: 0 },
    "heidelbeeren": { kcal: 57, kh: 14, protein: 1, fett: 0 },
    "himbeeren": { kcal: 52, kh: 12, protein: 1, fett: 1 },
    "erdbeeren": { kcal: 32, kh: 8, protein: 1, fett: 0 },
    "datteln": { kcal: 282, kh: 75, protein: 2, fett: 0, stk: 8 },
    "rosinen": { kcal: 299, kh: 79, protein: 3, fett: 0 },
    "avocado": { kcal: 160, kh: 9, protein: 2, fett: 15, stk: 200 },
    /* Nüsse, Saaten, Fette */
    "walnüsse": { kcal: 654, kh: 14, protein: 15, fett: 65 },
    "mandeln": { kcal: 579, kh: 22, protein: 21, fett: 50 },
    "haselnüsse": { kcal: 628, kh: 17, protein: 15, fett: 61 },
    "cashews": { kcal: 553, kh: 30, protein: 18, fett: 44 },
    "erdnussbutter": { kcal: 588, kh: 20, protein: 25, fett: 50 },
    "sonnenblumenkerne": { kcal: 584, kh: 20, protein: 21, fett: 51 },
    "kürbiskerne": { kcal: 559, kh: 11, protein: 30, fett: 49 },
    "chiasamen": { kcal: 486, kh: 42, protein: 17, fett: 31 },
    "leinsamen": { kcal: 534, kh: 29, protein: 18, fett: 42 },
    "olivenöl": { kcal: 884, kh: 0, protein: 0, fett: 100, EL: 10 },
    "rapsöl": { kcal: 884, kh: 0, protein: 0, fett: 100, EL: 10 },
    "sonnenblumenöl": { kcal: 884, kh: 0, protein: 0, fett: 100, EL: 10 },
    "kokosöl": { kcal: 862, kh: 0, protein: 0, fett: 100, EL: 10 },
    /* Sonstiges */
    "zucker": { kcal: 387, kh: 100, protein: 0, fett: 0, EL: 12 },
    "honig": { kcal: 304, kh: 82, protein: 0, fett: 0, EL: 20 },
    "ahornsirup": { kcal: 260, kh: 67, protein: 0, fett: 0, EL: 20 },
    "kokosmilch": { kcal: 197, kh: 3, protein: 2, fett: 20 },
    "sojasauce": { kcal: 53, kh: 5, protein: 8, fett: 0, EL: 15 },
    "senf": { kcal: 66, kh: 5, protein: 4, fett: 3 },
    "ketchup": { kcal: 101, kh: 24, protein: 1, fett: 0 },
    "essig": { kcal: 21, kh: 1, protein: 0, fett: 0 },
    "kakao": { kcal: 228, kh: 58, protein: 20, fett: 14 },
    "schokolade": { kcal: 546, kh: 61, protein: 5, fett: 31 },
    "proteinpulver": { kcal: 380, kh: 8, protein: 78, fett: 5 },
    "hefe": { kcal: 105, kh: 12, protein: 12, fett: 2 },
    "backpulver": { kcal: 97, kh: 24, protein: 0, fett: 0 },
    "salz": { kcal: 0, kh: 0, protein: 0, fett: 0 },
    "pfeffer": { kcal: 251, kh: 64, protein: 10, fett: 3 },
    /* Gewürze tragen kaum etwas bei, stehen aber in fast jedem Rezept —
       ohne sie meldet die Rechnung ständig "nicht erkannt" */
    "curry": { kcal: 325, kh: 56, protein: 14, fett: 14 },
    "paprikapulver": { kcal: 282, kh: 54, protein: 14, fett: 13 },
    "chili": { kcal: 282, kh: 50, protein: 12, fett: 14 },
    "kreuzkümmel": { kcal: 375, kh: 44, protein: 18, fett: 22 },
    "zimt": { kcal: 247, kh: 81, protein: 4, fett: 1 },
    "muskatnuss": { kcal: 525, kh: 49, protein: 6, fett: 36 },
    "oregano": { kcal: 265, kh: 69, protein: 9, fett: 4 },
    "basilikum": { kcal: 233, kh: 48, protein: 23, fett: 4 },
    "thymian": { kcal: 101, kh: 24, protein: 6, fett: 2 },
    "rosmarin": { kcal: 131, kh: 21, protein: 3, fett: 6 },
    "lorbeer": { kcal: 313, kh: 75, protein: 8, fett: 8 },
    "petersilie": { kcal: 36, kh: 6, protein: 3, fett: 1 },
    "schnittlauch": { kcal: 30, kh: 4, protein: 3, fett: 1 },
    "currypaste": { kcal: 100, kh: 12, protein: 2, fett: 5 },
    "vanillezucker": { kcal: 390, kh: 98, protein: 0, fett: 0 },
    "wasser": { kcal: 0, kh: 0, protein: 0, fett: 0 },
    "gemüsebrühe": { kcal: 4, kh: 1, protein: 0, fett: 0 },
};
/* Namen vergleichbar machen: Kleinschreibung, Umlaute und Füllwörter raus */
function normName(s) {
    return String(s || "").toLowerCase().trim()
        .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
        .replace(/[^a-z0-9 ]/g, " ")
        .replace(/\b(frisch|frische[rns]?|gehackt|gehackte[rns]?|gekocht|gekochte[rns]?|getrocknet|getrocknete[rns]?|fein|grob|klein|gross|geschnitten|gerieben|geriebene[rns]?|bio|nach belieben|etwas)\b/g, " ")
        .replace(/\s+/g, " ").trim();
}
/* Passenden Tabelleneintrag suchen. Erst genau, dann als Teilwort -
   "rote linsen" muss vor "linsen" gewinnen, deshalb längster Treffer. */
const NAEHR_KEYS = Object.keys(NAEHRWERTE).map((k) => ({ key: k, norm: normName(k) }));
function findeNaehrwerte(name) {
    const n = normName(name);
    if (!n)
        return null;
    let treffer = NAEHR_KEYS.find((e) => e.norm === n);
    if (!treffer) {
        const passend = NAEHR_KEYS.filter((e) => n.includes(e.norm) || e.norm.includes(n));
        passend.sort((a, b) => b.norm.length - a.norm.length);
        treffer = passend[0];
    }
    return treffer ? { key: treffer.key, werte: NAEHRWERTE[treffer.key] } : null;
}
/* Menge einer Zutat in Gramm. Gibt null zurück, wenn sich das nicht
   sinnvoll umrechnen lässt (etwa "1 Stk" bei unbekannter Zutat). */
function zutatGramm(zutat, werte) {
    const menge = Number(String(zutat.amount).replace(",", "."));
    if (!isFinite(menge) || menge <= 0)
        return null;
    const einheit = zutat.unit || "g";
    if (einheit === "Stk")
        return werte && werte.stk ? menge * werte.stk : null;
    if (einheit === "Scheibe")
        return werte && werte.scheibe ? menge * werte.scheibe : null;
    /* Manche Zutaten haben ein eigenes Löffelgewicht (Öl, Honig) */
    if (einheit === "EL" && werte && werte.EL)
        return menge * werte.EL;
    const faktor = EINHEIT_GRAMM[einheit];
    return faktor ? menge * faktor : null;
}
/* Makros eines Rezepts aus den Zutaten. Liefert die Summe je Portion und
   sagt offen, welche Zutaten nicht zugeordnet werden konnten - eine Summe,
   der stillschweigend die Hälfte fehlt, wäre schlimmer als keine. */
function rechneMakros(recipe) {
    const portionen = Math.max(1, Number(recipe.portions) || 1);
    const summe = { kcal: 0, kh: 0, protein: 0, fett: 0 };
    const offen = [];
    let erkannt = 0;
    for (const z of recipe.ingredients || []) {
        if (!z.name || !z.name.trim())
            continue;
        const fund = findeNaehrwerte(z.name);
        if (!fund) {
            offen.push(z.name.trim());
            continue;
        }
        const gramm = zutatGramm(z, fund.werte);
        if (gramm === null) {
            offen.push(z.name.trim());
            continue;
        }
        erkannt++;
        const f = gramm / 100;
        summe.kcal += (fund.werte.kcal || 0) * f;
        summe.kh += (fund.werte.kh || 0) * f;
        summe.protein += (fund.werte.protein || 0) * f;
        summe.fett += (fund.werte.fett || 0) * f;
    }
    return {
        erkannt: erkannt,
        offen: offen,
        jePortion: {
            kcal: Math.round(summe.kcal / portionen),
            kh: Math.round(summe.kh / portionen),
            protein: Math.round(summe.protein / portionen),
            fett: Math.round(summe.fett / portionen),
        },
    };
}
/* Menge lesbar machen: keine Nachkommastellen, wo keine nötig sind,
   und höchstens eine - "166.66667 g" hilft beim Kochen niemandem. */
function mengeLabel(n) {
    if (!isFinite(n) || n <= 0)
        return "";
    const gerundet = Math.round(n * 10) / 10;
    return String(Number.isInteger(gerundet) ? gerundet : gerundet.toFixed(1)).replace(".", ",");
}
/* ── Bibelverse ─────────────────────────────────────────────
   Das Buch der Sprueche liegt vollstaendig in verse.js (915 Verse,
   Schlachter 1951, gemeinfrei). Der Vers des Tages ergibt sich allein
   aus dem Datum - gleicher Tag, gleicher Vers, auf jedem Geraet und
   auch offline. Gespeichert werden muss dafuer nichts. */
const SPRUECHE = (typeof window !== "undefined" && window.PLANER_SPRUECHE) || [];
/* Feste Mischung der Reihenfolge. Ohne sie kaeme 33 Tage lang Kapitel 1,
   Vers fuer Vers - mit ihr springt es durch das ganze Buch und wiederholt
   sich trotzdem erst nach 915 Tagen.
   Park-Miller-Generator: derselbe Startwert liefert ueberall dieselbe
   Folge, unabhaengig vom Browser. Die Zahlen bleiben klein genug, dass
   JavaScript exakt rechnet. */
const SPRUECHE_FOLGE = (() => {
    const reihe = SPRUECHE.map((_, i) => i);
    let s = 20260830;
    const naechste = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = reihe.length - 1; i > 0; i--) {
        const j = Math.floor(naechste() * (i + 1));
        const merk = reihe[i];
        reihe[i] = reihe[j];
        reihe[j] = merk;
    }
    return reihe;
})();
/* Tagesnummer aus JJJJ-MM-TT. In UTC gerechnet, damit Zeitzone und
   Sommerzeit den Vers nicht um einen Tag verschieben. */
function tagesZahl(schluessel) {
    const teile = String(schluessel || "").split("-").map(Number);
    if (teile.length !== 3 || teile.some((n) => !isFinite(n)))
        return null;
    return Math.floor(Date.UTC(teile[0], teile[1] - 1, teile[2]) / 86400000);
}
/* Der Vers zu einem Datum. Gibt null, wenn verse.js fehlt. */
function versDesTages(schluessel) {
    if (!SPRUECHE_FOLGE.length)
        return null;
    const n = tagesZahl(schluessel);
    if (n === null)
        return null;
    const pos = ((n % SPRUECHE_FOLGE.length) + SPRUECHE_FOLGE.length) % SPRUECHE_FOLGE.length;
    const eintrag = SPRUECHE[SPRUECHE_FOLGE[pos]];
    if (!eintrag)
        return null;
    return {
        datum: schluessel,
        kap: eintrag[0],
        vers: eintrag[1],
        text: eintrag[2],
        stelle: `Sprüche ${eintrag[0]},${eintrag[1]}`,
    };
}
/* Datum fuer die Anzeige: "Sonntag, 30. August 2026" */
const WOCHENTAGE_LANG = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];
const MONATE_LANG = ["Jänner", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
function datumLang(schluessel) {
    const teile = String(schluessel || "").split("-").map(Number);
    if (teile.length !== 3 || teile.some((n) => !isFinite(n)))
        return schluessel || "";
    const d = new Date(teile[0], teile[1] - 1, teile[2]);
    return `${WOCHENTAGE_LANG[d.getDay()]}, ${teile[2]}. ${MONATE_LANG[teile[1] - 1]} ${teile[0]}`;
}
const APP_VERSION = "2026-12-28 · Erinnerungen";
const STORE_KEY = "planner:v1";
const TIMER_KEY = "planer:timer";
const FOCUS_MIN = 25;
const BREAK_MIN = 5;
/* ── Weckton ────────────────────────────────────────────────
   Im Browser erzeugt statt aus einer Datei: nichts nachzuladen, klingelt
   also auch offline. Browser lassen Ton erst nach einem Antippen zu -
   deshalb wird der Kanal beim Start des Timers geöffnet. */
let tonKanal = null;
function tonFreischalten() {
    try {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx)
            return;
        if (!tonKanal)
            tonKanal = new Ctx();
        if (tonKanal.state === "suspended")
            tonKanal.resume();
    }
    catch (e) { /* kein Ton möglich - dann bleibt es eben still */ }
}
/* ── Erinnerungen ───────────────────────────────────────────
   Drei Wege führen zum Klingeln, und welcher gilt, entscheidet das Gerät:

   1. In der eigenen Android-App stellt Android den Wecker (weckerNativ).
   2. Im Browser weckt ein eigener kleiner Dienst (push-worker/). Er
      bekommt nur Zeitpunkte, keine Titel — was ansteht, liegt im Gerät.
   3. Ist die App offen, klingelt sie selbst, auch ohne Dienst.

   Was alle gemeinsam haben, steht in hinweise.js: der Speicher, der Text
   auf dem Hinweis und die Regel, dass jeder genau einmal kommt. */
const PUSH_DIENST = (typeof window !== "undefined" && window.PLANER_PUSH_URL) || "";
const PUSH_KEY = (typeof window !== "undefined" && window.PLANER_PUSH_KEY) || "";
const pushMoeglich = () => !!(PUSH_DIENST && PUSH_KEY && "serviceWorker" in navigator && "PushManager" in window);
const dienstAngaben = () => ({ adresse: PUSH_DIENST, schluessel: PUSH_KEY });
/* ── Erinnerungen in der eigenen App ────────────────────────
   Eine WebView kennt weder Push noch die Notification-Schnittstelle des
   Browsers. Die App bringt deshalb einen eigenen Wecker mit und stellt
   ihn über Android. Vorteil nebenbei: Dabei verlässt überhaupt nichts
   das Gerät - nicht einmal die Uhrzeiten, die sonst zum Push-Dienst
   gehen. */
function weckerNativ() {
    try {
        const w = window.PlanerWecker;
        return w && typeof w.stellen === "function" ? w : null;
    }
    catch (e) {
        return null;
    }
}
const weckerErlaubt = () => {
    const w = weckerNativ();
    try {
        return !!(w && w.erlaubt());
    }
    catch (e) {
        return false;
    }
};
/* Führt aus der App hinaus in den Browser - nur der kann laden */
const APP_LADEN = "https://github.com/obamaslastname69/planer/raw/main/app.apk";
/* Ab Fassung 2 kann die App mehr: Knöpfe am Hinweis, eine echte Probe und
   Auskunft darüber, was sie bremst. Ältere bekommen dasselbe wie bisher. */
const weckerNeu = () => {
    const w = weckerNativ();
    return w && typeof w.zustand === "function" ? w : null;
};
function weckerZustand() {
    try {
        return JSON.parse(weckerNeu().zustand());
    }
    catch (e) {
        return null;
    }
}
/* An oder aus gilt für dieses Gerät. Früher stand es im abgeglichenen
   Stand: Wer am Tablet ausschaltete, hatte auch am Handy keine Erinnerung
   mehr. Ist hier noch nichts gewählt, zählt weiter der alte Wert. */
const ERINNERN_KEY = "planer:erinnern";
function erinnernGemerkt() {
    try {
        return localStorage.getItem(ERINNERN_KEY) || "";
    }
    catch (e) {
        return "";
    }
}
/* Der Hintergrunddienst der App. serviceWorker.ready löst nie auf, wenn er
   nicht startet — ohne Frist hinge alles Weitere dann ewig. */
function hintergrundDienst() {
    if (!("serviceWorker" in navigator))
        return Promise.resolve(null);
    return Promise.race([
        navigator.serviceWorker.ready,
        new Promise((fertig) => setTimeout(() => fertig(null), 8000)),
    ]).catch(() => null);
}
const dienstPfad = (pfad) => PUSH_DIENST.replace(/\/$/, "") + pfad;
/* Was der Dienst oder der Browser als Grund nennt, verständlich gesagt */
const DIENST_ALT = "Der Push-Dienst ist noch die alte Fassung und verstummt jeden Tag am späten Nachmittag. "
    + "Dagegen hilft nur, in Cloudflare einmal den neuen Code einzuspielen, siehe push-worker/ANLEITUNG.md.";
function dienstGrund(grund) {
    const g = String(grund || "");
    if (g === "speicher_voll" || g === "speicher_voll_alt") {
        /* Cloudflare zählt den Tag nach Weltzeit */
        const d = new Date();
        return "Der Push-Dienst hat sein Tageslimit verbraucht und macht erst um "
            + Hinweise.uhr(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1)) + " weiter."
            + (g === "speicher_voll" ? "" : " Das passiert jeden Tag, bis in Cloudflare der neue Code eingespielt ist, "
                + "siehe push-worker/ANLEITUNG.md.");
    }
    if (g === "nicht_bereit")
        return "Der Hintergrunddienst der App ist nicht bereit. Einmal ganz schließen und neu öffnen.";
    if (g === "abgelaufen")
        return "Die Anmeldung dieses Geräts war abgelaufen. Nochmal ausprobieren, dann ist sie frisch.";
    if (/nicht angemeldet/.test(g))
        return "Der Push-Dienst kennt dieses Gerät noch nicht. In einer Minute nochmal ausprobieren.";
    if (/permission|denied/i.test(g))
        return "Der Browser lässt die Anmeldung für Hinweise nicht zu.";
    if (/push service|registration failed/i.test(g))
        return "Der Browser erreicht den Push-Dienst seines Herstellers nicht.";
    if (!g || NETZ_WEG.test(g))
        return "Der Push-Dienst ist nicht erreichbar.";
    if (g === "fehler" || g.indexOf("http ") === 0)
        return "Der Push-Dienst hatte gerade einen Aussetzer" + (g === "fehler" ? "." : " (" + g.slice(5) + ").");
    return "Der Push-Dienst meldet: " + g + ".";
}
/* So sagen Chrome, Firefox und Safari, dass keine Antwort kam */
const NETZ_WEG = /failed to fetch|networkerror|load failed/i;
/* Keine Antwort kann zweierlei heißen: kein Netz — oder der Dienst ist da
   und darf für heute nichts mehr speichern. Die alte Fassung zeigt dann eine
   Fehlerseite, die der Browser nicht herausgibt. Ihre Startseite kommt ohne
   Speicher aus: Antwortet die, liegt es am Limit. */
async function dienstWarum(e) {
    const g = String((e && e.message) || "");
    if (NETZ_WEG.test(g))
        try {
            if ((await fetch(dienstPfad("/"))).ok)
                return dienstGrund("speicher_voll_alt");
        }
        catch (e) { }
    return dienstGrund(g);
}
/* Die Liste dorthin bringen, wo geklingelt wird. Zurück kommt, was
   gestellt ist und ob dabei etwas im Weg war. */
let weckerZuletzt = "";
async function hinweiseStellen(liste) {
    let jetzt = Date.now();
    const w = weckerNativ();
    if (w) {
        const neu = weckerNeu();
        let was = liste;
        if (!neu) {
            /* Eine ältere App klingelt zum Fokus-Ende auch dann, wenn sie
               offen ist — und das tut der Timer dort schon selbst. */
            const kommend = () => Hinweise.kommende(liste, jetzt).filter((e) => e.art !== "fokus");
            was = kommend();
            /* Neu stellen heißt für sie: erst alles absagen, dann nur
               annehmen, was noch mindestens fünf Sekunden hin ist. Steht
               gerade etwas unmittelbar bevor, erst das klingeln lassen. */
            if (was.length && was[0].weckzeit - jetzt < 8000) {
                await new Promise((weiter) => setTimeout(weiter, was[0].weckzeit - jetzt + 2000));
                jetzt = Date.now();
                was = kommend();
            }
            /* Den Text rechnet sie nicht selbst aus */
            was = was.map((e) => ({ ...e, text: Hinweise.text(e, e.weckzeit) }));
        }
        const json = JSON.stringify(was);
        if (json !== weckerZuletzt) {
            const gestellt = w.stellen(json);
            weckerZuletzt = json;
            protokoll("Wecker gestellt", { anzahl: gestellt });
        }
        /* Die neue App führt ihre Liste selbst weiter: Dort steht auch, was
           am Hinweis auf später verschoben wurde. */
        return { kommend: Hinweise.kommende(neu ? JSON.parse(neu.liste()) : was, jetzt), fehler: "" };
    }
    const stand = await Hinweise.ablegen(liste, jetzt);
    let fehler = "";
    if (pushMoeglich()) {
        try {
            const reg = await hintergrundDienst();
            if (!reg)
                throw new Error("nicht_bereit");
            const antwort = await Hinweise.dienstMelden(reg, dienstAngaben());
            if (!(antwort.fassung >= 2))
                fehler = DIENST_ALT;
        }
        catch (e) {
            fehler = await dienstWarum(e) + " Neue Termine werden nachgemeldet, sobald es wieder geht.";
        }
    }
    return { kommend: Hinweise.kommende(stand, jetzt), fehler: fehler, nochmal: !!fehler && fehler !== DIENST_ALT };
}
/* Ausschalten heißt aus: Was schon gestellt war, wird abgesagt, und der
   Dienst vergisst dieses Gerät. */
async function hinweiseAbstellen() {
    const w = weckerNativ();
    if (w) {
        weckerZuletzt = "";
        w.stellen("[]");
        return;
    }
    const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
    await Hinweise.abmelden(reg, dienstAngaben());
}
/* Auskunft des Dienstes holen */
async function pushDienstStatus() {
    try {
        const a = await fetch(dienstPfad("/status"));
        return await a.json();
    }
    catch (e) {
        return null;
    }
}
/* Die ganze Kette durchgehen und jeden Schritt melden: Anmeldung, Dienst,
   Zustellung. Am Ende steht, ob wirklich etwas angekommen ist — "müsste
   gehen" hilft niemandem, der auf seine Erinnerung wartet. */
async function dienstProbe(schritt) {
    const reg = await hintergrundDienst();
    if (!reg)
        return schritt(false, dienstGrund("nicht_bereit"));
    try {
        await Hinweise.dienstMelden(reg, dienstAngaben(), true);
    }
    catch (e) {
        return schritt(false, await dienstWarum(e));
    }
    schritt(true, "Dieses Gerät ist beim Push-Dienst angemeldet.");
    const s = await pushDienstStatus();
    if (!s || s.ok === false)
        return schritt(false, dienstGrund(s && s.grund));
    if (!s.schluesselHinterlegt)
        return schritt(false, "Beim Push-Dienst fehlt der private Schlüssel (VAPID_JWK).");
    /* Erst die Fassung, dann der Auslöser: Ist bei der alten das Tageslimit
       verbraucht, kommt auch kein Lebenszeichen mehr. */
    if (!(s.fassung >= 2))
        schritt(false, DIENST_ALT);
    else if (s.cronLaeuft)
        schritt(true, "Er sieht jede Minute nach, ob etwas ansteht.");
    else
        schritt(false, "Er sieht nicht nach, ob etwas ansteht. In Cloudflare braucht es unter Settings → Trigger Events "
            + "einen Cron Trigger mit „* * * * *“. Ist der gerade erst angelegt, dauert es ein paar Minuten.");
    const los = Date.now();
    await Hinweise.zettelSchreiben("_probe", { zeit: los });
    let antwort = null;
    try {
        const sub = await reg.pushManager.getSubscription();
        const a = await fetch(dienstPfad("/test"), {
            method: "POST", body: JSON.stringify({ endpoint: sub.endpoint }),
        });
        antwort = await a.json();
    }
    catch (e) { }
    if (!antwort || !antwort.ok)
        return schritt(false, antwort && antwort.status
            ? "Der Hersteller des Browsers lehnt die Nachricht ab (" + antwort.status + ")."
            : dienstGrund(antwort && antwort.grund));
    schritt(null, "Abgeschickt, jetzt muss es klingeln …");
    while (Date.now() - los < 25000) {
        await new Promise((weiter) => setTimeout(weiter, 400));
        const p = await Hinweise.zettel("_probe");
        if (p && p.angekommen)
            return schritt(true, "Angekommen, in " + Math.max(1, Math.ceil((p.angekommen - los) / 1000)) + " s.");
    }
    return schritt(false, "Abgeschickt, aber hier kommt nichts an. Meist bremst das Akku-Sparen den Browser: "
        + "In den Handy-Einstellungen beim Browser „Keine Beschränkung“ wählen.");
}
function klingel(mal) {
    try {
        tonFreischalten();
        if (!tonKanal || tonKanal.state !== "running")
            return;
        const start = tonKanal.currentTime + 0.02;
        for (let i = 0; i < (mal || 3); i++) {
            const t0 = start + i * 0.42;
            const ton = tonKanal.createOscillator();
            const huelle = tonKanal.createGain();
            ton.type = "sine";
            /* Zwei Töne hintereinander - klingt nach Wecker, nicht nach Piepsen */
            ton.frequency.setValueAtTime(880, t0);
            ton.frequency.setValueAtTime(1175, t0 + 0.15);
            huelle.gain.setValueAtTime(0.0001, t0);
            huelle.gain.exponentialRampToValueAtTime(0.3, t0 + 0.02);
            huelle.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.34);
            ton.connect(huelle);
            huelle.connect(tonKanal.destination);
            ton.start(t0);
            ton.stop(t0 + 0.36);
        }
    }
    catch (e) { }
}
/* ── Klänge fürs Schach ─────────────────────────────────────
   Nachgebaut, nicht übernommen: Die Klangdateien von chess.com gehören
   chess.com. Der Charakter ist derselbe - kurze, hölzerne Klicks statt
   Töne. Ein Holzklick ist ein sehr kurzer Rauschstoß durch einen engen
   Filter, dazu ein tiefer Anschlag; das ergibt "tock" statt "piep".

   Alles wird im Augenblick erzeugt, es wird also nichts geladen - der
   Schach-Teil bleibt offline vollständig. */
let rauschPuffer = null;
function rauschen() {
    if (rauschPuffer || !tonKanal)
        return rauschPuffer;
    const n = Math.floor(tonKanal.sampleRate * 0.2);
    rauschPuffer = tonKanal.createBuffer(1, n, tonKanal.sampleRate);
    const d = rauschPuffer.getChannelData(0);
    for (let i = 0; i < n; i++)
        d[i] = Math.random() * 2 - 1;
    return rauschPuffer;
}

/* Ein Holzklick: Rauschstoß durch ein Bandfilter, schnell abfallend. */
function klick(t0, mitte, dauer, laut) {
    const q = tonKanal.createBufferSource();
    q.buffer = rauschen();
    const f = tonKanal.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = mitte;
    f.Q.value = 1.4;
    const g = tonKanal.createGain();
    g.gain.setValueAtTime(laut, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dauer);
    q.connect(f); f.connect(g); g.connect(tonKanal.destination);
    q.start(t0); q.stop(t0 + dauer + 0.02);
}

/* Der tiefe Anschlag darunter - gibt dem Klick Körper. */
function anschlag(t0, hz, dauer, laut, art) {
    const o = tonKanal.createOscillator();
    const g = tonKanal.createGain();
    o.type = art || "sine";
    o.frequency.setValueAtTime(hz, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(laut, t0 + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dauer);
    o.connect(g); g.connect(tonKanal.destination);
    o.start(t0); o.stop(t0 + dauer + 0.02);
}

/* Eine kurze Tonfolge, für Schach, Umwandlung und Partieende. */
function folge(t0, hertze, schritt, dauer, laut) {
    hertze.forEach((hz, i) => anschlag(t0 + i * schritt, hz, dauer, laut, "triangle"));
}

function schachKlang(art) {
    try {
        tonFreischalten();
        if (!tonKanal || tonKanal.state !== "running")
            return;
        const t = tonKanal.currentTime + 0.004;
        switch (art) {
            case "zug":
                klick(t, 1250, 0.045, 0.22); anschlag(t, 190, 0.05, 0.10); break;
            case "schlag":
                /* Tiefer und voller als ein normaler Zug - man soll hören,
                   dass etwas vom Brett geht. */
                klick(t, 820, 0.075, 0.34); anschlag(t, 120, 0.085, 0.18); break;
            case "rochade":
                klick(t, 1250, 0.045, 0.20); anschlag(t, 190, 0.05, 0.09);
                klick(t + 0.085, 1100, 0.05, 0.20); anschlag(t + 0.085, 165, 0.055, 0.09); break;
            case "schach":
                klick(t, 1400, 0.04, 0.16); folge(t, [990, 1480], 0.075, 0.1, 0.13); break;
            case "umwandlung":
                folge(t, [660, 880, 1320], 0.07, 0.13, 0.13); break;
            case "falsch":
                /* Dumpf und tief - klingt nach "geht nicht", nicht nach Fehler */
                anschlag(t, 150, 0.12, 0.16, "sawtooth");
                anschlag(t + 0.01, 98, 0.14, 0.12); break;
            case "geloest":
                folge(t, [660, 990, 1320], 0.075, 0.16, 0.12); break;
            case "gewonnen":
                folge(t, [523, 659, 784, 1047], 0.09, 0.2, 0.13); break;
            case "verloren":
                folge(t, [440, 349, 262], 0.11, 0.24, 0.12); break;
            case "remis":
                folge(t, [523, 440], 0.12, 0.22, 0.11); break;
            default: break;
        }
    }
    catch (e) { }
}

/* localStorage hinter derselben Schnittstelle wie im Artifact */
window.storage = {
    async get(key) {
        const v = localStorage.getItem(key);
        if (v === null)
            throw new Error("not found");
        return { key: key, value: v };
    },
    async set(key, value) { localStorage.setItem(key, value); return { key: key, value: value }; },
    async delete(key) { localStorage.removeItem(key); return { key: key, deleted: true }; },
    async list(prefix) {
        const p = prefix || "";
        return { keys: Object.keys(localStorage).filter((k) => k.indexOf(p) === 0), prefix: p };
    },
};
const MCP_CALENDAR = "https://calendarmcp.googleapis.com/mcp/v1";
const DAY_NAMES = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
/* ── Zeit-Helfer ───────────────────────────────────────────── */
const pad = (n) => String(n).padStart(2, "0");
const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const minsToLabel = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
const durLabel = (m) => (m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? pad(m % 60) : ""}` : `${m} min`);
function mondayOf(date) {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    const shift = (d.getDay() + 6) % 7;
    d.setDate(d.getDate() - shift);
    return d;
}
function addDays(date, n) {
    const d = new Date(date);
    d.setDate(d.getDate() + n);
    return d;
}
/* ── Mehrtägige Einträge (Urlaub, Praktikum, Kur) ───────────
   Gespeichert wird nur der erste Tag plus die Anzahl der Tage. Beim
   Anzeigen erscheint der Eintrag an jedem Tag, den er berührt. */
const MAX_SPAN = 90;
const spanTage = (b) => (b && b.allDay ? Math.max(1, Math.min(MAX_SPAN, b.days || 1)) : 1);
/* Erster Tag als Date-Objekt */
const spanStart = (b) => new Date(b.day + "T00:00:00");
/* Letzter Tag, den der Eintrag belegt (einschließlich) */
const spanEnde = (b) => dayKey(addDays(spanStart(b), spanTage(b) - 1));
/* Aus einem Enddatum die Anzahl Tage machen, beide Enden eingeschlossen.
   Über UTC gerechnet, damit die Zeitumstellung nichts verschiebt. */
function tageBis(vonKey, bisKey) {
    if (!vonKey || !bisKey)
        return 1;
    const [jv, mv, tv] = vonKey.split("-").map(Number);
    const [jb, mb, tb] = bisKey.split("-").map(Number);
    if (!jv || !jb)
        return 1;
    const spanne = Date.UTC(jb, mb - 1, tb) - Date.UTC(jv, mv - 1, tv);
    return Math.max(1, Math.min(MAX_SPAN, Math.round(spanne / 86400000) + 1));
}
/* Spätestes erlaubtes Enddatum - Grenze für die Datumsauswahl */
const spanMaxEnde = (b) => dayKey(addDays(spanStart(b), MAX_SPAN - 1));
/* Berührt der Eintrag diesen Tag? */
function spanntUeber(b, key) {
    if (b.day === key)
        return true;
    const tage = spanTage(b);
    if (tage < 2)
        return false;
    /* Vergleich über die Kennung, damit Sommerzeit nichts verschiebt */
    const start = spanStart(b);
    for (let i = 1; i < tage; i++)
        if (dayKey(addDays(start, i)) === key)
            return true;
    return false;
}
function isoWeek(date) {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
    const yStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil(((d - yStart) / 86400000 + 1) / 7);
}
function localISO(dateObj, minutes) {
    const d = new Date(dateObj);
    d.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:00`;
}
const uid = () => Math.random().toString(36).slice(2, 10);
/* Die Beschreibung aus dem Google-Kalender ist oft HTML - Zeilenumbrüche
   als <br>, manchmal Links. Daraus wird hier reiner Text.

   Bewusst ohne DOM: Fremden HTML-Text in ein Element zu schreiben, nur
   um ihn wieder herauszulesen, ist der klassische Weg, sich Schadcode
   einzufangen. Entitäten werden von Hand aufgelöst, und zwar nur die
   paar, die wirklich vorkommen. */
const ENTITAETEN = {
    amp: "&", lt: "<", gt: ">", quot: "\"", apos: "'", nbsp: " ", "#39": "'",
    /* Deutsche Umlaute kommen in einem deutschen Kalender ständig vor */
    auml: "ä", ouml: "ö", uuml: "ü", Auml: "Ä", Ouml: "Ö", Uuml: "Ü",
    szlig: "ß", euro: "€", hellip: "…", ndash: "–", mdash: "—",
};
function textAusHtml(roh) {
    let s = String(roh || "");
    if (!s)
        return "";
    /* Skript- und Stilblöcke samt Inhalt weg. Gefährlich ist der Text
       nicht - er wird nie als HTML eingesetzt, sondern als Text
       angezeigt -, aber "alert(1)" mitten in der Beschreibung zu lesen
       wäre unsinnig. */
    s = s.replace(/<\s*(script|style)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, "");
    s = s.replace(/<\s*br\s*\/?\s*>/gi, "\n")
        .replace(/<\s*\/\s*(p|div|li|tr|h[1-6])\s*>/gi, "\n")
        .replace(/<[^>]*>/g, "")
        .replace(/&(#\d{1,6}|[a-zA-Z]{2,8});/g, (ganz, name) => {
            if (ENTITAETEN[name] !== undefined)
                return ENTITAETEN[name];
            if (name[0] === "#") {
                const n = Number(name.slice(1));
                return n > 0 && n < 1114112 ? String.fromCodePoint(n) : ganz;
            }
            return ganz;
        })
        .replace(/[ \t]+/g, " ")
        .replace(/\n{3,}/g, "\n\n")
        .split("\n").map((z) => z.trim()).join("\n")
        .trim();
    /* Deckel, damit eine ausufernde Beschreibung den Stand nicht aufbläht */
    return s.length > 1500 ? s.slice(0, 1500).trimEnd() + " …" : s;
}

/* Was an einem Kalendertermin geändert wird, kann nicht am Termin selbst
   hängen: Der wird bei jedem Abgleich neu geholt und wäre wieder weg.
   Es hängt am NAMEN der Lehrveranstaltung und wird beim Anzeigen
   darübergelegt.

   Das ist nicht nur ein Umweg, sondern auch das richtige Verhalten:
   "Thermodynamik ist orange" soll für alle Thermodynamik-Termine des
   Semesters gelten, nicht nur für den von nächstem Dienstag. */
const kursSchluessel = (titel) => String(titel || "").trim().toLowerCase().replace(/\s+/g, " ");

/* Die Angaben zur Lehrveranstaltung über einen Kalendertermin legen */
function mitKurs(b, kurse) {
    if (!b || !b.external)
        return b;
    const k = (kurse || {})[kursSchluessel(b.title)];
    if (!k)
        return b;
    return { ...b,
        /* Die gewählte Farbe schlägt die aus Google - sie wurde ja
           bewusst gesetzt. Der Raum aus Google bleibt dagegen stehen;
           eigener Text füllt nur eine Lücke. */
        color: k.color || b.color,
        ort: b.ort || k.ort || "",
        /* Merken, ob der Raum selbst getippt wurde: einen aus Google
           darf man nicht überschreiben, der käme beim nächsten Abgleich
           zurück und es sähe aus wie ein Fehler. */
        ortEigen: !b.ort && !!k.ort,
        notiz: k.notiz || "",
    };
}

/* Farbe eines Blocks. Reihenfolge: eigene Farbe des Eintrags, sonst die
   der Kategorie, bei Google-Terminen die von dort.

   Die eigene Farbe gibt es, weil sonst alle Uni-Termine gleich aussahen -
   im Wochenraster hält man Thermodynamik und Mikrobiologie aber gern
   auseinander. */
function blockColor(b) {
    if (b.external)
        return b.color || "#6F7A72";
    return b.color || (CATS[b.cat] && CATS[b.cat].color) || "#6F7A72";
}
/* ── Haptik & Serien ───────────────────────────────────────── */
const buzz = (ms = 12) => {
    var _a;
    try {
        (_a = navigator.vibrate) === null || _a === void 0 ? void 0 : _a.call(navigator, ms);
    }
    catch { /* nicht überall verfügbar */ }
};
const MILESTONES = [10, 25, 50, 100, 200];
/* Tage am Stück, rückwärts ab heute. Ein noch offener heutiger Tag bricht nichts. */
function dayStreak(routineId, checks, today) {
    let d = new Date(today);
    if (!(checks[dayKey(d)] || []).includes(routineId))
        d = addDays(d, -1);
    let n = 0;
    for (let i = 0; i < 400; i++) {
        if (!(checks[dayKey(d)] || []).includes(routineId))
            break;
        n++;
        d = addDays(d, -1);
    }
    return n;
}
/* Wochen am Stück mit erreichtem Soll. Ein Joker pro Serie.

   Die laufende Woche bricht nie - sie ist noch nicht vorbei, und ein
   Montagmorgen soll die Serie der letzten Monate nicht auf null
   stellen. Entscheidend ist "laufend", nicht "die zuerst geprüfte":
   Vorher bekam jede Woche diesen Freifahrtschein, auch eine längst
   vergangene. Blätterte man in eine Woche zurück, in der nichts lief,
   stand dort trotzdem eine Serie. */
function weekStreak(routine, checks, refWeekStart, today) {
    var _a;
    const target = (_a = routine.weekTarget) !== null && _a !== void 0 ? _a : 2;
    const laufende = dayKey(mondayOf(today || new Date()));
    let n = 0, joker = 1, jokerUsed = false;
    for (let i = 0; i < 104; i++) {
        const ws = addDays(refWeekStart, -7 * i);
        const hits = Array.from({ length: 7 }, (_, d) => dayKey(addDays(ws, d)))
            .filter((k) => (checks[k] || []).includes(routine.id)).length;
        if (hits >= target) {
            n++;
            continue;
        }
        if (dayKey(ws) === laufende)
            continue;
        if (joker > 0) {
            joker--;
            jokerUsed = true;
            continue;
        }
        break;
    }
    return { weeks: n, jokerUsed };
}
function weekHits(routine, checks, weekStartDate) {
    return Array.from({ length: 7 }, (_, d) => dayKey(addDays(weekStartDate, d)))
        .filter((k) => (checks[k] || []).includes(routine.id)).length;
}
/* ── Routinen im Wochentab ──────────────────────────────────
   Die Routinen standen nur im Heute-Tab und im Auswerten-Tab. Wer die
   Woche plant, sah sie also gar nicht - und was man nicht sieht, hakt
   man auch nicht ab.

   Welcher Tag wird abgehakt, wenn man im Wochentab auf eine Routine
   tippt? Der ausgewählte - aber nur, wenn er in der gezeigten Woche
   liegt. Blättert man eine Woche zurück, bleibt die Auswahl auf heute
   stehen; dann würde ein Tippen einen Tag abhaken, der gar nicht auf
   dem Schirm steht. Deshalb diese Reihenfolge, und deshalb nennt das
   Band den Tag, sobald es nicht der heutige ist. */
function abhakTag(selectedDay, weekStartDate, todayKey) {
    const tage = Array.from({ length: 7 }, (_, d) => dayKey(addDays(weekStartDate, d)));
    if (tage.indexOf(selectedDay) > -1)
        return selectedDay;
    if (tage.indexOf(todayKey) > -1)
        return todayKey;
    return tage[0];
}
/* Bis wann eine Tagesserie zählt: zum Ende der gezeigten Woche, aber
   nie in die Zukunft. In der laufenden Woche ist das heute. */
function serienAnker(weekStartDate, today) {
    const ende = addDays(weekStartDate, 6);
    return ende > today ? today : ende;
}
/* Alles, was eine Routine im Band zeigt - als Rechnung, damit sich die
   Zustände prüfen lassen, ohne etwas zu zeichnen. */
function routineStand(r, checks, weekStartDate, today) {
    var _a;
    const taeglich = istGewohnheit(r);
    /* Eine Gewohnheit hat kein Wochensoll: sie ist jeden Tag dran. */
    const soll = taeglich ? 7 : ((_a = r.weekTarget) !== null && _a !== void 0 ? _a : 2);
    const hits = weekHits(r, checks, weekStartDate);
    /* Gewohnheiten zählen Tage am Stück, Wochenroutinen Wochen am Stück.
       Die Einheit steht am Band mit dabei - ohne sie wäre eine 6 beim
       Dehnen etwas ganz anderes als eine 6 beim Bouldern.

       Beides endet mit der Woche, die man ansieht. Vorher zählte die
       Tagesserie bis heute, die Trefferzahl aber die gezeigte Woche -
       beim Blättern stand dann "0/7" neben "3 Tage am Stück". */
    const serie = taeglich
        ? dayStreak(r.id, checks, serienAnker(weekStartDate, today))
        : weekStreak(r, checks, weekStartDate, today).weeks;
    return {
        soll: soll,
        hits: hits,
        erreicht: hits >= soll,
        angefangen: hits > 0,
        serie: serie,
        einheit: taeglich ? "T" : "W",
        serieWort: taeglich
            ? serie + (serie === 1 ? " Tag am Stück" : " Tage am Stück")
            : serie + (serie === 1 ? " Woche am Stück" : " Wochen am Stück"),
        taeglich: taeglich,
    };
}
/* Ein Häkchen an- oder abschalten. Bekommt den Stand übergeben, statt
   ihn sich zu holen - nur so lässt sich das aus dem Updater heraus
   aufrufen, und nur dort ist es gegen zwei schnelle Tipps sicher. */
function checksUmschalten(checks, routineId, key) {
    const cur = (checks || {})[key] || [];
    return cur.indexOf(routineId) > -1
        ? cur.filter((x) => x !== routineId)
        : [...cur, routineId];
}
/* Wie stark ein Routinenknopf eingefärbt ist. Eigene Regel, weil die
   wichtigste Rückmeldung daran hängt: Abgehakt wird sofort farbig, und
   zwar ganz - vorher sah man nach dem Tippen nur eine dünne Linie und
   musste die Zahl lesen, um zu wissen, ob es angekommen ist.

   voll  = am gezeigten Tag abgehakt   (satte Farbe, Haken)
   satt  = Wochensoll steht            (getönt, Haken)
   linie = diese Woche schon gelaufen  (schlichte Kante)
   offen = diese Woche noch gar nicht  (gestrichelte Kante) */
function routinenFarbstufe(amZiel, erreicht, angefangen) {
    if (amZiel)
        return "voll";
    if (erreicht)
        return "satt";
    return angefangen ? "linie" : "offen";
}
/* Wie viele Routinen diese Woche ihr Soll haben - die eine Zahl, die das
   Band in einem Blick beantwortet. */
function routinenAufSoll(routines, checks, weekStartDate, today) {
    const alle = routines || [];
    return {
        auf: alle.filter((r) => routineStand(r, checks, weekStartDate, today).erreicht).length,
        alle: alle.length,
    };
}
/* ── Gewohnheiten und Abendplanung ──────────────────────────
   Eine Routine mit taeglich:true ist eine Gewohnheit: jeden Tag dran,
   nicht x-mal die Woche. Steht zusätzlich eine zeit darin, erinnert sie
   von selbst - das ist der Unterschied zwischen "ich sollte mal" und
   "es meldet sich".

   Abgehakt wird weiterhin über checks[Tag] = [RoutineId]. Damit zählen
   die vorhandenen Serien- und Wochenrechnungen unverändert weiter. */
const istGewohnheit = (r) => !!(r && r.taeglich);
/* Minuten seit Mitternacht aus "07:00". null, wenn nichts Brauchbares. */
function zeitInMinuten(s) {
    const m = /^(\d{1,2}):(\d{2})$/.exec(String(s || "").trim());
    if (!m)
        return null;
    const h = Number(m[1]);
    const min = Number(m[2]);
    if (h > 23 || min > 59)
        return null;
    return h * 60 + min;
}
/* Erinnerungen für Gewohnheiten der nächsten Tage. Ein bereits abgehakter
   Tag erzeugt keine - sonst mahnt die App etwas an, das längst steht. */
function gewohnheitWeckzeiten(routines, checks, tage, jetzt) {
    const raus = [];
    for (const r of (routines || []).filter(istGewohnheit)) {
        const min = zeitInMinuten(r.zeit);
        if (min === null)
            continue;
        for (let i = 0; i < tage; i++) {
            const k = dayKey(addDays(new Date(jetzt || Date.now()), i));
            if (((checks || {})[k] || []).includes(r.id))
                continue;
            const weckzeit = Hinweise.zeitpunkt(k, min);
            raus.push({
                id: "gewohnheit-" + r.id + "-" + k,
                art: "gewohnheit",
                weckzeit: weckzeit, beginn: weckzeit,
                /* Nachholen lässt sie sich, bis der Tag vorbei ist */
                ende: Hinweise.zeitpunkt(k, 1440),
                titel: r.title,
                routine: r.id, tag: k,
            });
        }
    }
    return raus;
}
/* ── Woran erinnert wird ────────────────────────────────────
   Aus allem, was der Planer weiß, die nächsten vierzehn Tage. Bewusst
   unabhängig davon, welche Woche gerade auf dem Bildschirm steht: Früher
   zählte nur, was geladen war. Wer in die nächste Woche blätterte oder
   ohne gültige Google-Anmeldung startete, verlor die Erinnerungen an alle
   Vorlesungen. */
const HINWEIS_TAGE = 14;
function hinweisListe(stand, jetzt) {
    const { blocks, template, materialized, routines, checks, kurse, vorrat, fokus } = stand;
    const notify = stand.notify || {};
    const vorlauf = (Number(notify.vorlauf) || 0) * 60000;
    const tage = Array.from({ length: HINWEIS_TAGE }, (_, i) => dayKey(addDays(new Date(jetzt), i)));
    const raus = new Map();
    const dazu = (e) => {
        if (!raus.has(e.id) && Hinweise.brauchbar(e, jetzt))
            raus.set(e.id, e);
    };
    const eigener = (id, tag, b) => {
        const beginn = Hinweise.zeitpunkt(tag, b.start);
        dazu({
            id: id, art: "termin", weckzeit: beginn - vorlauf,
            beginn: beginn, ende: beginn + (Number(b.dur) || 0) * 60000,
            titel: b.title, ort: b.ort || "",
        });
    };
    for (const b of blocks || [])
        if (b.title && !b.allDay && !b.status && tage.includes(b.day))
            eigener(String(b.id), b.day, b);
    /* Wöchentliche Blöcke stehen erst im Plan, wenn man die Woche zum
       ersten Mal aufschlägt. Erinnern sollen sie auch dann, wenn am Montag
       noch niemand hineingeschaut hat. */
    for (const t of (template || []).filter((t) => t.auto && t.title))
        for (const tag of tage) {
            const d = new Date(tag + "T00:00:00");
            if ((d.getDay() + 6) % 7 !== t.weekday || (materialized || {})[dayKey(mondayOf(d))])
                continue;
            if (!(blocks || []).some((b) => b.day === tag && b.tplId === t.id))
                eigener("vorlage-" + t.id + "-" + tag, tag, t);
        }
    if (notify.kalender !== false) {
        /* Selbst eingetragenes, das im Kalender gesichert ist, steht dort
           ein zweites Mal */
        const doppelt = new Set((blocks || []).map((b) => b.gcalId).filter(Boolean));
        for (const tag of tage)
            for (const t of ((vorrat || {}).tage || {})[tag] || []) {
                if (doppelt.has(t.gcalRawId))
                    continue;
                dazu({
                    id: t.id, art: "kalender", weckzeit: t.von - vorlauf,
                    beginn: t.von, ende: t.bis, titel: t.title,
                    ort: mitKurs({ ...t, external: true }, kurse).ort || "",
                });
            }
    }
    for (const g of gewohnheitWeckzeiten(routines, checks, HINWEIS_TAGE, jetzt))
        dazu(g);
    /* Der Fokus-Timer klingelt nur in der offenen App. Ist das Handy
       gesperrt, übernimmt das hier - außer der Weckton ist abgeschaltet. */
    if (fokus && !fokus.paused && fokus.phase !== "done" && fokus.endsAt && notify.ton !== false) {
        const pause = fokus.phase === "focus" && fokus.round < fokus.rounds;
        dazu({
            id: "fokus-" + fokus.endsAt, art: "fokus", weckzeit: fokus.endsAt,
            beginn: fokus.endsAt, ende: fokus.endsAt + 10 * 60000,
            titel: pause ? "Zeit für eine Pause" : fokus.phase === "focus" ? "Fokus geschafft" : "Weiter geht's",
            text: pause ? BREAK_MIN + " Minuten durchatmen"
                : fokus.phase === "focus" ? fokus.title + " · alle Runden durch"
                    : fokus.title + " · Runde " + (fokus.round + 1) + " von " + fokus.rounds,
        });
    }
    return Array.from(raus.values()).sort((a, b) => a.weckzeit - b.weckzeit);
}
/* ── Kalendervorrat ─────────────────────────────────────────
   Die Anmeldung bei Google gilt eine Stunde, erinnert werden soll aber
   rund um die Uhr. Deshalb merkt sich das Gerät die Termine der nächsten
   Tage, und zwar jeden Tag für sich: Frisch Gelesenes ersetzt genau die
   gelesenen Tage, alles andere bleibt stehen. Liegt nur auf diesem Gerät
   und wird nicht abgeglichen. */
const VORRAT_KEY = "planer:kalendervorrat";
function vorratLesen() {
    try {
        const v = JSON.parse(localStorage.getItem(VORRAT_KEY));
        if (v && v.tage)
            return v;
    }
    catch (e) { }
    return { stand: 0, tage: {} };
}
function vorratSchreiben(v) {
    try {
        if (v)
            localStorage.setItem(VORRAT_KEY, JSON.stringify(v));
        else
            localStorage.removeItem(VORRAT_KEY);
    }
    catch (e) { /* Speicher voll: dann gilt es eben bis zum Schließen */ }
}
function vorratDazu(vorrat, von, anzahl, gelesen, jetzt) {
    const heute = dayKey(new Date(jetzt));
    const tage = {};
    for (const tag of Object.keys(vorrat.tage))
        if (tag >= heute)
            tage[tag] = vorrat.tage[tag];
    let stand = vorrat.stand;
    for (let i = 0; i < anzahl; i++) {
        const tag = dayKey(addDays(von, i));
        if (tag < heute)
            continue;
        if (tag === heute)
            stand = jetzt;
        /* Ein Kalender, der gerade klemmt, verliert dadurch nichts */
        const bleibt = (tage[tag] || []).filter((t) => gelesen.fehlend
            .some((f) => t.id.indexOf("gc-" + f.praefix + "-") === 0));
        tage[tag] = bleibt.concat(gelesen.wecken.filter((t) => t.tag === tag));
    }
    return { stand: stand, tage: tage };
}
/* ── Google Calendar über OAuth ────────────────────────────
   Client-ID unten eintragen — Anleitung in SETUP.md.
   Ohne ID läuft alles außer der Kalenderanbindung.
──────────────────────────────────────────────────────────── */
/* Wird aus config.js gelesen, damit Updates sie nicht überschreiben */
const GOOGLE_CLIENT_ID = (typeof window !== "undefined" && window.PLANER_CLIENT_ID) || "";
const GC_SCOPE = "https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/drive.appdata";
const GC_API = "https://www.googleapis.com/calendar/v3/calendars/primary/events";
/* Termin-Adresse eines beliebigen Kalenders — die ID enthält ein @ und muss kodiert werden */
const gcEventsUrl = (calendarId) => "https://www.googleapis.com/calendar/v3/calendars/"
    + encodeURIComponent(calendarId || "primary") + "/events";
/* Gelesen wird der eigene Kalender plus alles, was in config.js steht */
function gcReadCalendars() {
    const list = [{ id: "primary", label: "", color: null }];
    const extra = (typeof window !== "undefined" && window.PLANER_EXTRA_CALENDARS) || [];
    for (const eintrag of extra) {
        if (!eintrag)
            continue;
        const cal = typeof eintrag === "string" ? { id: eintrag } : eintrag;
        if (!cal.id || cal.id === "primary")
            continue;
        list.push({ id: cal.id, label: cal.label || "", color: cal.color || null });
    }
    return list;
}
/* Zusatzkalender, die beim letzten Laden nicht erreichbar waren */
let gcUebersprungen = [];
const GC_TOKEN_KEY = "planer:gctoken";
/* Welches Google-Konto zuletzt verwendet wurde. Damit überspringt Google
   die Kontoauswahl — sonst muss man sie bei jeder Anmeldung erneut
   durchklicken, obwohl es immer dasselbe Konto ist. */
const GC_KONTO_KEY = "planer:gckonto";
function gcKonto() {
    try {
        return localStorage.getItem(GC_KONTO_KEY) || "";
    }
    catch (e) {
        return "";
    }
}
function gcKontoMerken(mail) {
    if (!mail || String(mail).indexOf("@") === -1)
        return;
    try {
        localStorage.setItem(GC_KONTO_KEY, String(mail));
    }
    catch (e) { }
}
function gcKontoVergessen() {
    try {
        localStorage.removeItem(GC_KONTO_KEY);
    }
    catch (e) { }
}
let gcToken = null, gcExpiry = 0;
const gcConfigured = () => GOOGLE_CLIENT_ID.length > 0;
/* Anmeldung überdauert das Neuladen: Token bis zum Ablauf merken */
(function restoreToken() {
    try {
        const raw = localStorage.getItem(GC_TOKEN_KEY);
        if (!raw)
            return;
        const t = JSON.parse(raw);
        if (t && t.token && t.expiry > Date.now() + 120000) {
            gcToken = t.token;
            gcExpiry = t.expiry;
        }
    }
    catch (e) { /* kaputter Eintrag wird einfach ignoriert */ }
})();
/* ── Anmeldung über Weiterleitung ───────────────────────────
   Als installierte App (Android, standalone) meldet Google das Ergebnis
   des Anmeldefensters nicht zurück — der Abgleich blieb deshalb hängen.
   Dort gehen wir stattdessen über eine Weiterleitung: dieselbe Seite
   verlässt kurz den Planer und kommt mit dem Token im Adresszusatz
   zurück. Dafür muss die Adresse in der Google Cloud Console unter
   "Autorisierte Weiterleitungs-URIs" stehen. */
const GC_REDIRECT_KEY = "planer:gcweiter";
/* ── Anmelde-Protokoll ──────────────────────────────────────
   Die Anmeldung läuft über drei Programme hinweg: App, Browser, Google.
   Geht dabei etwas verloren, sieht man von außen nur "es passiert
   nichts". Deshalb schreibt jeder Schritt hier mit - im dauerhaften
   Speicher, damit das Protokoll App-Neustarts übersteht.
   Das Token selbst wird NIE mitgeschrieben, nur ob eines da war. */
const PROTO_KEY = "planer:anmeldeprotokoll";
function protokoll(was, zusatz) {
    try {
        const alt = JSON.parse(localStorage.getItem(PROTO_KEY) || "[]");
        const z = new Date();
        alt.push(Object.assign({
            zeit: pad(z.getHours()) + ":" + pad(z.getMinutes()) + ":" + pad(z.getSeconds()),
            was: was,
        }, zusatz || {}));
        localStorage.setItem(PROTO_KEY, JSON.stringify(alt.slice(-40)));
    }
    catch (e) { }
}
function protokollLesen() {
    try {
        return JSON.parse(localStorage.getItem(PROTO_KEY) || "[]");
    }
    catch (e) {
        return [];
    }
}
function protokollLeeren() {
    try {
        localStorage.removeItem(PROTO_KEY);
    }
    catch (e) { }
}
/* Ging bei der Rückkehr von Google etwas schief, steht es hier und wird
   beim Start angezeigt, statt kommentarlos zu verpuffen. */
let gcRueckkehrHinweis = "";
const gcRedirectUri = () => location.origin + location.pathname.replace(/index\.html$/, "");
/* Laufen wir in der eigenen Android-App? Die setzt dieses Kennzeichen in
   ihre Browserkennung. Eine WebView meldet sich NICHT als "standalone" -
   ohne diese Abfrage hielte der Planer sich dort für eine Webseite und
   versuchte die Anmeldung über ein Popup-Fenster. Popups gibt es in einer
   WebView nicht, und das Ergebnis war eine weiße Seite. */
const inPlanerApp = () => {
    try {
        return / PlanerApp\//.test(navigator.userAgent || "");
    }
    catch (e) {
        return false;
    }
};
const istAndroid = () => {
    try {
        return /Android/i.test(navigator.userAgent || "");
    }
    catch (e) {
        return false;
    }
};
/* Auf dem Handy immer über die Weiterleitung anmelden, nie über ein
   Popup-Fenster. Das Popup ist nur am Rechner angenehm: In der eigenen
   App gibt es gar keines, und selbst im mobilen Browser ist es
   unzuverlässig. Sich dafür allein auf das App-Kennzeichen zu verlassen
   war zu knapp - wer eine ältere Fassung der App installiert hat, landete
   sonst wieder im Popup und damit auf einer weißen Seite. */
function gcBrauchtWeiterleitung() {
    try {
        return inPlanerApp() || istAndroid()
            || window.matchMedia("(display-mode: standalone)").matches
            || window.navigator.standalone === true;
    }
    catch (e) {
        return false;
    }
}
/* ── Stille Verlängerung ────────────────────────────────────
   Googles Zugang gilt genau eine Stunde. Wer die App am nächsten Tag
   aufmachte, stand deshalb jedes Mal vor "Abgleich schläft —
   antippen". Dabei würde Google den Zugang ohne jede
   Rückfrage erneuern: Die Erlaubnis liegt vor, das Konto ist bekannt,
   die Google-Sitzung im Gerät besteht weiter. Genau dafür gibt es
   prompt=none — die Seite geht zu Google und ist mit einem frischen
   Zugang zurück, ohne dass jemand etwas antippt.

   Geht es NICHT still (Google-Sitzung abgelaufen, Erlaubnis
   zurückgezogen), antwortet Google mit einem Fehler statt mit einer
   Anmeldemaske. Das wird vermerkt und eine Weile nicht wieder
   versucht: Sonst flöge die App bei jedem Öffnen zu Google und
   zurück, ohne dass es je gelänge. */
const GC_STILL_KEY = "planer:gcstillfehler";
const GC_STILL_PAUSE = 6 * 3600 * 1000;
function gcStillFehler() {
    try {
        return Number(localStorage.getItem(GC_STILL_KEY)) || 0;
    }
    catch (e) {
        return 0;
    }
}
function gcStillFehlerMerken() {
    try {
        localStorage.setItem(GC_STILL_KEY, String(Date.now()));
    }
    catch (e) { }
}
function gcStillFehlerLoeschen() {
    try {
        localStorage.removeItem(GC_STILL_KEY);
    }
    catch (e) { }
}
/* Darf jetzt still verlängert werden? Bewusst ohne Zugriff auf
   Browser-Zustand, damit sich die Regel prüfen lässt. */
function gcDarfStill(lage) {
    const l = lage || {};
    /* Wer noch nie angemeldet war, wird nicht ungefragt zu Google
       geschickt - da gäbe es nichts stillschweigend zu erneuern. */
    if (!l.konto)
        return false;
    if (l.tokenDa)
        return false;
    /* Nicht aus dem Hintergrund heraus wegspringen */
    if (!l.sichtbar)
        return false;
    /* Die Verlängerung lädt die Seite neu: ein offenes Fenster oder ein
       halb getippter Satz wäre damit weg. */
    if (l.imWeg)
        return false;
    if (!l.letzterFehler)
        return true;
    return (l.jetzt || 0) - l.letzterFehler > GC_STILL_PAUSE;
}
/* Was Google im Adresszusatz zurückgeschickt hat */
function gcAntwortLesen(hash) {
    const roh = String(hash || "").replace(/^#/, "");
    if (!roh)
        return { art: "nichts" };
    let f;
    try {
        f = new URLSearchParams(roh);
    }
    catch (e) {
        return { art: "nichts" };
    }
    const token = f.get("access_token");
    const fehler = f.get("error");
    if (!token && !fehler)
        return { art: "nichts" };
    return {
        art: token ? "token" : "fehler",
        token: token || "",
        fehler: fehler || "",
        state: f.get("state") || "",
        gueltigSek: Number(f.get("expires_in")) || 3600,
        roh: roh,
    };
}
/* Steht gerade etwas im Weg, das ein Neuladen zerstören würde? */
function gcEtwasImWeg() {
    try {
        if (document.querySelector(".pl-sheet"))
            return true;
        const a = document.activeElement;
        if (!a)
            return false;
        const t = (a.tagName || "").toLowerCase();
        /* iframe: Im Prüfungstrainer läuft gerade eine Fragerunde */
        return t === "input" || t === "textarea" || t === "iframe" || !!a.isContentEditable;
    }
    catch (e) {
        return false;
    }
}
/* Versucht die stille Verlängerung. Gibt true zurück, wenn die Seite
   gleich zu Google geht - dann braucht der Aufrufer nichts mehr zu tun. */
function gcStilleVerlaengerung() {
    if (!gcConfigured() || gcHasToken())
        return false;
    /* Dauerhaft angemeldet gibt es nichts still zu verlängern - der
       eigene Dienst holt den Zugang, ohne die Seite zu verlassen. */
    if (gcDauerhaft())
        return false;
    /* Nur dort, wo die Weiterleitung ohnehin der Weg ist. Am Rechner
       läuft die Anmeldung über ein Fenster, das ohne Zutun gar nicht
       aufgehen darf; in der eigenen Android-App führt der Weg nach
       draußen in den Browser, und von selbst die App zu verlassen wäre
       eine Zumutung. */
    if (!gcBrauchtWeiterleitung() || inPlanerApp())
        return false;
    if (!gcDarfStill({
        konto: gcKonto(),
        letzterFehler: gcStillFehler(),
        jetzt: Date.now(),
        sichtbar: typeof document === "undefined" || document.visibilityState === "visible",
        imWeg: gcEtwasImWeg(),
        tokenDa: false,
    }))
        return false;
    protokoll("stille Verlängerung");
    gcStarteWeiterleitung("still", true);
    return true;
}
function gcStarteWeiterleitung(absicht, still) {
    const nonce = uid() + uid();
    /* Bewusst im dauerhaften Speicher, nicht im Sitzungsspeicher: Waehrend
       der Anmeldung steht der Browser vorne, und Android raeumt die App im
       Hintergrund gern ab. Danach ist der Sitzungsspeicher leer, der Merker
       weg - und das zurueckkommende Token galt als unerwartet und wurde
       verworfen. Genau daran scheiterte die Anmeldung in der App.
       Die Zeit begrenzt, wie lange der Merker gilt. */
    try {
        localStorage.setItem(GC_REDIRECT_KEY, JSON.stringify({
            nonce: nonce, absicht: absicht || "", zeit: Date.now(), still: !!still,
        }));
    }
    catch (e) { }
    protokoll("gehe zu Google", { zieladresse: gcRedirectUri(), kennung: nonce.slice(0, 6) });
    location.href = gcAuthAdresse({
        kennung: GOOGLE_CLIENT_ID, ziel: gcRedirectUri(),
        nonce: nonce, konto: gcKonto(), still: still,
    });
}
/* Baut die Adresse, an die wir Google schicken. Eigene Funktion mit allem
   als Übergabe, weil sich die Adresse so prüfen lässt, ohne die Seite
   tatsächlich zu verlassen. */
function gcAuthAdresse({ kennung, ziel, nonce, konto, still }) {
    const p = new URLSearchParams({
        client_id: kennung,
        redirect_uri: ziel,
        response_type: "token",
        scope: GC_SCOPE,
        state: nonce,
        include_granted_scopes: "true",
    });
    /* Ist das Konto bekannt, geht es ohne Auswahl durch — Google zeigt dann
       höchstens kurz einen Zwischenschritt. Nur beim ersten Mal fragen. */
    if (konto)
        p.set("login_hint", konto);
    /* Still heißt: keine Maske, keine Auswahl, keine Zwischenseite.
       Entweder Google kann es ohne Frage, oder es antwortet mit einem
       Fehler - und dann bleibt alles, wie es war. */
    if (still)
        p.set("prompt", "none");
    else if (!konto)
        p.set("prompt", "select_account");
    return "https://accounts.google.com/o/oauth2/v2/auth?" + p.toString();
}
/* ── Dauerhafte Anmeldung ───────────────────────────────────
   Die stille Verlängerung oben nimmt dem Antippen die Häufigkeit, nicht
   den Grund: Googles Zugang gilt eine Stunde, und wenn die
   Google-Sitzung im Gerät abläuft, steht man wieder davor.

   Dauerhaft wird es nur mit einem Erneuerungsschlüssel ("refresh
   token"). Den gibt Google aber nur gegen das Client-Geheimnis heraus,
   und das darf nicht in diese Datei: Sie liegt offen im Netz, jeder
   könnte es auslesen. Deshalb übernimmt der eigene Cloudflare-Dienst
   diesen Teil - er ist der einzige Ort, an dem das Geheimnis liegt, und
   gibt der App nur den stundenweisen Zugang heraus.

   Hier bleibt also: einmal bei Google anmelden, den Code an den eigenen
   Dienst geben, von ihm einen Geräteschlüssel bekommen. Danach holt die
   App Zugänge ohne Fenster, ohne Weiterleitung, ohne Antippen - und das
   auf jedem Gerät gleich, auch am Rechner und in der Android-App.

   Solange in config.js keine Dienstadresse steht, bleibt alles beim
   Alten. Dann greift bloß die stille Verlängerung. */
const GC_GERAET_KEY = "planer:gcgeraet";
const GC_VERIFIER_KEY = "planer:gcpruefwort";
/* Der eigene Dienst. Bewusst eine EIGENE Einstellung und nicht die
   Push-Adresse mitbenutzt, obwohl dort derselbe Worker läuft: Sonst
   schaltete dieses Update den neuen Weg sofort überall ein - auch dort,
   wo der Worker noch die alte Fassung ohne /kalender/... ausliefert, und
   dann ginge die Anmeldung gar nicht mehr. So bleibt alles beim Alten,
   bis die Adresse in config.js eingetragen ist. */
function gcDienst() {
    try {
        const a = (typeof window !== "undefined" && window.PLANER_AUTH_URL) || "";
        return String(a).replace(/\/+$/, "");
    }
    catch (e) {
        return "";
    }
}
function gcGeraet() {
    try {
        return localStorage.getItem(GC_GERAET_KEY) || "";
    }
    catch (e) {
        return "";
    }
}
function gcGeraetMerken(schluessel) {
    try {
        localStorage.setItem(GC_GERAET_KEY, String(schluessel));
    }
    catch (e) { }
}
function gcGeraetVergessen() {
    try {
        localStorage.removeItem(GC_GERAET_KEY);
    }
    catch (e) { }
}
/* Ist dieses Gerät dauerhaft angemeldet? Dann braucht es nie wieder ein
   Fenster - nur noch einen Anruf beim eigenen Dienst. */
const gcDauerhaft = () => !!gcGeraet() && !!gcDienst();
/* Lohnt der dauerhafte Weg überhaupt? Ohne Dienst nicht. */
const gcDauerhaftMoeglich = () => !!gcDienst() && gcConfigured();
function gcB64url(bytes) {
    const a = new Uint8Array(bytes);
    let s = "";
    for (let i = 0; i < a.length; i++)
        s += String.fromCharCode(a[i]);
    return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
/* PKCE: Die Seite denkt sich ein Geheimwort aus, schickt nur dessen
   Abdruck zu Google und das Wort selbst an den eigenen Dienst. Der Code
   von Google steht danach in der Adresszeile - fängt ihn jemand dort ab
   (Verlauf, Serverprotokoll, Blick über die Schulter), kann er ohne das
   Geheimwort nichts damit anfangen. */
function gcVerifierNeu() {
    const b = new Uint8Array(32);
    crypto.getRandomValues(b);
    return gcB64url(b);
}
async function gcPruefwert(verifier) {
    const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(verifier)));
    return gcB64url(hash);
}
/* Die Adresse für die einmalige Anmeldung auf dem dauerhaften Weg */
function gcCodeAdresse({ kennung, ziel, nonce, konto, pruefwert }) {
    const p = new URLSearchParams({
        client_id: kennung,
        redirect_uri: ziel,
        response_type: "code",
        scope: GC_SCOPE,
        state: nonce,
        /* Ohne offline schickt Google keinen Erneuerungsschlüssel mit */
        access_type: "offline",
        /* Und ohne consent auch nicht: Google gibt ihn nur heraus, wenn
           die Erlaubnis in diesem Moment erteilt wird. Gilt sie schon,
           kommt stillschweigend bloß ein stündlicher Zugang zurück - die
           Dauerhaftigkeit wäre still dahin, ohne Fehlermeldung. Einmal
           bestätigen, dafür nie wieder. */
        prompt: "consent",
        code_challenge: pruefwert,
        code_challenge_method: "S256",
        include_granted_scopes: "true",
    });
    if (konto)
        p.set("login_hint", konto);
    return "https://accounts.google.com/o/oauth2/v2/auth?" + p.toString();
}
/* Was in der Adresse steckt, wenn Google mit einem Code zurückkommt.
   Beim Code-Weg steht er in der Abfrage (?code=...); über die
   Android-App kommt er im Adresszusatz (#code=...) an, weil der Umweg
   durch den Browser nur den mitnehmen kann. Beides also ansehen. */
function gcCodeLesen(search, hash) {
    const teile = [
        String(search || "").replace(/^\?/, ""),
        String(hash || "").replace(/^#/, ""),
    ];
    for (const roh of teile) {
        if (!roh)
            continue;
        let f;
        try {
            f = new URLSearchParams(roh);
        }
        catch (e) {
            continue;
        }
        const code = f.get("code");
        if (code)
            return { art: "code", code: code, state: f.get("state") || "" };
        const fehler = f.get("error");
        if (fehler)
            return { art: "fehler", fehler: fehler, state: f.get("state") || "" };
    }
    return { art: "nichts" };
}
/* Die einmalige Anmeldung auf dem dauerhaften Weg. Verlässt die Seite,
   deshalb gibt es danach nichts mehr zu tun. */
async function gcStarteDauerhaft(absicht) {
    const nonce = uid() + uid();
    const verifier = gcVerifierNeu();
    let pruefwert;
    try {
        pruefwert = await gcPruefwert(verifier);
    }
    catch (e) {
        /* Ohne crypto.subtle (sehr alter Browser, unverschlüsselte
           Verbindung) geht der dauerhafte Weg nicht. Dann lieber den
           alten nehmen als gar keinen. */
        protokoll("dauerhaft nicht möglich", { grund: String((e && e.message) || e) });
        gcStarteWeiterleitung(absicht);
        return;
    }
    /* Das Geheimwort muss das Verlassen der Seite überdauern - erst nach
       der Rückkehr wird es gebraucht. */
    try {
        localStorage.setItem(GC_REDIRECT_KEY, JSON.stringify({
            nonce: nonce, absicht: absicht || "", zeit: Date.now(),
            still: false, dauerhaft: true,
        }));
        localStorage.setItem(GC_VERIFIER_KEY, verifier);
    }
    catch (e) { }
    protokoll("gehe zu Google (dauerhaft)", { zieladresse: gcRedirectUri(), kennung: nonce.slice(0, 6) });
    location.href = gcCodeAdresse({
        kennung: GOOGLE_CLIENT_ID, ziel: gcRedirectUri(),
        nonce: nonce, konto: gcKonto(), pruefwert: pruefwert,
    });
}
/* Den Code bei Google gegen einen Dauerzugang tauschen - über den
   eigenen Dienst, denn nur dort liegt das Client-Geheimnis. */
async function gcCodeEinloesen(code, verifier, ziel) {
    const antwort = await fetch(gcDienst() + "/kalender/tausch", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ code: code, verifier: verifier, ziel: ziel }),
    });
    const daten = await antwort.json().catch(() => ({}));
    if (!antwort.ok || !daten.ok || !daten.geraet || !daten.token) {
        const grund = daten.grund || ("Status " + antwort.status);
        protokoll("Dauerzugang gescheitert", { grund: grund });
        throw new Error(gcDauerGrund(grund));
    }
    gcGeraetMerken(daten.geraet);
    gcStoreToken(daten.token, daten.gueltig);
    protokoll("Dauerzugang eingerichtet");
    return gcToken;
}
/* Frischen stündlichen Zugang holen. Das ist der Schritt, der das
   Antippen ersetzt - kein Fenster, keine Weiterleitung, nur ein Anruf. */
async function gcFrischesToken() {
    const antwort = await fetch(gcDienst() + "/kalender/frisch", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ geraet: gcGeraet() }),
    });
    const daten = await antwort.json().catch(() => ({}));
    if (antwort.status === 401 || daten.grund === "neu_anmelden") {
        /* Der Erneuerungsschlüssel gilt nicht mehr. Ihn hier zu
           vergessen ist wichtig: Sonst versucht die App es bei jedem
           Abgleich weiter und käme nie zur gewöhnlichen Anmeldung. */
        gcGeraetVergessen();
        protokoll("Dauerzugang abgelaufen");
        throw new Error("Dauerzugang abgelaufen — einmal neu anmelden");
    }
    if (!antwort.ok || !daten.ok || !daten.token) {
        const grund = daten.grund || ("Status " + antwort.status);
        protokoll("Dauerzugang stockt", { grund: grund });
        throw new Error(gcDauerGrund(grund));
    }
    gcStoreToken(daten.token, daten.gueltig);
    return gcToken;
}
/* Aus dem knappen Wort des Dienstes einen Satz machen, mit dem sich
   etwas anfangen lässt. */
function gcDauerGrund(grund) {
    const g = String(grund || "");
    if (g === "kein_geheimnis")
        return "Im eigenen Dienst fehlt das Google-Client-Geheimnis — siehe push-worker/ANLEITUNG.md";
    if (g === "kein_dauerzugang")
        return "Google gab keinen Dauerzugang heraus — Erlaubnis einmal unter myaccount.google.com entziehen und neu anmelden";
    if (g === "ziel_unzulaessig")
        return "Der eigene Dienst hat die Rückadresse abgelehnt";
    if (g === "invalid_grant")
        return "Google hat den Code abgelehnt — bitte noch einmal anmelden";
    if (g === "google_nicht_erreichbar")
        return "Der eigene Dienst erreicht Google nicht";
    return "Dauerzugang: " + g;
}
/* Den Dauerzugang hergeben: hier vergessen und bei Google widerrufen.
   Läuft absichtlich ins Leere, wenn der Dienst nicht antwortet - das
   Vergessen auf dem Gerät darf davon nicht abhängen. */
function gcDauerzugangAufgeben() {
    const geraet = gcGeraet();
    gcGeraetVergessen();
    if (!geraet || !gcDienst())
        return;
    try {
        fetch(gcDienst() + "/kalender/abmelden", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ geraet: geraet }),
            keepalive: true,
        }).catch(() => { });
    }
    catch (e) { }
    protokoll("Dauerzugang aufgegeben");
}
/* Läuft gerade ein Tausch? Dann warten alle Anfragen darauf, statt eine
   zweite Anmeldung anzustoßen. */
let gcTauschLaeuft = null;
/* Was die App nach der Rückkehr noch erledigen soll */
let gcAbsichtNachRueckkehr = "";
/* Was gerade läuft, wenn eine Anmeldung nötig wird — wird über die
   Weiterleitung mitgenommen, damit es danach von selbst weitergeht */
let gcWunschNachRueckkehr = "";
/* Kommen wir gerade von Google zurück? Dann Token übernehmen. */
(function gcRueckkehrPruefen() {
    try {
        /* Jeder Seitenstart wird vermerkt. Daran lässt sich ablesen, ob die
           App nach dem Ausflug in den Browser überhaupt neu geladen hat -
           ohne Neuladen kann das Token gar nicht ankommen. */
        protokoll("Seite geladen", {
            alsApp: inPlanerApp(),
            tokenInAdresse: location.hash.indexOf("access_token") > -1,
        });
        /* ── Rückkehr vom dauerhaften Weg ──────────────────
           Google schickt hier keinen Zugang, sondern einen Code. Der ist
           allein nichts wert; erst der eigene Dienst macht daraus einen
           Dauerzugang, weil nur dort das Client-Geheimnis liegt. */
        const codeAntwort = gcCodeLesen(location.search, location.hash);
        if (codeAntwort.art !== "nichts") {
            let merk = null;
            try {
                merk = JSON.parse(localStorage.getItem(GC_REDIRECT_KEY) || "null");
            }
            catch (e) { }
            if (merk && merk.zeit && Date.now() - merk.zeit > 10 * 60000)
                merk = null;
            /* Nur das Eigene behandeln. Ein #error= aus dem alten Weg
               gehört weiter unten hin, sonst nehmen wir ihm die Meldung weg. */
            if (merk && merk.dauerhaft) {
                let verifier = "";
                try {
                    verifier = localStorage.getItem(GC_VERIFIER_KEY) || "";
                }
                catch (e) { }
                /* Adresse sofort säubern - der Code hat in keinem Verlauf
                   etwas zu suchen, auch wenn er nur einmal gilt. */
                try {
                    history.replaceState(null, "", location.pathname);
                }
                catch (e) { }
                try {
                    localStorage.removeItem(GC_REDIRECT_KEY);
                    localStorage.removeItem(GC_VERIFIER_KEY);
                }
                catch (e) { }
                protokoll("Rückkehr (dauerhaft)", {
                    art: codeAntwort.art,
                    kennungPasst: merk.nonce === codeAntwort.state,
                    geheimwortDa: !!verifier,
                });
                if (codeAntwort.art === "fehler") {
                    gcRueckkehrHinweis = "Google hat die dauerhafte Anmeldung abgelehnt ("
                        + codeAntwort.fehler + ")";
                    return;
                }
                if (merk.nonce !== codeAntwort.state || !verifier) {
                    gcRueckkehrHinweis = verifier
                        ? "Anmeldung kam zurück, aber die Kennung passte nicht"
                        : "Anmeldung kam zurück, aber das Geheimwort dazu fehlte";
                    protokoll("Code ABGEWIESEN", { grund: gcRueckkehrHinweis });
                    return;
                }
                /* Der Tausch braucht das Netz und damit Zeit. Die Seite
                   wartet nicht darauf, sondern merkt sich das Versprechen -
                   gcAuth hängt sich daran, statt eine zweite Anmeldung
                   anzustoßen. */
                gcAbsichtNachRueckkehr = merk.absicht || "";
                gcTauschLaeuft = gcCodeEinloesen(codeAntwort.code, verifier, gcRedirectUri());
                gcTauschLaeuft.catch((e) => {
                    gcRueckkehrHinweis = String((e && e.message) || e);
                });
                return;
            }
            /* Ein Code ohne Merker: Das ist der Umweg durch den Browser,
               während die Anfrage aus der Android-App kam. Dort liegt der
               Merker, also muss der Code dorthin. */
            if (codeAntwort.art === "code" && !merk && !inPlanerApp()) {
                try {
                    history.replaceState(null, "", location.pathname);
                }
                catch (e) { }
                protokoll("reiche Code an die App weiter (planer://)");
                location.href = "planer://auth#code=" + encodeURIComponent(codeAntwort.code)
                    + "&state=" + encodeURIComponent(codeAntwort.state);
                return;
            }
        }
        /* Google kann statt eines Zugangs auch einen Fehler zurückschicken -
           bei einer stillen Verlängerung ist das sogar der normale
           Ausgang, wenn die Google-Sitzung im Gerät abgelaufen ist.
           Früher fiel das hier durch: keine Meldung, kein Vermerk, und
           der Merker blieb liegen. */
        const antwort = gcAntwortLesen(location.hash);
        if (antwort.art === "fehler") {
            let fehlMerk = null;
            try {
                fehlMerk = JSON.parse(localStorage.getItem(GC_REDIRECT_KEY)
                    || sessionStorage.getItem(GC_REDIRECT_KEY) || "null");
            }
            catch (e) { }
            try {
                history.replaceState(null, "", location.pathname + location.search);
            }
            catch (e) { }
            try {
                localStorage.removeItem(GC_REDIRECT_KEY);
                sessionStorage.removeItem(GC_REDIRECT_KEY);
            }
            catch (e) { }
            const warStill = !!(fehlMerk && fehlMerk.still);
            protokoll("Google meldet Fehler", { fehler: antwort.fehler, still: warStill });
            if (warStill) {
                /* Still ging nicht. Das ist kein Fehler für den Nutzer - er
                   hat nichts angestoßen. Also nur vermerken, eine Weile
                   nicht wieder versuchen und ganz normal das Band zeigen. */
                gcStillFehlerMerken();
                return;
            }
            gcRueckkehrHinweis = "Google hat die Anmeldung abgelehnt (" + antwort.fehler + ")";
            return;
        }
        if (!location.hash || location.hash.indexOf("access_token") === -1)
            return;
        const rohHash = location.hash.slice(1);
        const f = new URLSearchParams(rohHash);
        const token = f.get("access_token");
        const state = f.get("state");
        let merk = null;
        try {
            merk = JSON.parse(localStorage.getItem(GC_REDIRECT_KEY)
                || sessionStorage.getItem(GC_REDIRECT_KEY) || "null");
        }
        catch (e) { }
        /* Ein Merker von vorgestern gehoert nicht zu dieser Anmeldung */
        if (merk && merk.zeit && Date.now() - merk.zeit > 10 * 60000)
            merk = null;
        /* Im Browser gelandet, obwohl die Anfrage aus der App kam: Dann
           fehlt hier der Merker, denn den hat die App in ihrem eigenen
           Speicher abgelegt. Google antwortet nun einmal auf eine
           gewöhnliche https-Adresse, und die bleibt im Browser hängen.
           Über ein eigenes Schema nimmt die App sie entgegen; dort liegt
           auch der Merker, mit dem sich das Token prüfen lässt. */
        protokoll("Rückkehr angekommen", {
            alsApp: inPlanerApp(),
            tokenDa: !!token,
            merkerDa: !!merk,
            merkerAlter: merk && merk.zeit ? Math.round((Date.now() - merk.zeit) / 1000) + "s" : "—",
            kennungPasst: !!(merk && merk.nonce === state),
        });
        if (token && !merk && !inPlanerApp()) {
            try {
                history.replaceState(null, "", location.pathname + location.search);
            }
            catch (e) { }
            protokoll("reiche an die App weiter (planer://)");
            location.href = "planer://auth#" + rohHash;
            return;
        }
        /* Adresse sofort säubern, damit das Token nicht im Verlauf landet */
        try {
            history.replaceState(null, "", location.pathname + location.search);
        }
        catch (e) { }
        try {
            localStorage.removeItem(GC_REDIRECT_KEY);
            sessionStorage.removeItem(GC_REDIRECT_KEY);
        }
        catch (e) { }
        /* Nur annehmen, wenn die Kennung zu unserer Anfrage passt.
           Schlaegt das fehl, nicht stillschweigend aufgeben: Ein stummer
           Fehlschlag sieht von aussen genauso aus wie "nichts passiert"
           und kostete uns schon mehrere Anläufe. */
        if (!token || !merk || merk.nonce !== state) {
            if (token && !merk)
                gcRueckkehrHinweis = "Anmeldung kam zurück, aber der Merker dazu fehlte";
            else if (token)
                gcRueckkehrHinweis = "Anmeldung kam zurück, aber die Kennung passte nicht";
            protokoll("Token ABGEWIESEN", { grund: gcRueckkehrHinweis || "kein Token in der Adresse" });
            return;
        }
        protokoll("Token angenommen", { gueltigSek: Number(f.get("expires_in")) || 3600 });
        gcStoreToken(token, Number(f.get("expires_in")) || 3600);
        gcAbsichtNachRueckkehr = merk.absicht || "";
    }
    catch (e) { }
})();
function gcStoreToken(token, expiresIn) {
    gcToken = token;
    gcExpiry = Date.now() + (expiresIn || 3600) * 1000;
    /* Es ging ja doch - also darf die stille Verlängerung beim nächsten
       Mal sofort wieder versuchen. */
    gcStillFehlerLoeschen();
    try {
        localStorage.setItem(GC_TOKEN_KEY, JSON.stringify({ token: gcToken, expiry: gcExpiry }));
    }
    catch (e) { /* Speicher voll oder gesperrt */ }
}
function gcClearToken() {
    gcToken = null;
    gcExpiry = 0;
    try {
        localStorage.removeItem(GC_TOKEN_KEY);
    }
    catch (e) { }
}
/* Gibt es gerade ein gültiges Token? Prüft ohne Anmeldefenster zu öffnen. */
const gcHasToken = () => !!gcToken && Date.now() < gcExpiry - 120000;
/* Läuft schon eine Anmeldung? Dann hängen sich weitere Anfragen daran an.
   Sonst öffnen mehrere gleichzeitige Abfragen (Kalender + Drive) je ein
   eigenes Google-Fenster — Google lässt nur eines zu, der Rest scheitert. */
let gcAuthLaufend = null;
/* silent = true versucht die Verlängerung ohne sichtbares Fenster */
function gcAuth(silent) {
    if (gcToken && Date.now() < gcExpiry - 120000)
        return Promise.resolve(gcToken);
    if (gcAuthLaufend)
        return gcAuthLaufend;
    /* Ein Tausch von der Rückkehr her läuft noch - daran anhängen,
       statt eine zweite Anmeldung anzustoßen. */
    if (gcTauschLaeuft) {
        const laufend = gcTauschLaeuft;
        gcTauschLaeuft = null;
        gcAuthLaufend = laufend;
        const fertig = () => { gcAuthLaufend = null; };
        laufend.then(fertig, fertig);
        return laufend;
    }
    /* Dauerhaft angemeldet: Der eigene Dienst holt den frischen Zugang.
       Kein Fenster, keine Weiterleitung, nichts anzutippen - und auf
       jedem Gerät derselbe Weg. Schlägt es fehl, weil der
       Erneuerungsschlüssel nicht mehr gilt, hat gcFrischesToken den
       Geräteschlüssel schon vergessen; dann greift beim nächsten Versuch
       wieder die gewöhnliche Anmeldung. */
    if (gcDauerhaft()) {
        gcAuthLaufend = gcFrischesToken();
        const fertig = () => { gcAuthLaufend = null; };
        gcAuthLaufend.then(fertig, fertig);
        return gcAuthLaufend;
    }
    gcAuthLaufend = new Promise((resolve, reject) => {
        if (!gcConfigured())
            return reject(new Error("keine Client-ID hinterlegt"));
        if (gcToken && Date.now() < gcExpiry - 120000)
            return resolve(gcToken);
        /* Als installierte App über die Weiterleitung gehen — das Fenster
           käme dort nie zurück. Die Seite verlässt den Planer, das Versprechen
           bleibt also offen; nach der Rückkehr geht es von vorn weiter. */
        protokoll("Anmeldung nötig", {
            weg: gcDauerhaftMoeglich() ? "dauerhaft"
                : gcBrauchtWeiterleitung() ? "Weiterleitung" : "Popup",
            alsApp: inPlanerApp(), android: istAndroid(),
        });
        /* Steht ein eigener Dienst bereit, lohnt das Fenster nicht mehr:
           Diese eine Anmeldung soll die letzte sein. Sie läuft über eine
           Weiterleitung, auch am Rechner - dafür ist danach nie wieder
           etwas anzutippen, und das Popup entfällt für immer. */
        if (gcDauerhaftMoeglich()) {
            gcStarteDauerhaft(gcWunschNachRueckkehr);
            if (inPlanerApp()) {
                setTimeout(() => reject(new Error("Anmeldung im Browser geöffnet — komm danach hierher zurück")), 1500);
            }
            return;
        }
        if (gcBrauchtWeiterleitung()) {
            gcStarteWeiterleitung(gcWunschNachRueckkehr);
            /* Im Browser verlässt die Seite jetzt den Planer - dort bleibt
               das Versprechen zu Recht offen, es wird ohnehin nie wieder
               gebraucht. In der eigenen App bleibt die Seite dagegen
               stehen, weil die Anmeldung nach draußen in den Browser
               gereicht wird. Bliebe es auch dort offen, drehte sich
               "Abgleich läuft" bis in alle Ewigkeit. */
            if (inPlanerApp()) {
                setTimeout(() => reject(new Error("Anmeldung im Browser geöffnet — komm danach hierher zurück")), 1500);
            }
            return;
        }
        if (!(window.google && window.google.accounts && window.google.accounts.oauth2))
            return reject(new Error("Google-Bibliothek nicht geladen"));
        let fertig = false;
        /* Alles wieder abraeumen, damit nichts stehen bleibt */
        const schliessen = () => {
            fertig = true;
            clearTimeout(wecker);
            document.removeEventListener("visibilitychange", zurueckInDerApp);
        };
        const wecker = setTimeout(() => {
            if (fertig) return;
            schliessen();
            reject(new Error("Anmeldung ohne Antwort — Fenster geschlossen oder Popup blockiert?"));
        }, 45000);
        /* Als App installiert (Android, standalone) meldet Google das Schliessen
           des Anmeldefensters oft nicht zurueck — dann haengt der Abgleich ewig.
           Kommt der Nutzer zur App zurueck und ist kurz darauf immer noch kein
           Token da, brechen wir mit einer klaren Meldung ab statt weiterzuladen.
           Am Rechner bleibt die Seite waehrend des Popups sichtbar, dort greift
           das also nicht. */
        function zurueckInDerApp() {
            if (fertig || document.visibilityState !== "visible")
                return;
            setTimeout(() => {
                if (fertig || gcHasToken())
                    return;
                schliessen();
                reject(new Error("Anmeldung nicht abgeschlossen — bitte noch einmal versuchen"));
            }, 3000);
        }
        document.addEventListener("visibilitychange", zurueckInDerApp);
        const client = window.google.accounts.oauth2.initTokenClient({
            client_id: GOOGLE_CLIENT_ID,
            scope: GC_SCOPE,
            /* Bekanntes Konto vorgeben: das Fenster blitzt dann nur kurz auf,
               statt jedes Mal nach der Auswahl zu fragen */
            hint: gcKonto() || undefined,
            prompt: "",
            callback: (res) => {
                if (fertig) return;
                schliessen();
                if (res.error) return reject(new Error(res.error));
                gcStoreToken(res.access_token, res.expires_in);
                resolve(gcToken);
            },
            error_callback: (e) => {
                if (fertig) return;
                schliessen();
                const typ = (e && e.type) || "";
                reject(new Error(
                    typ === "popup_closed" ? "Fenster geschlossen"
                    : typ === "popup_failed_to_open" ? "Popup blockiert — für diese Seite erlauben"
                    : typ || "Anmeldung abgebrochen"));
            },
        });
        client.requestAccessToken();
    });
    /* Egal wie es ausgeht — der nächste Aufruf darf es neu versuchen */
    const aufraeumen = () => { gcAuthLaufend = null; };
    gcAuthLaufend.then(aufraeumen, aufraeumen);
    return gcAuthLaufend;
}
async function gcFetch(url, opts, retried) {
    const o = opts || {};
    /* Zusatzkalender sind Beiwerk: klemmt einer, darf das nicht die
       Anmeldung für alles andere wegwerfen. */
    const nebensache = !!o.nebensache;
    const fetchOpts = Object.assign({}, o);
    delete fetchOpts.nebensache;
    const token = await gcAuth();
    const res = await fetch(url, Object.assign({}, fetchOpts, {
        headers: Object.assign({ Authorization: "Bearer " + token, "Content-Type": "application/json" }, o.headers || {}),
    }));
    if (res.status === 401) {
        if (nebensache)
            throw new Error("kein Zugriff (401)");
        gcClearToken();
        if (!retried)
            return gcFetch(url, o, true);
        throw new Error("Anmeldung abgelaufen");
    }
    if (res.status === 403)
        throw new Error("Zugriff verweigert (403) — Drive-API aktiviert?");
    if (!res.ok)
        throw new Error("Google " + res.status);
    return res.json();
}
async function kalenderLesen(von, tage) {
    const from = new Date(von);
    from.setHours(0, 0, 0, 0);
    const to = addDays(from, tage);
    const q = new URLSearchParams({
        timeMin: from.toISOString(), timeMax: to.toISOString(),
        singleEvents: "true", orderBy: "startTime", maxResults: "250",
    });
    const cals = gcReadCalendars();
    /* Erst den eigenen Kalender: der holt bei Bedarf die Anmeldung.
       Danach die Zusatzkalender - die laufen dann mit gültigem Token. */
    const eigene = await gcFetch(gcEventsUrl(cals[0].id) + "?" + q);
    /* Der eigene Kalender heißt bei Google wie die Mailadresse — daraus
       merkt sich die App das Konto, ohne dafür eine eigene Berechtigung
       zu brauchen */
    gcKontoMerken(eigene.summary);
    const weitere = await Promise.allSettled(cals.slice(1).map((cal) => gcFetch(gcEventsUrl(cal.id) + "?" + q, { nebensache: true })));
    const out = [], wecken = [], fehlend = [];
    sammleTermine(eigene, cals[0], "c0", out, wecken);
    weitere.forEach((antwort, i) => {
        const cal = cals[i + 1];
        /* Ein Zusatzkalender, der klemmt (gelöscht, kein Zugriff), wird
           übersprungen statt den ganzen Abgleich scheitern zu lassen. */
        if (antwort.status === "rejected") {
            fehlend.push({ praefix: "c" + (i + 1), name: cal.label || cal.id });
            console.warn("Kalender übersprungen: " + cal.id, antwort.reason && antwort.reason.message);
            return;
        }
        sammleTermine(antwort.value, cal, "c" + (i + 1), out, wecken);
    });
    return { termine: out, wecken: wecken, fehlend: fehlend };
}
/* Die sieben Tage, die der Wochenplan zeigt */
async function loadCalendar(weekStart) {
    const gelesen = await kalenderLesen(weekStart, 7);
    gcUebersprungen = gelesen.fehlend.map((f) => f.name);
    return gelesen;
}
/* Termine eines Kalenders in Tagesblöcke übersetzen und an "out" anhängen */
function sammleTermine(data, cal, praefix, out, wecken) {
    for (const ev of data.items || []) {
        const color = GC_COLORS[ev.colorId] || cal.color || null;
        const title = ev.summary || "Termin";
        const eid = praefix + "-" + (ev.id || uid());
        /* Der Ort kommt bei Uni-Kalendern fast immer mit - dort steht die
           Raumnummer. Wurde bisher einfach weggeworfen. */
        /* Ort und Beschreibung kommen bei Uni-Kalendern fast immer mit -
           dort stehen Raumnummer und die Angaben zur Lehrveranstaltung.
           Beides wurde bisher weggeworfen. */
        const base = { title: title, cat: "extern", color: color, external: true,
            ort: (ev.location || "").trim(), beschreibung: textAusHtml(ev.description),
            gcalRawId: String(ev.id || ""), calLabel: cal.label || "" };
        /* Ganztägig: end.date ist der Tag NACH dem letzten Tag */
        if (ev.start && ev.start.date) {
            let d = new Date(ev.start.date + "T00:00:00");
            const last = new Date(((ev.end && ev.end.date) || ev.start.date) + "T00:00:00");
            let guard = 0;
            while (d < last && guard++ < 60) {
                out.push({ ...base, id: "gc-" + eid + "-" + dayKey(d), day: dayKey(d), allDay: true, start: 0, dur: 0 });
                d = addDays(d, 1);
            }
            if (guard === 0)
                out.push({ ...base, id: "gc-" + eid, day: dayKey(d), allDay: true, start: 0, dur: 0 });
            continue;
        }
        /* Mit Uhrzeit: über Mitternacht hinweg in Tagesstücke schneiden */
        const s0 = new Date(ev.start && ev.start.dateTime);
        const e0 = new Date(ev.end && ev.end.dateTime);
        if (isNaN(s0))
            continue;
        const end = isNaN(e0) || e0 <= s0 ? new Date(s0.getTime() + 3600000) : e0;
        /* Für die Erinnerungen zählt der ganze Termin, nicht das Stück im
           Raster: Der Zug um 5:10 ist dort gar nicht zu sehen. */
        if (wecken)
            wecken.push({
                id: "gc-" + eid + "-" + dayKey(s0), tag: dayKey(s0), title: title,
                von: s0.getTime(), bis: end.getTime(), ort: base.ort, gcalRawId: base.gcalRawId,
            });
        let cur = new Date(s0);
        let guard = 0;
        while (cur < end && guard++ < 30) {
            const midnight = new Date(cur.getFullYear(), cur.getMonth(), cur.getDate() + 1);
            const segEnd = end < midnight ? end : midnight;
            const dayBase = new Date(cur.getFullYear(), cur.getMonth(), cur.getDate());
            const startMin = Math.max(DAY_START * 60, Math.round((cur - dayBase) / 60000));
            const endMin = Math.min(DAY_END * 60, Math.round((segEnd - dayBase) / 60000));
            if (endMin > startMin) {
                out.push({
                    ...base,
                    id: "gc-" + eid + "-" + dayKey(cur),
                    day: dayKey(cur), start: startMin, dur: endMin - startMin,
                    allDay: false,
                    cont: cur > s0, // läuft von gestern herein
                    goesOn: segEnd < end, // läuft morgen weiter
                });
            }
            cur = midnight;
        }
    }
}
async function pushToCalendar(block) {
    const date = new Date(block.day + "T00:00:00");
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Vienna";
    let body;
    if (block.allDay) {
        /* Ganztägig kennt Google nur als Datum ohne Uhrzeit. "end.date" ist
           der Tag NACH dem letzten - deshalb die volle Zahl der Tage. */
        body = JSON.stringify({
            summary: block.title,
            start: { date: block.day },
            location: block.ort || undefined,
            description: block.notiz || undefined,
            end: { date: dayKey(addDays(date, spanTage(block))) },
            reminders: { useDefault: false },
        });
    }
    else {
        const s = new Date(date);
        s.setMinutes(block.start);
        const e = new Date(date);
        e.setMinutes(block.start + block.dur);
        body = JSON.stringify({
            summary: block.title,
            start: { dateTime: s.toISOString(), timeZone: tz },
            location: block.ort || undefined,
            description: block.notiz || undefined,
            end: { dateTime: e.toISOString(), timeZone: tz },
            reminders: { useDefault: false, overrides: [{ method: "popup", minutes: 15 }] },
        });
    }
    /* Schon einmal gesichert? Dann aktualisieren statt neu anlegen. */
    if (block.gcalId) {
        try {
            const upd = await gcFetch(GC_API + "/" + block.gcalId, { method: "PATCH", body: body });
            return upd.id || block.gcalId;
        }
        catch (err) {
            /* Termin wurde in Google gelöscht - dann neu anlegen */
        }
    }
    const created = await gcFetch(GC_API, { method: "POST", body: body });
    return created.id;
}
async function deleteFromCalendar(gcalId) {
    try {
        await gcFetch(GC_API + "/" + gcalId, { method: "DELETE" });
    }
    catch (e) { /* schon weg oder keine Rechte - kein Grund zum Abbruch */ }
    return true;
}
/* ── Todoist ───────────────────────────────────────────────
   Token liegt nur im Browser des Geräts, nie im Repository.
──────────────────────────────────────────────────────────── */
const TD_API = "https://api.todoist.com/api/v1";
const TD_KEY = "planer:todoist";
function tdToken() {
    try {
        return localStorage.getItem(TD_KEY) || "";
    }
    catch (e) {
        return "";
    }
}
function tdSetToken(v) {
    try {
        v ? localStorage.setItem(TD_KEY, v.trim()) : localStorage.removeItem(TD_KEY);
    }
    catch (e) { }
}
async function tdFetch(path, opts) {
    const o = opts || {};
    const token = tdToken();
    if (!token)
        throw new Error("kein Todoist-Token hinterlegt");
    const res = await fetch(TD_API + path, Object.assign({}, o, {
        headers: Object.assign({ Authorization: "Bearer " + token, "Content-Type": "application/json" }, o.headers || {}),
    }));
    if (res.status === 401 || res.status === 403)
        throw new Error("Token ungültig");
    if (!res.ok)
        throw new Error("Todoist " + res.status);
    if (res.status === 204)
        return null;
    const text = await res.text();
    return text ? JSON.parse(text) : null;
}
/* Offene Aufgaben holen (erste Seite reicht für den Alltag) */
async function tdLoadTasks() {
    const data = await tdFetch("/tasks");
    const items = (data && data.results) || data || [];
    return items.map((t) => {
        let est = 60;
        if (t.duration && t.duration.amount) {
            est = t.duration.unit === "day" ? 8 * 60 : t.duration.amount;
        }
        return {
            todoistId: String(t.id),
            title: t.content,
            est: Math.max(15, Math.min(8 * 60, est)),
            due: (t.due && t.due.date) || null,
            priority: t.priority || 1,
        };
    });
}
async function tdCloseTask(id) {
    await tdFetch("/tasks/" + id + "/close", { method: "POST" });
    return true;
}
/* ── Rezept aus eingefügtem Text ────────────────────────────
   Läuft im Gerät: kein Netz, kein Schlüssel, keine Kosten. Erkannt wird
   der übliche Aufbau einer Rezeptseite - Titel, irgendwo Portionen und
   Dauer, eine Zutatenliste mit Mengen, darunter die Schritte.

   Im Zweifel wird übernommen statt weggeworfen: eine Zeile zu viel ist
   im Editor schnell gelöscht, eine verlorene muss man neu tippen. */
const BRUCH_ZEICHEN = { "½": 0.5, "¼": 0.25, "¾": 0.75, "⅓": 1 / 3, "⅔": 2 / 3, "⅛": 0.125, "⅜": 0.375, "⅝": 0.625, "⅞": 0.875 };
/* Schreibweisen, die auf eine der Einheiten in UNITS führen */
const EINHEIT_ALIAS = {
    g: "g", gr: "g", gramm: "g",
    kg: "kg", kilo: "kg", kilogramm: "kg",
    ml: "ml", milliliter: "ml",
    l: "l", liter: "l",
    stk: "Stk", stck: "Stk", st: "Stk", "stück": "Stk", stueck: "Stk", "stücke": "Stk",
    scheibe: "Scheibe", scheiben: "Scheibe",
    el: "EL", "esslöffel": "EL", essloeffel: "EL",
    tl: "TL", "teelöffel": "TL", teeloeffel: "TL",
    prise: "Prise", prisen: "Prise", msp: "Prise", messerspitze: "Prise",
    spritzer: "Spritzer", schuss: "Spritzer",
    bund: "Bund", "bündel": "Bund",
    dose: "Dose", dosen: "Dose",
    /* Zählbares, für das es in UNITS keine eigene Einheit gibt */
    zehe: "Stk", zehen: "Stk", packung: "Stk", packungen: "Stk",
    "päckchen": "Stk", paeckchen: "Stk", kugel: "Stk", kugeln: "Stk",
    blatt: "Stk", "blätter": "Stk", zweig: "Stk", zweige: "Stk",
};
/* Haushaltsmaße, die erst umgerechnet werden müssen */
const EINHEIT_FAKTOR = {
    tasse: [250, "ml"], tassen: [250, "ml"],
    cup: [240, "ml"], cups: [240, "ml"],
    tbsp: [1, "EL"], tsp: [1, "TL"], oz: [28, "g"], lb: [454, "g"],
};
/* "Becher" fehlt hier mit Absicht: ein Becher Joghurt ist ein Gebinde
   von 150 bis 200 g, kein Volumenmaß. Lieber unübersetzt lassen und im
   Namen stehen haben, als eine falsche Zahl eintragen. */
/* Zeitangabe in Minuten */
function inMinuten(zahl, einheit) {
    return /^(std|stunde|stunden|h)$/i.test(einheit) ? Number(zahl) * 60 : Number(zahl);
}
/* Zeilen, die zwischen den Zutaten stehen, aber keine sind */
const KEINE_ZUTAT = /^(zutaten|zubereitung|anleitung|schritte|zubereitungszeit|arbeitszeit|gesamtzeit|kochzeit|backzeit|ruhezeit|portion|portionen|schwierigkeit|nährwerte|kalorien|pro portion|tipp|hinweis|notiz|drucken|teilen|bewertung|kommentare|werbung|anzeige|für (das|die|den) [\wäöüß ]+)\s*:?\s*$/i;
const RE_ZUTATEN_KOPF = /^\s*(zutaten|ingredients|einkaufsliste)\b/i;
const RE_SCHRITTE_KOPF = /^\s*(zubereitung|anleitung|schritte|instructions|method|so wird|so geht)/i;
/* Gewürze, die üblicherweise ohne Menge dastehen */
const NUR_PRISE = /^(salz|pfeffer|muskat|zimt|paprikapulver|chili|curry|oregano|basilikum|thymian|rosmarin|kreuzkümmel|kümmel|koriander|cayenne)/i;
/* Menge am Zeilenanfang lesen. Beherrscht 200 / 1,5 / 1/2 / 1 1/2 / ½
   und Bereiche wie 2-3 - davon die kleinere Zahl, nachwürzen geht immer. */
function mengeLesen(text) {
    let s = String(text);
    let wert = null;
    const m = s.match(/^(\d+(?:[.,]\d+)?)(?:\s*(?:-|–|—|bis)\s*\d+(?:[.,]\d+)?)?/);
    if (m) {
        wert = parseFloat(m[1].replace(",", "."));
        s = s.slice(m[0].length);
        const gemischt = s.match(/^\s*(\d+)\s*\/\s*(\d+)/);
        const gemischtZeichen = s.match(/^\s*([½¼¾⅓⅔⅛⅜⅝⅞])/);
        const echterBruch = s.match(/^\s*\/\s*(\d+)/);
        if (gemischt) {
            wert += Number(gemischt[1]) / Number(gemischt[2]);
            s = s.slice(gemischt[0].length);
        }
        else if (gemischtZeichen) {
            wert += BRUCH_ZEICHEN[gemischtZeichen[1]];
            s = s.slice(gemischtZeichen[0].length);
        }
        else if (echterBruch) {
            /* Die gelesene Zahl war der Zähler: "1/2" */
            wert = wert / Number(echterBruch[1]);
            s = s.slice(echterBruch[0].length);
        }
    }
    else {
        const z = s.match(/^([½¼¾⅓⅔⅛⅜⅝⅞])/);
        if (z) {
            wert = BRUCH_ZEICHEN[z[1]];
            s = s.slice(z[0].length);
        }
    }
    return { wert: wert, rest: s.trim() };
}
/* Einheit hinter der Menge lesen. Unbekannte Wörter bleiben stehen und
   werden Teil des Namens - lieber "Handvoll Nüsse" als eine
   stillschweigend verschluckte Angabe. */
function einheitLesen(rest, wert) {
    const m = rest.match(/^([A-Za-zÄÖÜäöüß]+)\.?(?:\s+|$)/);
    if (!m)
        return { einheit: null, wert: wert, rest: rest };
    const wort = m[1].toLowerCase();
    const danach = rest.slice(m[0].length).trim();
    if (EINHEIT_FAKTOR[wort]) {
        const um = EINHEIT_FAKTOR[wort];
        return { einheit: um[1], wert: wert === null ? null : wert * um[0], rest: danach };
    }
    if (EINHEIT_ALIAS[wort])
        return { einheit: EINHEIT_ALIAS[wort], wert: wert, rest: danach };
    return { einheit: null, wert: wert, rest: rest };
}
/* Menge als deutsche Zahl, so wie sie im Editor steht */
function mengeSchreiben(z) {
    if (z === null || !isFinite(z))
        return "";
    return String(Math.round(z * 100) / 100).replace(".", ",");
}
/* Eine Zeile zu einer Zutat machen. Gibt null, wenn nichts übrig bleibt. */
function zutatLesen(zeile) {
    const s = String(zeile).replace(/^[-–—•*▢□·◦]\s*/, "").trim();
    if (!s || KEINE_ZUTAT.test(s))
        return null;
    const gelesen = mengeLesen(s);
    let wert = gelesen.wert;
    let name = gelesen.rest;
    let einheit = null;
    if (wert !== null) {
        const e = einheitLesen(name, wert);
        einheit = e.einheit;
        wert = e.wert;
        name = e.rest;
    }
    /* "Zwiebel, fein gewürfelt" wird "Zwiebel" - das Schneiden gehört in
       den Schritt. Nur kappen, wenn hinter dem Komma wirklich eine
       Zubereitung steht, sonst wäre "Salz, Pfeffer" halbiert. */
    if (/,\s*(fein|grob|klein|in\s|zerlassen|weich|zimmerwarm|gehackt|gewürfelt|geschnitten|gerieben|gepresst|abgetropft|optional)/i.test(name))
        name = name.split(",")[0].trim();
    name = name.replace(/\s+/g, " ").trim();
    if (!name)
        return null;
    if (einheit === null)
        einheit = wert === null && NUR_PRISE.test(name) ? "Prise" : "Stk";
    return { id: uid(), amount: mengeSchreiben(wert), unit: einheit, name: name.slice(0, 60) };
}
/* Sieht die Zeile nach einer Zutat aus? Für Texte ohne Zutaten-Überschrift. */
function wirktWieZutat(zeile) {
    const s = String(zeile).replace(/^[-–—•*▢□·◦]\s*/, "").trim();
    if (!s || s.length > 70 || KEINE_ZUTAT.test(s))
        return false;
    /* Ein Satzzeichen am Ende heißt fast immer: das ist ein Schritt */
    if (/[.!?]$/.test(s) && s.length > 30)
        return false;
    return mengeLesen(s).wert !== null;
}
/* Nummerierung und Aufzählungszeichen vom Schritt abziehen */
function schrittPutzen(zeile) {
    return String(zeile)
        .replace(/^[-–—•*▢□·◦]\s*/, "")
        .replace(/^(schritt\s*)?\d+\s*[.):]\s*/i, "")
        .trim();
}
const REZEPT_STICHWORTE = [
    ["backen", /(kuchen|torte|keks|plätzchen|muffin|brot|gebäck|strudel|waffel|brownie)/i],
    ["getraenk", /(smoothie|saft|tee|kaffee|drink|shake|limonade|punsch|cocktail)/i],
    ["fruehstueck", /(müsli|porridge|frühstück|pancake|palatschinke|granola|overnight oats|rührei)/i],
    ["snack", /(riegel|snack|dip|aufstrich|cracker|energy ball)/i],
    ["beilage", /(salat|beilage|dressing|sauce|soße|püree)/i],
    ["mealprep", /(meal ?prep|vorkochen)/i],
];
/* Der eigentliche Umbau: Text rein, Rezept raus. */
function rezeptAusText(roh) {
    const text = String(roh || "").replace(/\r/g, "");
    const zeilen = text.split("\n").map((z) => z.trim());
    const gefuellt = zeilen.filter((z) => z);
    if (!gefuellt.length)
        return null;
    /* Titel: die erste Zeile, die kein Abschnittskopf und keine Zutat ist */
    let titel = "";
    for (const z of gefuellt) {
        if (RE_ZUTATEN_KOPF.test(z) || RE_SCHRITTE_KOPF.test(z) || KEINE_ZUTAT.test(z) || wirktWieZutat(z))
            continue;
        titel = z.replace(/\s*[-–|·]\s*(rezept|recipe).*$/i, "").slice(0, 80);
        break;
    }
    /* Portionen und Dauer stehen irgendwo, nicht an fester Stelle */
    let portionen = 0;
    /* Beide Schreibweisen: "für 4 Portionen" und "Portionen: 4" */
    const mP = text.match(/(?:für\s+)?(\d+)\s*(?:große[nr]?\s+|kleine[nr]?\s+)?(?:portion|portionen|personen|person)\b/i)
        || text.match(/(?:portionen|portion|personen|ergibt)\s*:?\s*(\d+)\b/i);
    if (mP)
        portionen = Number(mP[1]);
    /* Dauer: "Gesamtzeit" schlägt alles. Sonst Arbeits- und Backzeit
       zusammenzählen - bei einem Kuchen sind 15 Minuten Rühren ohne die
       Stunde im Ofen eine irreführende Angabe. Ruhezeit bleibt draußen,
       die geht über Nacht und würde die Zahl sprengen. */
    let dauer = 0;
    const mGesamt = text.match(/gesamtzeit\D{0,15}?(\d+)\s*(min|minuten|std|stunde|stunden|h)\b/i);
    if (mGesamt) {
        dauer = inMinuten(mGesamt[1], mGesamt[2]);
    }
    else {
        const re = /(?:zubereitungszeit|arbeitszeit|kochzeit|backzeit|garzeit)\D{0,15}?(\d+)\s*(min|minuten|std|stunde|stunden|h)\b/gi;
        let t;
        while ((t = re.exec(text)))
            dauer += inMinuten(t[1], t[2]);
    }
    if (!dauer) {
        const irgendeine = text.match(/(\d+)\s*(min|minuten)\b/i);
        if (irgendeine)
            dauer = inMinuten(irgendeine[1], irgendeine[2]);
    }
    /* Abschnitte suchen */
    const iZutaten = zeilen.findIndex((z) => z && RE_ZUTATEN_KOPF.test(z));
    const iSchritte = zeilen.findIndex((z, i) => z && RE_SCHRITTE_KOPF.test(z) && i > iZutaten);
    let zutatZeilen = [];
    let schrittZeilen = [];
    if (iZutaten > -1 && iSchritte > iZutaten) {
        zutatZeilen = zeilen.slice(iZutaten + 1, iSchritte);
        schrittZeilen = zeilen.slice(iSchritte + 1);
    }
    else if (iZutaten > -1) {
        /* Nur eine Zutaten-Überschrift: alles danach gilt als Zutat, bis
           zwei Zeilen hintereinander nicht mehr danach aussehen */
        const nach = zeilen.slice(iZutaten + 1);
        let daneben = 0;
        let schnitt = nach.length;
        for (let i = 0; i < nach.length; i++) {
            if (!nach[i])
                continue;
            if (wirktWieZutat(nach[i]))
                daneben = 0;
            else if (++daneben >= 2) {
                schnitt = Math.max(0, i - 1);
                break;
            }
        }
        zutatZeilen = nach.slice(0, schnitt);
        schrittZeilen = nach.slice(schnitt);
    }
    else {
        /* Gar keine Überschriften: Zeile für Zeile entscheiden */
        for (const z of gefuellt) {
            if (z === titel)
                continue;
            if (wirktWieZutat(z))
                zutatZeilen.push(z);
            else if (z.length > 25)
                schrittZeilen.push(z);
        }
    }
    const zutaten = [];
    for (const z of zutatZeilen) {
        if (!z || RE_SCHRITTE_KOPF.test(z))
            continue;
        const zu = zutatLesen(z);
        if (zu)
            zutaten.push(zu);
        if (zutaten.length >= 40)
            break;
    }
    let schritte = schrittZeilen
        .map(schrittPutzen)
        .filter((s) => s && s.length > 2 && !KEINE_ZUTAT.test(s) && !RE_SCHRITTE_KOPF.test(s));
    /* Fließtext in Sätze zerlegen. Viele Seiten schreiben die ganze
       Zubereitung als einen Absatz; ungeteilt stünde sie als ein
       einziger Schritt da und wäre beim Kochen unbrauchbar.
       Kam sie dagegen schon als Liste, bleiben die Zeilen so stehen -
       dann ist die Gliederung Absicht des Verfassers und nicht zu
       verbessern. Nur einzelne Ausreißer werden noch getrennt. */
    const inSaetze = (s) => (s.match(/[^.!?]+[.!?]+/g) || [s]).map((t) => t.trim()).filter((t) => t.length > 2);
    if (schritte.length === 1 && inSaetze(schritte[0]).length >= 3)
        schritte = inSaetze(schritte[0]);
    else
        schritte = schritte.reduce((raus, s) => {
            const saetze = inSaetze(s);
            return s.length > 200 && saetze.length > 1 ? raus.concat(saetze) : raus.concat([s]);
        }, []);
    schritte = schritte.slice(0, 30);
    let kategorie = "hauptgericht";
    const suchraum = titel + " " + text.slice(0, 400);
    for (const paar of REZEPT_STICHWORTE) {
        if (paar[1].test(suchraum)) {
            kategorie = paar[0];
            break;
        }
    }
    return {
        id: uid(),
        title: titel || "Ohne Titel",
        cat: RECIPE_CATS[kategorie] ? kategorie : "hauptgericht",
        portions: Math.max(1, Math.min(50, portionen || 2)),
        timeMin: Math.max(0, Math.min(600, dauer)),
        ingredients: zutaten,
        steps: schritte,
        kcal: "", kh: "", protein: "", fett: "",
        createdAt: Date.now(),
    };
}
/* ── Rezepte von Claude erzeugen ────────────────────────────
   Der Schlüssel liegt nur im Browser dieses Geräts, nie im Repository —
   das ist öffentlich. Gesendet wird ausschließlich der Kochwunsch, keine
   Termine, keine Namen, nichts aus dem Planer.
──────────────────────────────────────────────────────────── */
const AI_KEY = "planer:anthropic";
const AI_API = "https://api.anthropic.com/v1/messages";
const AI_MODEL = "claude-opus-5-5";
function aiKey() {
    try {
        return localStorage.getItem(AI_KEY) || "";
    }
    catch (e) {
        return "";
    }
}
function aiSetKey(v) {
    try {
        v ? localStorage.setItem(AI_KEY, v.trim()) : localStorage.removeItem(AI_KEY);
    }
    catch (e) { }
}
/* Antwortform. Nährwerte fehlen absichtlich: die rechnet die App aus der
   eigenen Tabelle, das bleibt konsistent mit allen anderen Rezepten. */
const REZEPT_SCHEMA = {
    type: "object",
    properties: {
        title: { type: "string" },
        cat: { type: "string", enum: RECIPE_CAT_KEYS },
        portions: { type: "integer" },
        timeMin: { type: "integer" },
        ingredients: {
            type: "array",
            items: {
                type: "object",
                properties: {
                    amount: { type: "number" },
                    unit: { type: "string", enum: UNITS },
                    name: { type: "string" },
                },
                required: ["amount", "unit", "name"],
                additionalProperties: false,
            },
        },
        steps: { type: "array", items: { type: "string" } },
    },
    required: ["title", "cat", "portions", "timeMin", "ingredients", "steps"],
    additionalProperties: false,
};
const AI_SYSTEM = "Du schreibst Kochrezepte für einen Studenten in Österreich. "
    + "Halte dich an alltagstaugliche Zutaten und knappe, klare Schritte. "
    + "Nenne Zutaten so schlicht wie möglich (\"Zwiebel\", nicht \"1 mittelgroße gelbe Zwiebel, fein gewürfelt\") — "
    + "das Zerkleinern gehört in den Zubereitungsschritt. "
    + "Mengen beziehen sich auf die angegebene Portionszahl. Antworte auf Deutsch.";
async function rezeptVonKi(wunsch) {
    const key = aiKey();
    if (!key)
        throw new Error("Kein Schlüssel hinterlegt");
    let res;
    try {
        res = await fetch(AI_API, {
            method: "POST",
            headers: {
                "content-type": "application/json",
                "x-api-key": key,
                "anthropic-version": "2023-06-01",
                /* Ohne diesen Kopf blockt der Browser die Anfrage (CORS) */
                "anthropic-dangerous-direct-browser-access": "true",
            },
            body: JSON.stringify({
                model: AI_MODEL,
                max_tokens: 8000,
                system: AI_SYSTEM,
                /* Ein Rezept ist keine schwere Denkaufgabe - mittlerer Aufwand
                   reicht und hält die Kosten niedrig */
                output_config: {
                    effort: "medium",
                    format: { type: "json_schema", schema: REZEPT_SCHEMA },
                },
                messages: [{ role: "user", content: String(wunsch || "").slice(0, 2000) }],
            }),
        });
    }
    catch (e) {
        throw new Error("Keine Verbindung zu Claude — Internet?");
    }
    if (res.status === 401)
        throw new Error("Schlüssel wird nicht angenommen — stimmt er noch?");
    if (res.status === 429)
        throw new Error("Zu viele Anfragen — kurz warten");
    if (!res.ok) {
        let text = "";
        try {
            const j = await res.json();
            text = (j && j.error && j.error.message) || "";
        }
        catch (e) { }
        throw new Error("Claude " + res.status + (text ? ": " + text.slice(0, 120) : ""));
    }
    const data = await res.json();
    if (data.stop_reason === "refusal")
        throw new Error("Claude hat die Anfrage abgelehnt");
    if (data.stop_reason === "max_tokens")
        throw new Error("Antwort wurde abgeschnitten — bitte kürzer fragen");
    /* Das Rezept steht als JSON-Text im ersten Textblock */
    const block = (data.content || []).find((b) => b.type === "text");
    if (!block)
        throw new Error("Leere Antwort von Claude");
    let roh;
    try {
        roh = JSON.parse(block.text);
    }
    catch (e) {
        throw new Error("Antwort war kein gültiges Rezept");
    }
    return {
        id: uid(),
        title: String(roh.title || "Ohne Titel"),
        cat: RECIPE_CATS[roh.cat] ? roh.cat : "hauptgericht",
        portions: Math.max(1, Math.min(50, Number(roh.portions) || 2)),
        timeMin: Math.max(0, Math.min(600, Number(roh.timeMin) || 30)),
        ingredients: (roh.ingredients || []).slice(0, 40).map((z) => ({
            id: uid(),
            amount: z.amount === null || z.amount === undefined ? "" : String(z.amount).replace(".", ","),
            unit: UNITS.indexOf(z.unit) >= 0 ? z.unit : "g",
            name: String(z.name || ""),
        })),
        steps: (roh.steps || []).slice(0, 30).map((s) => String(s)),
        kcal: "", kh: "", protein: "", fett: "",
        createdAt: Date.now(),
    };
}
/* ── Postfach ───────────────────────────────────────────────
   Ein Skript im eigenen Google-Konto sieht nach und meldet an den
   eigenen Cloudflare-Dienst; die App holt es von dort. Der Umweg ist
   nötig, weil der Gmail-Zugriff für fremde Apps eine Prüfung samt
   jährlichem Sicherheitsaudit verlangt - ein eigenes Skript im eigenen
   Konto nicht.

   Der Schlüssel liegt im Gerätespeicher und nicht in config.js: Die
   liegt in einem öffentlichen Repo, und mit dem Schlüssel könnte jeder
   die Betreffzeilen mitlesen. */
const POST_KEY = "planer:postfach";
const postfachSchluessel = () => {
    try {
        return localStorage.getItem(POST_KEY) || "";
    }
    catch (e) {
        return "";
    }
};
const postfachSchluesselSetzen = (v) => {
    try {
        v ? localStorage.setItem(POST_KEY, v.trim()) : localStorage.removeItem(POST_KEY);
    }
    catch (e) { }
};
const postfachMoeglich = () => !!(PUSH_DIENST && postfachSchluessel());
/* Was die App schon gesehen hat - bewusst nur lokal, nicht im
   abgeglichenen Stand: Was auf dem Handy gelesen ist, muss auf dem
   Tablet nicht auch als gelesen gelten. */
const POST_GESEHEN = "planer:postfachGesehen";
const postfachGesehen = () => {
    try {
        return Number(localStorage.getItem(POST_GESEHEN) || 0);
    }
    catch (e) {
        return 0;
    }
};
const postfachGesehenSetzen = (t) => {
    try {
        localStorage.setItem(POST_GESEHEN, String(t));
    }
    catch (e) { }
};
async function postfachHolen() {
    if (!postfachMoeglich())
        return [];
    const url = PUSH_DIENST.replace(/\/$/, "") + "/mail/liste?schluessel="
        + encodeURIComponent(postfachSchluessel());
    const a = await fetch(url);
    if (a.status === 403)
        throw new Error("Postfach-Schlüssel wird nicht angenommen");
    if (!a.ok)
        throw new Error("Postfach nicht erreichbar (" + a.status + ")");
    const d = await a.json();
    return Array.isArray(d.mails) ? d.mails : [];
}
/* ── Schach: Taktikaufgaben ─────────────────────────────────
   Die Aufgaben liegen in aufgaben.js, ausgewählt aus der offenen
   Lichess-Aufgabendatenbank (CC0). Nicht über das Netz geholt, und das
   aus einem handfesten Grund: Die offene Schnittstelle von Lichess gibt
   ohne Anmeldung nur Aufgaben mit Wertung 1600 bis 2500 her. Das ist
   für einen Anfänger unlösbar, also nutzlos. Hier liegen 4000 Aufgaben
   von Wertung 400 bis 1599 bereit, und die App sucht die passende zu
   deiner eigenen Wertung aus. Nebenbei läuft so alles offline.

   Zum Format, weil es leicht misszuverstehen ist: Die gespeicherte
   Stellung enthält den letzten Zug des Gegners bereits. Wer in ihr am
   Zug ist, ist der Löser. Jede Aufgabe wurde beim Erzeugen mit chess.js
   nachgerechnet - Stellung gültig, alle Lösungszüge regelkonform.

   Die Regeln rechnet chess.js. Rochade, en passant und Fesselungen
   selbst zu schreiben wäre viel Code und viel Risiko. */

/* Die Figuren. Echte Zeichnungen statt Schriftzeichen - Unicode-Figuren
   sind je nach Gerät unterschiedlich breit, dünn und oft kaum vom
   Untergrund zu unterscheiden.

   Herkunft: Colin M. L. Burnett, über Wikimedia Commons, CC BY-SA 3.0.
   Geändert wurden nur die beiden Farbwerte: statt reinweiß und
   reinschwarz die wärmeren Töne der App. Diese Bearbeitung steht unter
   derselben Lizenz. */
const FIGUREN_SVG = {
    K: '<g fill="none" fill-rule="evenodd" stroke="#1F211D" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"> <path stroke-linejoin="miter" d="M22.5 11.63V6M20 8h5"/> <path fill="#F4F1E8" stroke-linecap="butt" stroke-linejoin="miter" d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5"/> <path fill="#F4F1E8" d="M12.5 37c5.5 3.5 14.5 3.5 20 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-2.5-7.5-12-10.5-16-4-3 6 6 10.5 6 10.5v7"/> <path d="M12.5 30c5.5-3 14.5-3 20 0m-20 3.5c5.5-3 14.5-3 20 0m-20 3.5c5.5-3 14.5-3 20 0"/> </g>',
    Q: '<g style="fill:#F4F1E8;stroke:#1F211D;stroke-width:1.5;stroke-linejoin:round"> <path d="M 9,26 C 17.5,24.5 30,24.5 36,26 L 38.5,13.5 L 31,25 L 30.7,10.9 L 25.5,24.5 L 22.5,10 L 19.5,24.5 L 14.3,10.9 L 14,25 L 6.5,13.5 L 9,26 z"/> <path d="M 9,26 C 9,28 10.5,28 11.5,30 C 12.5,31.5 12.5,31 12,33.5 C 10.5,34.5 11,36 11,36 C 9.5,37.5 11,38.5 11,38.5 C 17.5,39.5 27.5,39.5 34,38.5 C 34,38.5 35.5,37.5 34,36 C 34,36 34.5,34.5 33,33.5 C 32.5,31 32.5,31.5 33.5,30 C 34.5,28 36,28 36,26 C 27.5,24.5 17.5,24.5 9,26 z"/> <path d="M 11.5,30 C 15,29 30,29 33.5,30" style="fill:none"/> <path d="M 12,33.5 C 18,32.5 27,32.5 33,33.5" style="fill:none"/> <circle cx="6" cy="12" r="2" /> <circle cx="14" cy="9" r="2" /> <circle cx="22.5" cy="8" r="2" /> <circle cx="31" cy="9" r="2" /> <circle cx="39" cy="12" r="2" /> </g>',
    R: '<g style="opacity:1; fill:#F4F1E8; fill-opacity:1; fill-rule:evenodd; stroke:#1F211D; stroke-width:1.5; stroke-linecap:round;stroke-linejoin:round;stroke-miterlimit:4; stroke-dasharray:none; stroke-opacity:1;" transform="translate(0,0.3)"> <path d="M 9,39 L 36,39 L 36,36 L 9,36 L 9,39 z " style="stroke-linecap:butt;" /> <path d="M 12,36 L 12,32 L 33,32 L 33,36 L 12,36 z " style="stroke-linecap:butt;" /> <path d="M 11,14 L 11,9 L 15,9 L 15,11 L 20,11 L 20,9 L 25,9 L 25,11 L 30,11 L 30,9 L 34,9 L 34,14" style="stroke-linecap:butt;" /> <path d="M 34,14 L 31,17 L 14,17 L 11,14" /> <path d="M 31,17 L 31,29.5 L 14,29.5 L 14,17" style="stroke-linecap:butt; stroke-linejoin:miter;" /> <path d="M 31,29.5 L 32.5,32 L 12.5,32 L 14,29.5" /> <path d="M 11,14 L 34,14" style="fill:none; stroke:#1F211D; stroke-linejoin:miter;" /> </g>',
    B: '<g style="opacity:1; fill:none; fill-rule:evenodd; fill-opacity:1; stroke:#1F211D; stroke-width:1.5; stroke-linecap:round; stroke-linejoin:round; stroke-miterlimit:4; stroke-dasharray:none; stroke-opacity:1;" transform="translate(0,0.6)"> <g style="fill:#F4F1E8; stroke:#1F211D; stroke-linecap:butt;"> <path d="M 9,36 C 12.39,35.03 19.11,36.43 22.5,34 C 25.89,36.43 32.61,35.03 36,36 C 36,36 37.65,36.54 39,38 C 38.32,38.97 37.35,38.99 36,38.5 C 32.61,37.53 25.89,38.96 22.5,37.5 C 19.11,38.96 12.39,37.53 9,38.5 C 7.65,38.99 6.68,38.97 6,38 C 7.35,36.54 9,36 9,36 z"/> <path d="M 15,32 C 17.5,34.5 27.5,34.5 30,32 C 30.5,30.5 30,30 30,30 C 30,27.5 27.5,26 27.5,26 C 33,24.5 33.5,14.5 22.5,10.5 C 11.5,14.5 12,24.5 17.5,26 C 17.5,26 15,27.5 15,30 C 15,30 14.5,30.5 15,32 z"/> <path d="M 25 8 A 2.5 2.5 0 1 1 20,8 A 2.5 2.5 0 1 1 25 8 z"/> </g> <path d="M 17.5,26 L 27.5,26 M 15,30 L 30,30 M 22.5,15.5 L 22.5,20.5 M 20,18 L 25,18" style="fill:none; stroke:#1F211D; stroke-linejoin:miter;"/> </g>',
    N: '<g style="opacity:1; fill:none; fill-opacity:1; fill-rule:evenodd; stroke:#1F211D; stroke-width:1.5; stroke-linecap:round;stroke-linejoin:round;stroke-miterlimit:4; stroke-dasharray:none; stroke-opacity:1;" transform="translate(0,0.3)"> <path d="M 22,10 C 32.5,11 38.5,18 38,39 L 15,39 C 15,30 25,32.5 23,18" style="fill:#F4F1E8; stroke:#1F211D;" /> <path d="M 24,18 C 24.38,20.91 18.45,25.37 16,27 C 13,29 13.18,31.34 11,31 C 9.958,30.06 12.41,27.96 11,28 C 10,28 11.19,29.23 10,30 C 9,30 5.997,31 6,26 C 6,24 12,14 12,14 C 12,14 13.89,12.1 14,10.5 C 13.27,9.506 13.5,8.5 13.5,7.5 C 14.5,6.5 16.5,10 16.5,10 L 18.5,10 C 18.5,10 19.28,8.008 21,7 C 22,7 22,10 22,10" style="fill:#F4F1E8; stroke:#1F211D;" /> <path d="M 9.5 25.5 A 0.5 0.5 0 1 1 8.5,25.5 A 0.5 0.5 0 1 1 9.5 25.5 z" style="fill:#1F211D; stroke:#1F211D;" /> <path d="M 15 15.5 A 0.5 1.5 0 1 1 14,15.5 A 0.5 1.5 0 1 1 15 15.5 z" transform="matrix(0.866,0.5,-0.5,0.866,9.693,-5.173)" style="fill:#1F211D; stroke:#1F211D;" /> </g>',
    P: '<path d="m 22.5,9 c -2.21,0 -4,1.79 -4,4 0,0.89 0.29,1.71 0.78,2.38 C 17.33,16.5 16,18.59 16,21 c 0,2.03 0.94,3.84 2.41,5.03 C 15.41,27.09 11,31.58 11,39.5 H 34 C 34,31.58 29.59,27.09 26.59,26.03 28.06,24.84 29,23.03 29,21 29,18.59 27.67,16.5 25.72,15.38 26.21,14.71 26.5,13.89 26.5,13 c 0,-2.21 -1.79,-4 -4,-4 z" style="opacity:1; fill:#F4F1E8; fill-opacity:1; fill-rule:nonzero; stroke:#1F211D; stroke-width:1.5; stroke-linecap:round; stroke-linejoin:miter; stroke-miterlimit:4; stroke-dasharray:none; stroke-opacity:1;"/>',
    k: '<g style="fill:none; fill-opacity:1; fill-rule:evenodd; stroke:#1F211D; stroke-width:1.5; stroke-linecap:round;stroke-linejoin:round;stroke-miterlimit:4; stroke-dasharray:none; stroke-opacity:1;"> <path d="M 22.5,11.63 L 22.5,6" style="fill:none; stroke:#1F211D; stroke-linejoin:miter;" id="path6570"/> <path d="M 22.5,25 C 22.5,25 27,17.5 25.5,14.5 C 25.5,14.5 24.5,12 22.5,12 C 20.5,12 19.5,14.5 19.5,14.5 C 18,17.5 22.5,25 22.5,25" style="fill:#1F211D;fill-opacity:1; stroke-linecap:butt; stroke-linejoin:miter;"/> <path d="M 12.5,37 C 18,40.5 27,40.5 32.5,37 L 32.5,30 C 32.5,30 41.5,25.5 38.5,19.5 C 34.5,13 25,16 22.5,23.5 L 22.5,27 L 22.5,23.5 C 20,16 10.5,13 6.5,19.5 C 3.5,25.5 12.5,30 12.5,30 L 12.5,37" style="fill:#1F211D; stroke:#1F211D;"/> <path d="M 20,8 L 25,8" style="fill:none; stroke:#1F211D; stroke-linejoin:miter;"/> <path d="M 32,29.5 C 32,29.5 40.5,25.5 38.03,19.85 C 34.15,14 25,18 22.5,24.5 L 22.5,26.6 L 22.5,24.5 C 20,18 10.85,14 6.97,19.85 C 4.5,25.5 13,29.5 13,29.5" style="fill:none; stroke:#F4F1E8;"/> <path d="M 12.5,30 C 18,27 27,27 32.5,30 M 12.5,33.5 C 18,30.5 27,30.5 32.5,33.5 M 12.5,37 C 18,34 27,34 32.5,37" style="fill:none; stroke:#F4F1E8;"/> </g>',
    q: '<g style="fill:#1F211D;stroke:#1F211D;stroke-width:1.5; stroke-linecap:round;stroke-linejoin:round"> <path d="M 9,26 C 17.5,24.5 30,24.5 36,26 L 38.5,13.5 L 31,25 L 30.7,10.9 L 25.5,24.5 L 22.5,10 L 19.5,24.5 L 14.3,10.9 L 14,25 L 6.5,13.5 L 9,26 z" style="stroke-linecap:butt;fill:#1F211D" /> <path d="m 9,26 c 0,2 1.5,2 2.5,4 1,1.5 1,1 0.5,3.5 -1.5,1 -1,2.5 -1,2.5 -1.5,1.5 0,2.5 0,2.5 6.5,1 16.5,1 23,0 0,0 1.5,-1 0,-2.5 0,0 0.5,-1.5 -1,-2.5 -0.5,-2.5 -0.5,-2 0.5,-3.5 1,-2 2.5,-2 2.5,-4 -8.5,-1.5 -18.5,-1.5 -27,0 z" /> <path d="M 11.5,30 C 15,29 30,29 33.5,30" /> <path d="m 12,33.5 c 6,-1 15,-1 21,0" /> <circle cx="6" cy="12" r="2" /> <circle cx="14" cy="9" r="2" /> <circle cx="22.5" cy="8" r="2" /> <circle cx="31" cy="9" r="2" /> <circle cx="39" cy="12" r="2" /> <path d="M 11,38.5 A 35,35 1 0 0 34,38.5" style="fill:none; stroke:#1F211D;stroke-linecap:butt;" /> <g style="fill:none; stroke:#F4F1E8;"> <path d="M 11,29 A 35,35 1 0 1 34,29" /> <path d="M 12.5,31.5 L 32.5,31.5" /> <path d="M 11.5,34.5 A 35,35 1 0 0 33.5,34.5" /> <path d="M 10.5,37.5 A 35,35 1 0 0 34.5,37.5" /> </g> </g>',
    r: '<g style="opacity:1; fill:#1F211D; fill-opacity:1; fill-rule:evenodd; stroke:#1F211D; stroke-width:1.5; stroke-linecap:round;stroke-linejoin:round;stroke-miterlimit:4; stroke-dasharray:none; stroke-opacity:1;" transform="translate(0,0.3)"> <path d="M 9,39 L 36,39 L 36,36 L 9,36 L 9,39 z " style="stroke-linecap:butt;" /> <path d="M 12.5,32 L 14,29.5 L 31,29.5 L 32.5,32 L 12.5,32 z " style="stroke-linecap:butt;" /> <path d="M 12,36 L 12,32 L 33,32 L 33,36 L 12,36 z " style="stroke-linecap:butt;" /> <path d="M 14,29.5 L 14,16.5 L 31,16.5 L 31,29.5 L 14,29.5 z " style="stroke-linecap:butt;stroke-linejoin:miter;" /> <path d="M 14,16.5 L 11,14 L 34,14 L 31,16.5 L 14,16.5 z " style="stroke-linecap:butt;" /> <path d="M 11,14 L 11,9 L 15,9 L 15,11 L 20,11 L 20,9 L 25,9 L 25,11 L 30,11 L 30,9 L 34,9 L 34,14 L 11,14 z " style="stroke-linecap:butt;" /> <path d="M 12,35.5 L 33,35.5 L 33,35.5" style="fill:none; stroke:#F4F1E8; stroke-width:1; stroke-linejoin:miter;" /> <path d="M 13,31.5 L 32,31.5" style="fill:none; stroke:#F4F1E8; stroke-width:1; stroke-linejoin:miter;" /> <path d="M 14,29.5 L 31,29.5" style="fill:none; stroke:#F4F1E8; stroke-width:1; stroke-linejoin:miter;" /> <path d="M 14,16.5 L 31,16.5" style="fill:none; stroke:#F4F1E8; stroke-width:1; stroke-linejoin:miter;" /> <path d="M 11,14 L 34,14" style="fill:none; stroke:#F4F1E8; stroke-width:1; stroke-linejoin:miter;" /> </g>',
    b: '<g style="opacity:1; fill:none; fill-rule:evenodd; fill-opacity:1; stroke:#1F211D; stroke-width:1.5; stroke-linecap:round; stroke-linejoin:round; stroke-miterlimit:4; stroke-dasharray:none; stroke-opacity:1;" transform="translate(0,0.6)"> <g style="fill:#1F211D; stroke:#1F211D; stroke-linecap:butt;"> <path d="M 9,36 C 12.39,35.03 19.11,36.43 22.5,34 C 25.89,36.43 32.61,35.03 36,36 C 36,36 37.65,36.54 39,38 C 38.32,38.97 37.35,38.99 36,38.5 C 32.61,37.53 25.89,38.96 22.5,37.5 C 19.11,38.96 12.39,37.53 9,38.5 C 7.65,38.99 6.68,38.97 6,38 C 7.35,36.54 9,36 9,36 z"/> <path d="M 15,32 C 17.5,34.5 27.5,34.5 30,32 C 30.5,30.5 30,30 30,30 C 30,27.5 27.5,26 27.5,26 C 33,24.5 33.5,14.5 22.5,10.5 C 11.5,14.5 12,24.5 17.5,26 C 17.5,26 15,27.5 15,30 C 15,30 14.5,30.5 15,32 z"/> <path d="M 25 8 A 2.5 2.5 0 1 1 20,8 A 2.5 2.5 0 1 1 25 8 z"/> </g> <path d="M 17.5,26 L 27.5,26 M 15,30 L 30,30 M 22.5,15.5 L 22.5,20.5 M 20,18 L 25,18" style="fill:none; stroke:#F4F1E8; stroke-linejoin:miter;"/> </g>',
    n: '<g style="opacity:1; fill:none; fill-opacity:1; fill-rule:evenodd; stroke:#1F211D; stroke-width:1.5; stroke-linecap:round;stroke-linejoin:round;stroke-miterlimit:4; stroke-dasharray:none; stroke-opacity:1;" transform="translate(0,0.3)"> <path d="M 22,10 C 32.5,11 38.5,18 38,39 L 15,39 C 15,30 25,32.5 23,18" style="fill:#1F211D; stroke:#1F211D;" /> <path d="M 24,18 C 24.38,20.91 18.45,25.37 16,27 C 13,29 13.18,31.34 11,31 C 9.958,30.06 12.41,27.96 11,28 C 10,28 11.19,29.23 10,30 C 9,30 5.997,31 6,26 C 6,24 12,14 12,14 C 12,14 13.89,12.1 14,10.5 C 13.27,9.506 13.5,8.5 13.5,7.5 C 14.5,6.5 16.5,10 16.5,10 L 18.5,10 C 18.5,10 19.28,8.008 21,7 C 22,7 22,10 22,10" style="fill:#1F211D; stroke:#1F211D;" /> <path d="M 9.5 25.5 A 0.5 0.5 0 1 1 8.5,25.5 A 0.5 0.5 0 1 1 9.5 25.5 z" style="fill:#F4F1E8; stroke:#F4F1E8;" /> <path d="M 15 15.5 A 0.5 1.5 0 1 1 14,15.5 A 0.5 1.5 0 1 1 15 15.5 z" transform="matrix(0.866,0.5,-0.5,0.866,9.693,-5.173)" style="fill:#F4F1E8; stroke:#F4F1E8;" /> <path d="M 24.55,10.4 L 24.1,11.85 L 24.6,12 C 27.75,13 30.25,14.49 32.5,18.75 C 34.75,23.01 35.75,29.06 35.25,39 L 35.2,39.5 L 37.45,39.5 L 37.5,39 C 38,28.94 36.62,22.15 34.25,17.66 C 31.88,13.17 28.46,11.02 25.06,10.5 L 24.55,10.4 z " style="fill:#F4F1E8; stroke:none;" /> </g>',
    p: '<path d="m 22.5,9 c -2.21,0 -4,1.79 -4,4 0,0.89 0.29,1.71 0.78,2.38 C 17.33,16.5 16,18.59 16,21 c 0,2.03 0.94,3.84 2.41,5.03 C 15.41,27.09 11,31.58 11,39.5 H 34 C 34,31.58 29.59,27.09 26.59,26.03 28.06,24.84 29,23.03 29,21 29,18.59 27.67,16.5 25.72,15.38 26.21,14.71 26.5,13.89 26.5,13 c 0,-2.21 -1.79,-4 -4,-4 z" style="opacity:1; fill:#1F211D; fill-opacity:1; fill-rule:nonzero; stroke:#1F211D; stroke-width:1.5; stroke-linecap:round; stroke-linejoin:miter; stroke-miterlimit:4; stroke-dasharray:none; stroke-opacity:1;"/>',
};
const LINIEN = ["a", "b", "c", "d", "e", "f", "g", "h"];

/* Brettfarben. Bewusst in beiden Erscheinungsbildern gleich: Ein Brett
   ist ein Gegenstand, kein Teil der Oberfläche. Im dunklen Modus war es
   vorher grau auf grau und die schwarzen Figuren verschwanden fast. */
const BRETT_HELL = "#E9E3D2";
const BRETT_DUNKEL = "#79906F";
const BRETT_RAND = "#2A2E2A";
const MARKE = "232, 183, 74";    /* letzter Zug, gewähltes Feld */
const HINWEIS = "28, 40, 30";    /* Punkte und Ringe für mögliche Züge */

const SCHACH_START = 700;        /* Anfangswertung, grob Anfängerniveau */
const SCHACH_MIN = 400, SCHACH_MAX = 1599;
const SCHACH_LEER = {
    wertung: SCHACH_START, geloest: 0, versucht: 0,
    serie: 0, besteSerie: 0, erledigt: [], zuletzt: null, fassung: 0,
    botStufe: "normal",
    analyseStufe: "schnell",
    ton: true,
};

/* Gelöste Aufgaben merkt sich die App als Platznummer in der Liste.
   Wird der Aufgabensatz ausgetauscht, zeigen diese Nummern plötzlich
   auf ganz andere Stellungen - dann müssen sie weg. Wertung, Serien
   und Zähler bleiben: die sind verdient. */
function schachStandAngleichen(alt) {
    const s = { ...SCHACH_LEER, ...(alt || {}) };
    const jetzt = (typeof window !== "undefined" && window.AUFGABEN_FASSUNG) || 1;
    if (s.fassung === jetzt)
        return s;
    return { ...s, erledigt: [], fassung: jetzt };
}

/* Die Aufgabenliste wird einmal zerlegt und dann behalten - 4000 Zeilen
   bei jedem Bild neu zu zerlegen wäre Verschwendung. */
let AUFGABEN_LISTE = null;
function aufgabenListe() {
    if (AUFGABEN_LISTE)
        return AUFGABEN_LISTE;
    const roh = (typeof window !== "undefined" && window.AUFGABEN) || "";
    const aus = [];
    for (const zeile of roh.split("\n")) {
        if (!zeile)
            continue;
        const t = zeile.split("|");
        if (t.length < 4)
            continue;
        aus.push({
            fen: t[0],
            loesung: t[1].split(" "),
            wertung: +t[2],
            themen: t[3] ? t[3].split(",").map(Number) : [],
        });
    }
    /* Die eigenen Aufgaben kommen HINTEN dran. Sie vorne einzufügen
       würde alle Platznummern verschieben, und die App merkt sich
       Gelöstes als Platznummer - Jonathans Fortschritt zeigte danach
       auf völlig andere Stellungen. */
    const eigen = (typeof window !== "undefined" && window.EIGENE_AUFGABEN) || "";
    for (const zeile of eigen.split("\n")) {
        if (!zeile)
            continue;
        const t = zeile.split("|");
        if (t.length < 6)
            continue;
        aus.push({
            fen: t[0],
            loesung: t[1].split(" "),
            wertung: +t[2],
            themen: [],
            eigen: true,
            art: t[3],
            datum: t[4],
            adresse: t[5],
        });
    }
    AUFGABEN_LISTE = aus;
    return aus;
}

const schachMoeglich = () => typeof Chess === "function" && aufgabenListe().length > 0;

/* Eine Aufgabe nahe der eigenen Wertung, die noch nicht gelöst wurde.
   Die Spanne wächst, falls in der Nähe nichts Offenes mehr liegt. */
function aufgabeFertig(alle, nr) {
    const a = alle[nr];
    return { nr: nr, fen: a.fen, loesung: a.loesung, wertung: a.wertung,
        themen: a.themen, eigen: !!a.eigen, art: a.art, datum: a.datum, adresse: a.adresse };
}

/* Aus den fremden Aufgaben eine nahe der eigenen Wertung, aus den
   eigenen irgendeine offene - bei denen zählt nicht die Schwierigkeit,
   sondern dass es die eigene Partie war. */
function aufgabeAusTopf(alle, weg, wertung, eigene) {
    const spannen = eigene ? [99999] : [110, 200, 320, 500, 99999];
    for (const spanne of spannen) {
        const topf = [];
        for (let i = 0; i < alle.length; i++) {
            if (weg.has(i) || !!alle[i].eigen !== eigene)
                continue;
            if (Math.abs(alle[i].wertung - wertung) <= spanne)
                topf.push(i);
        }
        if (topf.length)
            return aufgabeFertig(alle, topf[Math.floor(Math.random() * topf.length)]);
    }
    return null;
}

/* Jede vierte Aufgabe kommt aus einer eigenen Partie, solange dort noch
   offene liegen. Bewusst eingestreut und nicht dem Zufall überlassen -
   an eigenen Fehlern lernt man am meisten, und wer sie dem Zufall
   überlässt, sieht sie neben 4000 fremden so gut wie nie. */
function aufgabeWaehlen(wertung, erledigt, versucht) {
    const alle = aufgabenListe();
    if (!alle.length)
        return null;
    const weg = new Set(erledigt || []);
    const eigeneDran = ((versucht || 0) % 4) === 3;
    for (const eigene of (eigeneDran ? [true, false] : [false, true])) {
        const treffer = aufgabeAusTopf(alle, weg, wertung, eigene);
        if (treffer)
            return treffer;
    }
    return null;   /* alles gelöst - dann fängt die App von vorne an */
}

/* Wertung wie eine Elo-Zahl: Eine schwere Aufgabe bringt viel, eine
   leichte wenig, und ein Fehlschlag kostet entsprechend. So pendelt
   sich die Schwierigkeit von selbst auf dein Niveau ein. */
function wertungNeu(spieler, aufgabe, gewonnen) {
    const erwartet = 1 / (1 + Math.pow(10, (aufgabe - spieler) / 400));
    const neu = Math.round(spieler + 24 * ((gewonnen ? 1 : 0) - erwartet));
    return Math.max(SCHACH_MIN, Math.min(SCHACH_MAX, neu));
}

/* Ein Zug in der Schreibweise der Aufgaben: "e2e4", bei Umwandlung
   "e7e8q". Genau so vergleichen wir, was gespielt wurde. */
function zugAlsText(zug) {
    return zug.from + zug.to + (zug.promotion ? zug.promotion : "");
}

/* Figuren mit eigener Nummer, damit dieselbe Figur beim Ziehen auch
   dieselbe bleibt. Nur so kann sie über das Brett gleiten statt an der
   einen Stelle zu verschwinden und an der anderen aufzutauchen. */
function figurenAusFen(fen) {
    const s = new Chess(fen);
    const brett = s.board();
    const aus = [];
    let n = 0;
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const f = brett[r][c];
            if (!f)
                continue;
            aus.push({
                id: "f" + (n++),
                art: f.color === "w" ? f.type.toUpperCase() : f.type,
                feld: LINIEN[c] + (8 - r),
                weg: false,
            });
        }
    }
    return aus;
}

/* Die Figurenliste einem Zug nachführen. Geschlagene Figuren bleiben
   kurz als "weg" stehen und blenden aus, statt zu springen. */
function figurenNachZug(figuren, zug) {
    const aus = figuren.map((f) => ({ ...f }));
    const bei = (feld) => aus.find((f) => !f.weg && f.feld === feld);
    if (zug.captured) {
        /* En passant: der geschlagene Bauer steht nicht auf dem Zielfeld */
        const opfer = zug.flags.indexOf("e") > -1
            ? bei(zug.to[0] + (zug.color === "w" ? "5" : "4"))
            : bei(zug.to);
        if (opfer)
            opfer.weg = true;
    }
    const zieher = bei(zug.from);
    if (zieher) {
        zieher.feld = zug.to;
        if (zug.promotion)
            zieher.art = zug.color === "w" ? zug.promotion.toUpperCase() : zug.promotion;
    }
    if (zug.flags.indexOf("k") > -1 || zug.flags.indexOf("q") > -1) {
        const reihe = zug.color === "w" ? "1" : "8";
        const kurz = zug.flags.indexOf("k") > -1;
        const turm = bei((kurz ? "h" : "a") + reihe);
        if (turm)
            turm.feld = (kurz ? "f" : "d") + reihe;
    }
    return aus;
}

/* Feld des Königs, der im Schach steht - sonst leer */
function schachFeldVon(spiel) {
    if (!spiel || !spiel.in_check())
        return null;
    const wer = spiel.turn();
    const brett = spiel.board();
    for (let r = 0; r < 8; r++)
        for (let c = 0; c < 8; c++) {
            const f = brett[r][c];
            if (f && f.type === "k" && f.color === wer)
                return LINIEN[c] + (8 - r);
        }
    return null;
}

/* Themen lesbar machen - die englischen Schlagworte sagen wenig */
const THEMA_NAMEN = {
    mateIn1: "Matt in 1", mateIn2: "Matt in 2", mateIn3: "Matt in 3",
    mateIn4: "Matt in 4", mateIn5: "Matt in 5",
    collinearMove: "Zug auf einer Linie",
    backRankMate: "Grundreihenmatt", smotheredMate: "Ersticktes Matt",
    anastasiaMate: "Anastasia-Matt", arabianMate: "Arabisches Matt",
    bodenMate: "Bodens Matt", operaMate: "Opernmatt",
    pillsburysMate: "Pillsbury-Matt", morphysMate: "Morphys Matt",
    vukovicMate: "Vuković-Matt", balestraMate: "Balestra-Matt",
    dovetailMate: "Schwalbenschwanz-Matt", swallowstailMate: "Schwalbenschwanz-Matt",
    doubleBishopMate: "Matt mit zwei Läufern", epauletteMate: "Epaulettenmatt",
    hookMate: "Hakenmatt", cornerMate: "Eckmatt", killBoxMate: "Käfigmatt",
    triangleMate: "Dreiecksmatt", blindSwineMate: "Matt der blinden Schweine",
    fork: "Gabel", pin: "Fesselung", skewer: "Spieß",
    discoveredAttack: "Abzugsangriff", discoveredCheck: "Abzugsschach",
    doubleCheck: "Doppelschach", xRayAttack: "Röntgenangriff",
    sacrifice: "Opfer", deflection: "Ablenkung", attraction: "Hinlenkung",
    clearance: "Räumung", interference: "Unterbrechung",
    intermezzo: "Zwischenzug", capturingDefender: "Verteidiger schlagen",
    hangingPiece: "Figur steht ein", trappedPiece: "Figur gefangen",
    promotion: "Umwandlung", underPromotion: "Unterverwandlung",
    advancedPawn: "Weit vorgerückter Bauer", enPassant: "En passant",
    castling: "Rochade", zugzwang: "Zugzwang", quietMove: "Stiller Zug",
    defensiveMove: "Verteidigung", exposedKing: "Offener König",
    kingsideAttack: "Königsangriff", queensideAttack: "Angriff am Damenflügel",
    attackingF2F7: "Angriff auf f2/f7",
    endgame: "Endspiel", rookEndgame: "Turmendspiel",
    pawnEndgame: "Bauernendspiel", queenEndgame: "Damenendspiel",
    bishopEndgame: "Läuferendspiel", knightEndgame: "Springerendspiel",
    queenRookEndgame: "Damen- und Turmendspiel",
};

/* Welcher Klang gehört zu einem Zug? Reihenfolge wie bei chess.com:
   Rochade und Umwandlung haben ihren eigenen Klang, ein Schachgebot
   schlägt das Schlagen - man soll hören, dass der König bedroht ist,
   auch wenn dabei etwas geschlagen wurde. */
function klangFuerZug(zug, danach) {
    if (!zug)
        return "zug";
    const flaggen = zug.flags || "";
    if (flaggen.indexOf("k") > -1 || flaggen.indexOf("q") > -1)
        return "rochade";
    if (zug.promotion)
        return "umwandlung";
    if (danach && danach.in_check && danach.in_check())
        return "schach";
    if (zug.captured)
        return "schlag";
    return "zug";
}

/* Mitte eines Feldes, gemessen in Feldbreiten (0 bis 8). So kann die
   Pfeilebene in einem viewBox="0 0 8 8" zeichnen und muss von der
   tatsächlichen Brettgröße nichts wissen. Dreht sich das Brett, dreht
   sich die Rechnung mit - dieselbe Stelle, an der es schon beim Ziehen
   leicht falsch herum wäre. */
function feldMitte(feld, unten) {
    const datei = LINIEN.indexOf(String(feld || "")[0]);
    const reihe = Number(String(feld || "")[1]);
    if (datei < 0 || !(reihe >= 1 && reihe <= 8))
        return null;
    const spalte = unten === "w" ? datei : 7 - datei;
    const zeile = unten === "w" ? 8 - reihe : reihe - 1;
    return { x: spalte + 0.5, y: zeile + 0.5 };
}

/* Welches Feld liegt unter diesem Punkt? Beim Ziehen entscheidet das
   darüber, wo die Figur landet. Bei gedrehtem Brett ist die Rechnung
   leicht falsch herum - deshalb steht sie hier für sich und wird
   geprüft, statt mitten im Brett versteckt zu sein. */
function feldAusPunkt(rechteck, x, y, unten) {
    if (!rechteck || !rechteck.width || !rechteck.height)
        return null;
    const c = Math.floor((x - rechteck.left) / (rechteck.width / 8));
    const z = Math.floor((y - rechteck.top) / (rechteck.height / 8));
    if (c < 0 || c > 7 || z < 0 || z > 7)
        return null;
    const linien = unten === "w" ? LINIEN : LINIEN.slice().reverse();
    const reihen = unten === "w" ? [8, 7, 6, 5, 4, 3, 2, 1] : [1, 2, 3, 4, 5, 6, 7, 8];
    return linien[c] + reihen[z];
}

/* ── Der Computergegner ─────────────────────────────────────
   Selbst geschrieben, bewusst klein. Stockfish einzubauen hiesse
   mehrere Megabyte auszuliefern, das Handy rechnen zu lassen, und es
   steht unter GPL-3.0 - das Mitliefern zoege Lizenzpflichten fuer die
   ganze App nach sich. Fuer einen Anfaenger reicht das hier weit.

   Negamax mit Alpha-Beta, davor eine Ruhesuche nur ueber Schlagzuege:
   Ohne sie bliebe der Sucher mitten im Abtausch stehen und hielte eine
   gerade geschlagene Dame fuer einen Gewinn. */

const BOT_WERT = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
/* Feldwerte aus Sicht von Weiss, Platz 0 ist a8. Sie sagen nur grob,
   wohin eine Figur gehoert: Bauern nach vorn, Springer in die Mitte,
   der Koenig frueh in die Ecke. */
const BOT_TAB = {
    p: [0,0,0,0,0,0,0,0, 50,50,50,50,50,50,50,50, 10,10,20,30,30,20,10,10,
        5,5,10,25,25,10,5,5, 0,0,0,20,20,0,0,0, 5,-5,-10,0,0,-10,-5,5,
        5,10,10,-20,-20,10,10,5, 0,0,0,0,0,0,0,0],
    n: [-50,-40,-30,-30,-30,-30,-40,-50, -40,-20,0,0,0,0,-20,-40,
        -30,0,10,15,15,10,0,-30, -30,5,15,20,20,15,5,-30,
        -30,0,15,20,20,15,0,-30, -30,5,10,15,15,10,5,-30,
        -40,-20,0,5,5,0,-20,-40, -50,-40,-30,-30,-30,-30,-40,-50],
    b: [-20,-10,-10,-10,-10,-10,-10,-20, -10,0,0,0,0,0,0,-10,
        -10,0,5,10,10,5,0,-10, -10,5,5,10,10,5,5,-10,
        -10,0,10,10,10,10,0,-10, -10,10,10,10,10,10,10,-10,
        -10,5,0,0,0,0,5,-10, -20,-10,-10,-10,-10,-10,-10,-20],
    r: [0,0,0,0,0,0,0,0, 5,10,10,10,10,10,10,5, -5,0,0,0,0,0,0,-5,
        -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5,
        -5,0,0,0,0,0,0,-5, 0,0,0,5,5,0,0,0],
    q: [-20,-10,-10,-5,-5,-10,-10,-20, -10,0,0,0,0,0,0,-10,
        -10,0,5,5,5,5,0,-10, -5,0,5,5,5,5,0,-5, 0,0,5,5,5,5,0,-5,
        -10,5,5,5,5,5,0,-10, -10,0,5,0,0,0,0,-10, -20,-10,-10,-5,-5,-10,-10,-20],
    k: [-30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30,
        -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30,
        -20,-30,-30,-40,-40,-30,-30,-20, -10,-20,-20,-20,-20,-20,-20,-10,
        20,20,0,0,0,0,20,20, 20,30,10,0,0,10,30,20],
};
const BOT_MATT = 99000;
const BOT_MAX_STELLUNGEN = 60000;

/* chess.js ist langsam - rund 3000 Stellungen je Sekunde. Eine feste
   Suchtiefe hat deshalb nichts zu suchen: Tiefe 3 brauchte in einer
   Mattstellung ueber sechs Sekunden, und solange stuende die App still.
   Stattdessen ein Zeitbudget und schrittweise tiefer suchen (erst
   Tiefe 1, dann 2, dann 3 ...). Ist die Zeit um, gilt das Ergebnis der
   letzten VOLLSTAENDIG durchgerechneten Tiefe - ein halb geprueftes
   waere schlechter als ein flaches, aber fertiges. */
const BOT_STUFEN = {
    leicht: { tiefe: 1, zeit: 350, rauschen: 70, name: "Leicht" },
    normal: { tiefe: 3, zeit: 500, rauschen: 18, name: "Normal" },
    stark: { tiefe: 5, zeit: 1000, rauschen: 0, name: "Stark" },
};

const botJetzt = () => (typeof performance !== "undefined" && performance.now)
    ? performance.now() : Date.now();
/* Die Uhr nicht bei jeder Stellung ablesen - das kostet selbst Zeit. */
function botAus(z) {
    if (z.aus)
        return true;
    if (z.n > z.max || ((z.n & 63) === 0 && botJetzt() > z.bis))
        z.aus = true;
    return z.aus;
}

/* Bewertung immer aus Sicht der Seite, die am Zug ist. */
function botBewerten(s) {
    const brett = s.board();
    let punkte = 0;
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const f = brett[r][c];
            if (!f)
                continue;
            /* Fuer Schwarz die Tabelle senkrecht spiegeln */
            const platz = f.color === "w" ? r * 8 + c : (7 - r) * 8 + c;
            const wert = BOT_WERT[f.type] + (BOT_TAB[f.type] ? BOT_TAB[f.type][platz] : 0);
            punkte += f.color === "w" ? wert : -wert;
        }
    }
    return s.turn() === "w" ? punkte : -punkte;
}

const botZiehen = (s, m) => s.move({ from: m.from, to: m.to, promotion: m.promotion || "q" });
/* Schlagzuege zuerst, und davon die auf die teuerste Figur: So schneidet
   Alpha-Beta am meisten weg. */
const botSortieren = (zuege) => zuege.sort((a, b) =>
    (BOT_WERT[b.captured] || 0) - (BOT_WERT[a.captured] || 0));

function botRuhe(s, alpha, beta, z) {
    const stand = botBewerten(s);
    if (stand >= beta)
        return beta;
    if (stand > alpha)
        alpha = stand;
    if (botAus(z))
        return alpha;
    const schlaege = botSortieren(s.moves({ verbose: true }).filter((m) => m.captured));
    for (const m of schlaege) {
        z.n++;
        botZiehen(s, m);
        const w = -botRuhe(s, -beta, -alpha, z);
        s.undo();
        if (w >= beta)
            return beta;
        if (w > alpha)
            alpha = w;
    }
    return alpha;
}

function botSuche(s, tiefe, alpha, beta, z) {
    if (s.in_checkmate())
        return -BOT_MATT - tiefe;   /* frueheres Matt zaehlt mehr */
    if (s.in_stalemate() || s.in_draw())
        return 0;
    if (tiefe <= 0)
        return botRuhe(s, alpha, beta, z);
    if (botAus(z))
        return botBewerten(s);
    let bester = -Infinity;
    for (const m of botSortieren(s.moves({ verbose: true }))) {
        z.n++;
        botZiehen(s, m);
        const w = -botSuche(s, tiefe - 1, -beta, -alpha, z);
        s.undo();
        if (w > bester)
            bester = w;
        if (bester > alpha)
            alpha = bester;
        if (alpha >= beta)
            break;
    }
    return bester;
}

/* Den Zug des Computers suchen. Gibt den Zug als { from, to, promotion }
   zurueck, oder null wenn die Partie zu Ende ist. */
function botZug(fen, stufe) {
    const s = new Chess(fen);
    const zuege = s.moves({ verbose: true });
    if (!zuege.length)
        return null;
    /* Gibt es nur einen legalen Zug, braucht es keine Suche. */
    if (zuege.length === 1)
        return zuege[0];
    const einst = BOT_STUFEN[stufe] || BOT_STUFEN.normal;
    const z = { n: 0, max: BOT_MAX_STELLUNGEN, bis: botJetzt() + einst.zeit, aus: false };
    const sortiert = botSortieren(zuege.slice());
    let bester = sortiert[0];
    for (let tiefe = 1; tiefe <= einst.tiefe; tiefe++) {
        let besterWert = -Infinity, dieseRunde = null, vollstaendig = true;
        for (const m of sortiert) {
            z.n++;
            botZiehen(s, m);
            let w = -botSuche(s, tiefe - 1, -Infinity, Infinity, z);
            s.undo();
            /* Etwas Zufall auf den unteren Stufen, damit nicht immer
               derselbe Zug kommt und auch mal etwas zu holen ist. Ein
               Matt ist so hoch bewertet, dass der Zufall es nie
               verdeckt. */
            if (einst.rauschen)
                w += Math.floor(Math.random() * (einst.rauschen * 2 + 1)) - einst.rauschen;
            if (w > besterWert) {
                besterWert = w;
                dieseRunde = m;
            }
            if (botAus(z)) {
                vollstaendig = false;
                break;
            }
        }
        /* Nur eine ganz durchgerechnete Tiefe darf den Zug bestimmen -
           ausser in der ersten Runde: Dort ist ein halb geprueftes
           Ergebnis immer noch besser als der ungeprueft erstsortierte
           Zug. Genau daran hat der Bot auf "Leicht" ein Matt in einem
           Zug uebersehen. */
        if (dieseRunde && (vollstaendig || tiefe === 1))
            bester = dieseRunde;
        if (z.aus || besterWert >= BOT_MATT)
            break;   /* Matt gefunden - tiefer suchen bringt nichts mehr */
    }
    return bester;
}

/* Wie die Partie ausgegangen ist, in einem Satz. */
function botPartieEnde(s, meineFarbe) {
    if (!s || !s.game_over())
        return null;
    if (s.in_checkmate())
        return s.turn() === meineFarbe
            ? "Matt. Der Computer hat gewonnen."
            : "Matt — du hast gewonnen!";
    if (s.in_stalemate())
        return "Patt. Remis.";
    if (s.insufficient_material && s.insufficient_material())
        return "Remis — zum Mattsetzen reicht das Material nicht.";
    if (s.in_threefold_repetition && s.in_threefold_repetition())
        return "Remis durch dreimalige Stellungswiederholung.";
    return "Remis.";
}

/* ── Partieanalyse ──────────────────────────────────────────
   Eine ganze Partie durchrechnen und jeden Zug benoten.

   Je Stellung wird nur EINMAL gesucht: botWurzelZuege gibt alle Züge
   mit ihrer Bewertung zurück. Daraus ergibt sich beides - was der beste
   Zug gewesen wäre und was der tatsächlich gespielte wert war. Zweimal
   zu suchen würde die Analyse schlicht verdoppeln. */

const ANALYSE_STUFEN = {
    /* Reichlicher bemessen als beim Spielen: Hier zählt, dass das
       Urteil stimmt und bei jedem Durchlauf dasselbe herauskommt - und
       nicht, dass es schnell geht. Die Zeit begrenzt nur die zweite und
       dritte Runde; die erste läuft immer ganz durch. */
    schnell: { tiefe: 2, zeit: 400, name: "Schnell" },
    genau: { tiefe: 3, zeit: 1000, name: "Genau" },
};

function botWurzelZuege(fen, einst) {
    const s = new Chess(fen);
    const zuege = s.moves({ verbose: true });
    if (!zuege.length)
        return [];
    const z = { n: 0, max: BOT_MAX_STELLUNGEN, bis: botJetzt() + einst.zeit, aus: false };
    let ergebnis = null;
    let reihe = botSortieren(zuege.slice());
    for (let tiefe = 1; tiefe <= einst.tiefe; tiefe++) {
        const runde = [];
        let vollstaendig = true;
        for (const m of reihe) {
            z.n++;
            botZiehen(s, m);
            const w = -botSuche(s, tiefe - 1, -Infinity, Infinity, z);
            s.undo();
            runde.push({ zug: m, wert: w });
            /* Die ERSTE Runde läuft immer zu Ende, auch wenn die Zeit
               abläuft. Sonst wäre der "beste Zug" nur der beste unter
               den paar zuerst geprüften - in einer dichten Stellung
               blieben 37 von 47 Zügen ungesehen, und darauf eine Note
               zu geben wäre geraten. Ab der zweiten Runde darf die Zeit
               abbrechen: Dann steht schon ein vollständiges Urteil. */
            if (tiefe > 1 && botAus(z)) {
                vollstaendig = false;
                break;
            }
        }
        /* Eine abgebrochene Runde verwerfen - außer in der ersten, sonst
           stünde am Ende gar keine Bewertung da. Nicht mehr geprüfte
           Züge bekommen ausdrücklich KEINE Bewertung und landen hinten.

           Hier steckte ein Fehler: Zuerst habe ich sie mit der Bewertung
           der Stellung aufgefüllt, und zwar mit falschem Vorzeichen -
           dann schlug jeder ungeprüfte Zug jeden geprüften, und das
           Nehmen einer freien Dame galt als grober Fehler. */
        if (vollstaendig || !ergebnis) {
            if (!vollstaendig)
                for (const m of reihe.slice(runde.length))
                    runde.push({ zug: m, wert: -Infinity });
            runde.sort((a, b) => b.wert - a.wert);
            ergebnis = runde;
            reihe = runde.map((e) => e.zug);
        }
        if (z.aus)
            break;
    }
    return ergebnis || [];
}

/* Hundertstelbauern in Gewinnaussicht umrechnen.

   Warum nicht einfach die Differenz nehmen: 300 Hundertstel in
   ausgeglichener Stellung sind viel, bei einem Vorsprung von 2000 fast
   egal. Bewertet wird deshalb, um wie viel die Gewinnaussicht gefallen
   ist - so macht es chess.com auch. */
function gewinnAussicht(cp) {
    const x = Math.max(-1500, Math.min(1500, cp));
    return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * x)) - 1);
}

/* Die Noten. Die Grenzen sind an chess.com angelehnt, gemessen am
   Verlust an Gewinnaussicht in Prozentpunkten.

   Kein "Glanzzug": Den erkennt chess.com daran, dass ein Opfer
   dahintersteckt, und das sauber zu bestimmen braucht mehr als eine
   Bewertung. Lieber keine Auszeichnung als eine falsche. */
const ZUG_NOTEN = [
    { bis: 2, schluessel: "sehrgut", name: "Sehr gut", farbe: "#3F8A1E" },
    { bis: 5, schluessel: "gut", name: "Gut", farbe: "#5E7A1E" },
    { bis: 10, schluessel: "ungenau", name: "Ungenau", farbe: "#A8761A" },
    { bis: 20, schluessel: "fehler", name: "Fehler", farbe: "#C2410C" },
    { bis: Infinity, schluessel: "patzer", name: "Grober Fehler", farbe: "#B3261E" },
];
const NOTE_BESTER = { schluessel: "bester", name: "Bester Zug", farbe: "#1E6E5A" };

function zugNote(verlust, warBester) {
    if (warBester)
        return NOTE_BESTER;
    for (const n of ZUG_NOTEN)
        if (verlust < n.bis)
            return n;
    return ZUG_NOTEN[ZUG_NOTEN.length - 1];
}

/* Genauigkeit eines Zuges in Prozent, aus dem Verlust an
   Gewinnaussicht. Dieselbe Kurve wie bei chess.com. */
function zugGenauigkeit(verlust) {
    const g = 103.1668 * Math.exp(-0.04354 * Math.max(0, verlust)) - 3.1669;
    return Math.max(0, Math.min(100, g));
}

/* Eine Partie aus einem PGN in Stellungen und Züge zerlegen. */
function partieZerlegen(pgn) {
    const lesen = new Chess();
    if (!lesen.load_pgn(String(pgn || ""), { sloppy: true }))
        return null;
    const zuege = lesen.history({ verbose: true });
    if (!zuege.length)
        return null;
    const s = new Chess();
    const schritte = [];
    for (const z of zuege) {
        const davor = s.fen();
        const gespielt = s.move({ from: z.from, to: z.to, promotion: z.promotion || "q" });
        if (!gespielt)
            break;
        schritte.push({ davor: davor, zug: gespielt, san: gespielt.san, farbe: gespielt.color });
    }
    const kopf = {};
    for (const t of String(pgn).matchAll(/\[(\w+)\s+"([^"]*)"\]/g))
        kopf[t[1]] = t[2];
    return { schritte: schritte, kopf: kopf };
}

/* Einen einzelnen Zug benoten. Getrennt, damit er prüfbar ist. */
function schrittBewerten(schritt, einst) {
    const bewertet = botWurzelZuege(schritt.davor, einst);
    if (!bewertet.length)
        return null;
    const bester = bewertet[0];
    const gespieltText = schritt.zug.from + schritt.zug.to + (schritt.zug.promotion || "");
    const eigen = bewertet.find((e) =>
        e.zug.from + e.zug.to + (e.zug.promotion || "") === gespieltText);
    /* Reichte die Zeit für den gespielten Zug nicht, wird genau er noch
       einmal gerechnet. Ihn einfach wie den besten zu behandeln, würde
       jeden schlechten Zug schönreden. */
    let wertGespielt;
    if (eigen && eigen.wert !== -Infinity) {
        wertGespielt = eigen.wert;
    }
    else {
        const s = new Chess(schritt.davor);
        const z = { n: 0, max: BOT_MAX_STELLUNGEN, bis: botJetzt() + einst.zeit, aus: false };
        botZiehen(s, schritt.zug);
        wertGespielt = -botSuche(s, Math.max(0, einst.tiefe - 1), -Infinity, Infinity, z);
    }
    const verlust = Math.max(0, gewinnAussicht(bester.wert) - gewinnAussicht(wertGespielt));
    const warBester = Math.abs(wertGespielt - bester.wert) < 1;
    return {
        san: schritt.san,
        farbe: schritt.farbe,
        davor: schritt.davor,
        wert: wertGespielt,
        bestWert: bester.wert,
        besterSan: bester.zug.san || (bester.zug.from + bester.zug.to),
        besterZug: { from: bester.zug.from, to: bester.zug.to },
        verlust: verlust,
        genauigkeit: zugGenauigkeit(verlust),
        note: zugNote(verlust, warBester),
    };
}

/* Mittelwert der Zuggenauigkeit einer Seite. */
function partieGenauigkeit(bewertungen, farbe) {
    const eigene = bewertungen.filter((b) => b && b.farbe === farbe);
    if (!eigene.length)
        return null;
    return eigene.reduce((s, b) => s + b.genauigkeit, 0) / eigene.length;
}

/* Zugnummern wie in einem Schachbuch.

   Die laufende Nummer steht im letzten Feld der Stellung. Zieht Schwarz
   zuerst, schreibt man "1… Dxh2+ 2. Kxh2" - die Auslassungspunkte sagen,
   dass der Zug von Weiß davor nicht gezeigt wird. Ohne sie läse sich die
   Liste so, als hätte Schwarz den ersten Zug der Partie gemacht. */
function zugMarken(fen, farben) {
    let n = Number(String(fen || "").split(" ")[5]) || 1;
    return (farben || []).map((wer, i) => {
        const marke = wer === "w" ? n + "." : (i === 0 ? n + "…" : null);
        if (wer === "b")
            n++;
        return marke;
    });
}

/* Eigene Aufgaben tragen keine Themennummern, sondern ihre Fehlerart */
const ART_NAMEN = { matt: "Matt in 1", material: "Figur stand frei" };

/* "2026-11-03" wird zu "3. November" - für den Hinweis, aus welcher
   Partie die Stellung stammt. */
const DEUTSCHE_MONATE = ["Januar", "Februar", "März", "April", "Mai", "Juni",
    "Juli", "August", "September", "Oktober", "November", "Dezember"];
function datumLesbar(d) {
    const t = String(d || "").split("-");
    if (t.length !== 3)
        return "";
    const m = DEUTSCHE_MONATE[Number(t[1]) - 1];
    return m ? Number(t[2]) + ". " + m : "";
}

/* Aus den gespeicherten Nummern wieder deutsche Namen machen */
function themenLesbar(nummern) {
    const verz = (typeof window !== "undefined" && window.AUFGABEN_THEMEN) || [];
    const raus = [];
    for (const i of nummern || []) {
        const n = THEMA_NAMEN[verz[i]];
        if (n && raus.indexOf(n) === -1)
            raus.push(n);
    }
    return raus.slice(0, 3);
}
/* ── Assistent ──────────────────────────────────────────────
   Claude im Planer, mit Händen statt nur Mund: Er sieht, was ansteht,
   und kann Termine, Aufgaben, Gewohnheiten und Prüfungen anlegen.

   Jede Änderung läuft über dieselbe Schiene wie deine eigenen - also
   lässt sie sich mit "Rückgängig" zurücknehmen. Das ist Absicht: Ein
   Assistent, der etwas tut, muss sich auch widerrufen lassen.

   Was er zu sehen bekommt, steht in assiKontext und sonst nirgends -
   eine Stelle, an der sich nachlesen lässt, was das Gerät verlässt. */
const ASSI_MAX_RUNDEN = 4;
const ASSI_VERLAUF_MAX = 24;

const ASSI_SYSTEM = `Du bist der Assistent in einem persönlichen Wochenplaner.
Der Nutzer studiert Lebensmittel- und Biotechnologie in Österreich.

Antworte kurz und auf Deutsch. Keine Floskeln, keine Wiederholung der Frage.
Sag klar, was du getan hast — nicht, was du gleich tun wirst.

Du kannst Einträge anlegen. Nutze die Werkzeuge, wenn der Nutzer etwas
geplant haben will; frag nicht lange nach, wenn sich das Fehlende sinnvoll
erschließen lässt. Fehlt etwas Wesentliches (etwa der Tag), frag kurz nach.

Uhrzeiten sind Minuten ab Mitternacht: 8:30 ist 510, 14:00 ist 840.
Der Tag läuft von 6:00 bis 23:00. Lege nichts in die Nacht.
Prüfe im Kontext, ob die Zeit schon belegt ist, und weich sonst aus.

Wenn du etwas nicht weißt, sag das. Erfinde keine Termine und keine Noten.`;

/* Die Werkzeuge. strict sorgt dafür, dass die Felder wirklich so
   ankommen, wie sie hier stehen - sonst müsste jeder Aufruf geprüft
   werden, bevor er in die Daten darf. */
function assiWerkzeuge(katKeys) {
    const kat = { type: "string", enum: katKeys, description: "Kategorie" };
    return [
        {
            name: "termin_anlegen",
            description: "Legt einen Termin im Wochenplan an.",
            strict: true,
            input_schema: {
                type: "object",
                additionalProperties: false,
                required: ["tag", "start", "dauer", "titel", "kategorie"],
                properties: {
                    tag: { type: "string", description: "Datum als JJJJ-MM-TT" },
                    start: { type: "integer", description: "Minuten ab Mitternacht, z. B. 510 für 8:30" },
                    dauer: { type: "integer", description: "Dauer in Minuten" },
                    titel: { type: "string" },
                    kategorie: kat,
                },
            },
        },
        {
            name: "aufgabe_anlegen",
            description: "Legt eine offene Aufgabe an, ohne feste Zeit.",
            strict: true,
            input_schema: {
                type: "object",
                additionalProperties: false,
                required: ["titel", "kategorie", "dauer"],
                properties: {
                    titel: { type: "string" },
                    kategorie: kat,
                    dauer: { type: "integer", description: "geschätzte Minuten, 0 wenn unbekannt" },
                },
            },
        },
        {
            name: "gewohnheit_anlegen",
            description: "Legt eine tägliche Gewohnheit an, auf Wunsch mit Erinnerungszeit.",
            strict: true,
            input_schema: {
                type: "object",
                additionalProperties: false,
                required: ["titel", "kategorie", "zeit"],
                properties: {
                    titel: { type: "string" },
                    kategorie: kat,
                    zeit: { type: "string", description: "HH:MM oder leer für ohne Erinnerung" },
                },
            },
        },
        {
            name: "pruefung_anlegen",
            description: "Trägt eine Prüfung mit Datum ein.",
            strict: true,
            input_schema: {
                type: "object",
                additionalProperties: false,
                required: ["titel", "datum"],
                properties: {
                    titel: { type: "string" },
                    datum: { type: "string", description: "JJJJ-MM-TT" },
                },
            },
        },
    ];
}

/* Was der Assistent sieht - und damit auch: was das Gerät verlässt.
   Bewusst knapp gehalten, das spart Kosten und hält die Antwort scharf. */
function assiKontext(state, blocksFor, heuteK, mails) {
    const zeilen = [];
    const d = new Date(heuteK + "T00:00:00");
    zeilen.push("Heute: " + datumLang(heuteK));

    const kommend = [];
    for (let i = 0; i < 7; i++) {
        const tag = dayKey(addDays(d, i));
        for (const b of blocksFor(tag)) {
            if (b.allDay || !b.title) continue;
            kommend.push(tag + " " + minsToLabel(b.start) + " " + durLabel(b.dur)
                + " · " + b.title + (b.external ? " (Kalender)" : ""));
        }
    }
    zeilen.push("", "Termine der nächsten 7 Tage:");
    zeilen.push(kommend.length ? kommend.join("\n") : "keine");

    const offen = (state.todos || []).filter((t) => !t.done);
    zeilen.push("", "Offene Aufgaben:");
    zeilen.push(offen.length
        ? offen.map((t) => "· " + t.title + (t.est ? " (" + durLabel(t.est) + ")" : "")).join("\n")
        : "keine");

    const hab = (state.routines || []).filter(istGewohnheit);
    if (hab.length) {
        const heuteFertig = state.checks && state.checks[heuteK] || [];
        zeilen.push("", "Gewohnheiten heute:");
        zeilen.push(hab.map((r) => "· " + r.title
            + (r.zeit ? " um " + r.zeit : "")
            + (heuteFertig.includes(r.id) ? " — erledigt" : " — offen")).join("\n"));
    }

    const pruef = ((state.study && state.study.exams) || [])
        .filter((e) => e.date >= heuteK)
        .sort((a, b) => (a.date < b.date ? -1 : 1));
    if (pruef.length) {
        zeilen.push("", "Kommende Prüfungen:");
        zeilen.push(pruef.map((e) => "· " + e.title + " am " + e.date
            + " (in " + Math.ceil((new Date(e.date + "T00:00:00") - d) / 86400000) + " Tagen)").join("\n"));
    }

    if ((mails || []).length) {
        zeilen.push("", "Zuletzt eingegangene E-Mails (nur Absender und Betreff):");
        zeilen.push(mails.slice(0, 15).map((m) => "· "
            + new Date(m.zeit).toLocaleString("de-AT", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })
            + " von " + m.von + ": " + m.betreff).join("\n"));
    }

    const wochen = (state.study && state.study.weeks) || [];
    const jetztWoche = wochen.find((w) => heuteK >= w.from && heuteK <= w.to);
    if (jetztWoche) {
        const offenAufg = (jetztWoche.must || [])
            .filter((t) => !(state.studyDone || {})[t.id])
            .map((t) => "· " + t.t + " (" + durLabel(t.m) + ")");
        zeilen.push("", "Lernwoche „" + jetztWoche.title + "\", noch offen:");
        zeilen.push(offenAufg.length ? offenAufg.join("\n") : "alles erledigt");
    }
    return zeilen.join("\n");
}

/* Eine Runde beim Modell. Gibt die Antwort zurück; Werkzeugaufrufe
   führt der Aufrufer aus und schickt die Ergebnisse in die nächste
   Runde - so bleibt das Anwenden von Änderungen an einer Stelle. */
async function assiFragen(nachrichten, werkzeuge, system) {
    const key = aiKey();
    if (!key)
        throw new Error("Kein Schlüssel hinterlegt");
    let res;
    try {
        res = await fetch(AI_API, {
            method: "POST",
            headers: {
                "content-type": "application/json",
                "x-api-key": key,
                "anthropic-version": "2023-06-01",
                /* Ohne diesen Kopf blockt der Browser die Anfrage (CORS) */
                "anthropic-dangerous-direct-browser-access": "true",
                "anthropic-beta": "server-side-fallback-2026-07-01",
            },
            body: JSON.stringify({
                model: AI_MODEL,
                max_tokens: 4000,
                system: system,
                /* Mittlerer Aufwand: Planen braucht etwas Nachdenken, aber
                   kein tiefes - und jede Stufe kostet. */
                output_config: { effort: "medium" },
                /* Lehnt eine Sicherheitsprüfung ab, antwortet ein anderes
                   Modell, statt dass der Assistent stumm bleibt. */
                fallbacks: "default",
                tools: werkzeuge,
                messages: nachrichten,
            }),
        });
    }
    catch (e) {
        throw new Error("Keine Verbindung zu Claude — Internet?");
    }
    if (res.status === 401)
        throw new Error("Schlüssel wird nicht angenommen — stimmt er noch?");
    if (res.status === 429)
        throw new Error("Zu viele Anfragen — kurz warten");
    if (!res.ok) {
        let text = "";
        try {
            const j = await res.json();
            text = (j && j.error && j.error.message) || "";
        }
        catch (e) { }
        throw new Error("Claude " + res.status + (text ? ": " + text.slice(0, 160) : ""));
    }
    const data = await res.json();
    if (data.stop_reason === "refusal")
        throw new Error("Die Anfrage wurde abgelehnt");
    return data;
}

/* Aus den Blöcken der Antwort den sichtbaren Text ziehen */
const assiText = (data) => (data.content || [])
    .filter((b) => b.type === "text")
    .map((b) => b.text)
    .join("\n")
    .trim();
/* ── Abgleich über Google Drive ────────────────────────────
   Speichert im versteckten appDataFolder: nur diese App sieht ihn.
──────────────────────────────────────────────────────────── */
/* Farbpalette der Google-Termine (colorId 1-11) */
const GC_COLORS = {
    "1": "#7986CB", "2": "#33B679", "3": "#8E24AA", "4": "#E67C73",
    "5": "#F6BF26", "6": "#F4511E", "7": "#039BE5", "8": "#616161",
    "9": "#3F51B5", "10": "#0B8043", "11": "#D50000",
};
const DRIVE_FILE = "planer-daten.json";
const DRIVE_API = "https://www.googleapis.com/drive/v3/files";
const DRIVE_UPLOAD = "https://www.googleapis.com/upload/drive/v3/files";
let driveFileId = null;
async function driveFindFile() {
    if (driveFileId)
        return driveFileId;
    const q = new URLSearchParams({
        spaces: "appDataFolder",
        q: "name='" + DRIVE_FILE + "'",
        fields: "files(id)",
        pageSize: "1",
    });
    const data = await gcFetch(DRIVE_API + "?" + q);
    driveFileId = data.files && data.files[0] ? data.files[0].id : null;
    return driveFileId;
}
/* ── Stände zusammenführen ──────────────────────────────────
   Früher entschied ein einziger Zeitstempel für die gesamten Daten, wer
   gewinnt - und der Verlierer war komplett weg. Trug man am selben Tag
   auf Handy und Tablet etwas ein, löschte das später abgeglichene Gerät
   die Einträge des anderen.

   Jetzt trägt jeder Eintrag seinen eigenen Zeitstempel (_t), und für
   gelöschte bleibt eine Notiz in _weg stehen. Ohne diese Notizen kämen
   gelöschte Einträge beim Zusammenführen vom anderen Gerät zurück. */
const ID_LISTEN = ["blocks", "todos", "routines", "projects", "recipes"];
const WEG_FRIST = 60 * 86400000; /* Notizen nach 60 Tagen wegräumen */
/* Vergleich, der die Reihenfolge der Schlüssel nicht mitzählt und den
   Zeitstempel selbst ausklammert - sonst gälte jeder Eintrag als geändert. */
function stabil(o) {
    if (o === null || typeof o !== "object")
        return JSON.stringify(o);
    if (Array.isArray(o))
        return "[" + o.map(stabil).join(",") + "]";
    return "{" + Object.keys(o).filter((k) => k !== "_t").sort()
        .map((k) => JSON.stringify(k) + ":" + stabil(o[k])).join(",") + "}";
}
/* Inhaltsvergleich zweier Stände, ohne die Verwaltungsfelder */
function inhaltGleich(a, b) {
    const putzen = (o) => {
        const k = { ...(o || {}) };
        delete k.updatedAt;
        return k;
    };
    return stabil(putzen(a)) === stabil(putzen(b));
}
/* Geänderte Einträge stempeln, entfernte vermerken. Zentral an einer
   Stelle, damit nicht jede der vielen Änderungsfunktionen daran denken
   muss - vergäße eine es, ginge genau dort wieder etwas verloren. */
function stempeln(vorher, nachher, jetzt) {
    const ergebnis = { ...nachher };
    const weg = (nachher._weg || []).slice();
    const wegNach = {};
    for (const w of weg)
        wegNach[w.id] = w;
    const merkeWeg = (id) => {
        if (!id)
            return;
        if (wegNach[id])
            wegNach[id]._t = jetzt;
        else {
            const n = { id: id, _t: jetzt };
            wegNach[id] = n;
            weg.push(n);
        }
    };
    const listeStempeln = (alt, neu) => {
        const altNach = {};
        for (const e of alt || [])
            if (e && e.id)
                altNach[e.id] = e;
        const gestempelt = (neu || []).map((e) => {
            if (!e || !e.id)
                return e;
            const a = altNach[e.id];
            if (a && stabil(a) === stabil(e))
                return a._t ? { ...e, _t: a._t } : e;
            return { ...e, _t: jetzt };
        });
        const neuNach = {};
        for (const e of neu || [])
            if (e && e.id)
                neuNach[e.id] = true;
        for (const a of alt || [])
            if (a && a.id && !neuNach[a.id])
                merkeWeg(a.id);
        return gestempelt;
    };
    for (const feld of ID_LISTEN) {
        if (!Array.isArray(nachher[feld]))
            continue;
        ergebnis[feld] = listeStempeln((vorher || {})[feld], nachher[feld]);
    }
    ergebnis._weg = weg.filter((w) => jetzt - (w._t || 0) < WEG_FRIST);
    return ergebnis;
}
/* Eine Liste aus beiden Ständen: je Kennung der neuere Eintrag, es sei
   denn, er wurde nachweislich später gelöscht. */
/* Ein Eintrag ohne eigenen Zeitstempel zählt als uralt (0), NICHT als so
   jung wie der Datenstand, in dem er liegt. Genau das war der Fehler: Der
   Stand-Zeitstempel steigt bei jeder beliebigen Änderung am Gerät. Ein
   unangetasteter alter Eintrag auf dem Tablet bekam so eine jüngere Zeit
   als der frisch abgehakte auf dem Handy - und gewann. Abgehaktes kam
   ungehakt zurück, Gelöschtes tauchte wieder auf, echte Änderungen vom
   anderen Gerät verschwanden.
   Fehlender Stempel heißt: kein Hinweis, dass hier je etwas geändert
   wurde. Das muss gegen jede echte Änderung und jede Löschung verlieren. */
function listeMischen(la, lb, weg) {
    const nach = {};
    const reihe = [];
    const rein = (liste) => {
        for (const e of liste || []) {
            if (!e || !e.id)
                continue;
            const t = e._t || 0;
            if (!nach[e.id]) {
                nach[e.id] = { e: e, t: t };
                reihe.push(e.id);
            }
            else if (t > nach[e.id].t)
                nach[e.id] = { e: e, t: t };
        }
    };
    rein(la);
    rein(lb);
    const raus = [];
    for (const id of reihe) {
        const treffer = nach[id];
        /* Gelöscht gewinnt nur, wenn die Löschung nicht älter ist als der
           Eintrag - sonst verlöre eine spätere Neuanlage gegen eine alte
           Notiz. */
        if (weg[id] !== undefined && weg[id] >= treffer.t)
            continue;
        raus.push(treffer.e);
    }
    return raus;
}
/* ── Prüfungstrainer ────────────────────────────────────────
   Er liegt als fertige Seite im Ordner pruefungstrainer/ und schreibt
   seinen Lernstand unter diesem Namen in den Gerätespeicher
   (pruefungstrainer/bruecke.js). Hier kommt er in den Stand des Planers
   und damit in den Abgleich zwischen Handy und PC. */
const TRAINER_ABLAGE = "pruefungstrainer-ablage";
function trainerLesen() {
    try {
        return JSON.parse(localStorage.getItem(TRAINER_ABLAGE)) || {};
    }
    catch (e) {
        return {};
    }
}
/* Zwei Lernstände zusammenlegen, es geht nichts verloren: Ein Gespräch mit
   Claude (hat z) zählt als Ganzes, sonst gewinnt je Eintrag der jüngere
   Stempel t. */
function trainerMischen(a, b) {
    const erg = { ...(a || {}) };
    for (const id of Object.keys(b || {})) {
        const x = erg[id], y = b[id];
        if (!x)
            erg[id] = y;
        else if (x.z || y.z)
            erg[id] = (y.t || 0) > (x.t || 0) ? y : x;
        else {
            const zus = { ...x };
            for (const gruppe of Object.keys(y)) {
                zus[gruppe] = { ...(x[gruppe] || {}) };
                for (const k of Object.keys(y[gruppe] || {})) {
                    const alt = zus[gruppe][k], neu = y[gruppe][k];
                    if (!alt || (neu.t || 0) > (alt.t || 0))
                        zus[gruppe][k] = neu;
                }
            }
            erg[id] = zus;
        }
    }
    return erg;
}
/* Zwei Stände zu einem verschmelzen, ohne dass eine Seite verschwindet */
function zusammenfuehren(a, b) {
    const aA = (a && a.updatedAt) || 0;
    const bA = (b && b.updatedAt) || 0;
    const neuer = aA >= bA ? a : b;
    const aelter = aA >= bA ? b : a;
    /* Einzelwerte wie Erscheinungsbild, Erinnerungen, Lernplan und
       Trainingsplan: der neuere Stand gewinnt. Die ändern sich selten,
       und für sie lohnt der Aufwand nicht. */
    const erg = { ...aelter, ...neuer };
    const weg = {};
    for (const quelle of [a, b]) {
        for (const w of (quelle && quelle._weg) || []) {
            if (!w || !w.id)
                continue;
            if (weg[w.id] === undefined || (w._t || 0) > weg[w.id])
                weg[w.id] = w._t || 0;
        }
    }
    for (const feld of ID_LISTEN)
        erg[feld] = listeMischen((a || {})[feld], (b || {})[feld], weg);
    /* Tageszettel: je Schlüssel, nicht als Ganzes. So überleben ein am
       Handy und ein am Tablet abgehakter Tag nebeneinander. */
    for (const feld of ["materialized", "studyDone", "abend", "kurse"]) {
        erg[feld] = { ...((aelter || {})[feld] || {}), ...((neuer || {})[feld] || {}) };
    }
    /* Abgehakte Routinen: je Tag vereinigt, nicht ersetzt. Beide Geräte
       haken denselben Tag ab - am Handy Bouldern, am Laptop Lesen. Mit
       "der neuere Tag gewinnt" verschwand der Haken des anderen Geräts
       stillschweigend. Ein Haken ist eine Tatsache ("das habe ich
       gemacht"), und zwei Tatsachen schließen sich nicht aus.

       Gleiche Behandlung wie die gelösten Schachaufgaben weiter unten.
       Der Preis: Hakt man auf einem Gerät versehentlich ab und nimmt
       es dort gleich wieder weg, während das andere den Haken schon
       hat, kommt er beim Abgleich einmal zurück. Ein Tipp behebt das -
       ein verlorener Haken dagegen fällt gar nicht erst auf. */
    {
        const cA = (a || {}).checks || {};
        const cB = (b || {}).checks || {};
        const zus = {};
        for (const tag of new Set([...Object.keys(cA), ...Object.keys(cB)]))
            zus[tag] = Array.from(new Set([...(cA[tag] || []), ...(cB[tag] || [])]));
        erg.checks = zus;
    }
    /* Gelesene Tagesverse: je Datum genau einer, beide Seiten behalten */
    const verse = {};
    for (const quelle of [a, b])
        for (const g of ((quelle && quelle.bibel) || {}).gelesen || [])
            if (g && g.datum)
                verse[g.datum] = g;
    const zuletztA = ((a || {}).bibel || {}).zuletzt || "";
    const zuletztB = ((b || {}).bibel || {}).zuletzt || "";
    erg.bibel = {
        zuletzt: zuletztA > zuletztB ? zuletztA : zuletztB,
        gelesen: Object.keys(verse).sort((x, y) => (x < y ? 1 : -1)).map((d) => verse[d]),
    };
    /* Schach: nicht als Ganzes übernehmen, sonst verliert das Handy
       seine gelösten Aufgaben, wenn danach das Tablet sichert. Zähler
       wachsen nur, gelöste Aufgaben werden vereinigt. */
    {
        const sA = { ...SCHACH_LEER, ...((a || {}).schach || {}) };
        const sB = { ...SCHACH_LEER, ...((b || {}).schach || {}) };
        const sNeu = { ...SCHACH_LEER, ...((neuer || {}).schach || {}) };
        const erledigt = Array.from(new Set([...(sA.erledigt || []), ...(sB.erledigt || [])]));
        erg.schach = {
            wertung: sNeu.wertung,
            geloest: Math.max(sA.geloest, sB.geloest),
            versucht: Math.max(sA.versucht, sB.versucht),
            serie: sNeu.serie,
            besteSerie: Math.max(sA.besteSerie, sB.besteSerie),
            erledigt: erledigt,
            zuletzt: sNeu.zuletzt,
        };
    }
    /* Prüfungstrainer: je Eintrag, sonst löschte das Handy, was am PC
       gelernt wurde */
    if ((a || {}).trainer || (b || {}).trainer)
        erg.trainer = trainerMischen((a || {}).trainer, (b || {}).trainer);
    const jetzt = Date.now();
    erg._weg = Object.keys(weg)
        .filter((id) => jetzt - weg[id] < WEG_FRIST)
        .map((id) => ({ id: id, _t: weg[id] }));
    erg.updatedAt = Math.max(aA, bA);
    return erg;
}
async function driveLoad() {
    const id = await driveFindFile();
    if (!id)
        return null;
    const token = await gcAuth();
    const res = await fetch(DRIVE_API + "/" + id + "?alt=media", {
        headers: { Authorization: "Bearer " + token },
    });
    if (!res.ok)
        throw new Error("Laden fehlgeschlagen (" + res.status + ")");
    return res.json();
}
async function driveSave(data) {
    let id = await driveFindFile();
    if (!id) {
        const created = await gcFetch(DRIVE_API, {
            method: "POST",
            body: JSON.stringify({ name: DRIVE_FILE, parents: ["appDataFolder"] }),
        });
        id = created.id;
        driveFileId = id;
    }
    const token = await gcAuth();
    const res = await fetch(DRIVE_UPLOAD + "/" + id + "?uploadType=media", {
        method: "PATCH",
        headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
        body: JSON.stringify(data),
    });
    if (!res.ok)
        throw new Error("Speichern fehlgeschlagen (" + res.status + ")");
    return true;
}
/* ── Lernplan Restprüfungen 4. Semester ────────────────────── */
/* Die Prüfungen des Wintersemesters, am 12.12.2026 aus seinem
   Stundenplan-Kalender übernommen (Termintyp "Prüfungstermin").
   Verfahrenstechnik steht zweimal drin: einmal die Übung im Jänner,
   einmal die Vorlesung im März - zwei getrennte Antritte, deshalb
   zwei Einträge.

   Die Uhrzeiten stehen hier bewusst nicht: Eine Prüfung hat hier nur
   Fach und Tag, und die genauen Zeiten liegen ohnehin im Kalender,
   der im Wochenraster mitläuft. */
const STUDY_EXAMS = [
    { id: "w26-lmr", title: "Lebensmittelrecht I", date: "2026-12-22" },
    { id: "w26-apa", title: "Anlagenplanung", date: "2027-01-15" },
    { id: "w26-rsk", title: "Rohstoffkunde II", date: "2027-01-19" },
    { id: "w26-vte-ue", title: "Verfahrenstechnik therm. (Übung)", date: "2027-01-27" },
    { id: "w26-ilp", title: "Industrielle LM-Produktion", date: "2027-02-01" },
    { id: "w26-hcp", title: "HACCP", date: "2027-02-04" },
    { id: "w26-qum", title: "Qualitätsmanagement I", date: "2027-02-08" },
    { id: "w26-nff", title: "NEM und Functional Food", date: "2027-02-12" },
    { id: "w26-vte-vo", title: "Verfahrenstechnik therm. (Vorlesung)", date: "2027-03-02" },
];
/* Woher die obige Liste stammt. Steht im gespeicherten Lernplan, sobald
   sie einmal nachgetragen wurde - daran erkennt pruefungenNachtragen,
   dass es nichts mehr zu tun gibt. Kommen später neue Termine dazu,
   wird dieser Wert hochgezählt. */
const STUDY_EXAMS_STAND = "ws2026";
const SUBJECTS = {
    orga: { short: "Orga", title: "Organisation & LEVIS" },
    molbio: { short: "MolBio", title: "Molekularbiologie 2 (MBI4)",
        note: "23.09. · Weghuber. 38 Fragen plus eine Liste mit 24 Begriffen, die in zwei Sätzen zu definieren sind. Fast jede Frage verlangt „Skizzieren Sie\" — also üben, die Schemata frei zu zeichnen, nicht nur zu lesen. Schwerpunkte nach Häufigkeit: transgene Pflanzen und Ti-Plasmid, Antikörper und ihre Produktion, SPR, pflanzliche Bioreaktoren, dann FISH, ELISA-Varianten, PCR/qRT-PCR, Klonierung, FACS. Die Begriffsliste ist geschenkte Punktezahl — die kannst du nebenbei mit Karteikarten abdecken." },
    biochem: { short: "BioChem", title: "Biochemie & Diätetik",
        note: "28.09. · 77 Fragen in 6 Blöcken: Enzyme (1–27), Fermentation (28–54), Mikroplastik (55–60), Zelltod (61–67), Gewichtsregulation (68–73), Geschmack (74–77). Der Katalog IST die Prüfung — Frage für Frage arbeiten, nicht Folie für Folie. Enzyme und Fermentation sind zwei Drittel des Stoffs, die vier kleinen Blöcke am Ende sind schnelle Punkte." },
    prozess: { short: "Prozess", title: "Lebensmittelprozesstechnik & Analytik",
        note: "02.10. · Drei Vorlesungen in einer Prüfung. Obst & Gemüse (Gössinger, 34 Fragen), Fleischwaren (Hennes, 36 Fragen), Milch (Stessl, 66 Fragen). Milch ist fast die Hälfte — früh anfangen. Alles beschreibend, kaum Rechnen: Verfahren, Apparate, Keime, Grenzwerte. Bei jedem Verfahren dasselbe Raster: Ziel, Prinzip, Apparat, Parameter, Fehler. Achtung: Von TOGV gibt es zwei Katalogfassungen mit leicht verschiedener Nummerierung — arbeite mit der neueren, nach Abschnitten gegliederten." },
    thermo: { short: "Thermo", title: "Technische Thermodynamik",
        note: "27.10. · Vier Wochen nach den anderen dreien, also erst danach ernsthaft angehen. Fertigkeit, kein Wissen: wächst nur durch Rechnen, nicht durch Lesen. Aufgabentypen aus Altklausuren katalogisieren (meist 6–10), eigene Formelsammlung schreiben, Fehlerlogbuch führen, immer mit Einheiten rechnen. Die Aufgaben im Plan sind noch grob — sobald du die Unterlagen schickst, mache ich sie konkret." },
    allergien: { short: "Allerg", title: "Allergien & Unverträglichkeiten",
        note: "Gut in 20–30-Minuten-Fenstern lernbar. Erst Systematik, dann Einzelbilder." },
};
const STUDY_RULES = [
    "Rückwärts von der Altklausur lernen, nicht vorwärts von Folie 1.",
    "Abrufen statt lesen — nach jedem Block leeres Blatt, dann erst vergleichen.",
    "Verteilen statt bündeln: 4 × 90 min schlagen 1 × 6 Stunden am Sonntag.",
    "Fehlerlogbuch für Thermo, immer mit Grund für den Fehler.",
    "Ein Hauptfach, ein Nebenfach, der Rest wartet.",
    "ECTS sind nicht gleich Aufwand — Thermo ist klein und trotzdem der größte Hebel.",
];
const STUDY_NOTES = [
    "Drei Antritte, der dritte ist kommissionell vor einem Senat.",
    "Nicht antreten verbraucht einen Antritt. Bei Krankheit sofort Attest.",
    "Abmelden nur beim ersten Termin, bis 23:59 am dritten Werktag davor.",
    "80 % Anwesenheit bei Übungen und Laborübungen — lässt sich nicht nachlernen.",
];
const STUDY_WEEKS = [
    { n: 0, from: "2026-08-14", to: "2026-08-16", title: "Aufsetzen",
        must: [
            { t: "LEVIS: Anmeldung für alle vier Prüfungen prüfen", m: 20, s: "orga" },
            { t: "Antrittszahlen je Fach nachsehen", m: 15, s: "orga" },
            { t: "Prüfungsformat klären: schriftlich, mündlich, Punkteschlüssel?", m: 20, s: "orga" },
            { t: "Alle Fragenkataloge als Checkliste anlegen", m: 40, s: "orga" },
        ],
        extra: [
            { t: "Lernslots für die nächsten Wochen in den Kalender legen", m: 30, s: "orga" },
            { t: "Prozess: Milch-Katalog überfliegen — 66 Fragen, Umfang begreifen", m: 30, s: "prozess" },
        ] },
    { n: 1, from: "2026-08-17", to: "2026-08-23", title: "Drei Baustellen öffnen",
        must: [
            { t: "MolBio: Antikörper — Aufbau, VDJ, Arten, Produktion", m: 120, s: "molbio" },
            { t: "MolBio: ELISA-Varianten (direkt, indirekt, Sandwich, kompetitiv) skizzieren", m: 90, s: "molbio" },
            { t: "BioChem: Enzyme 1–8 (Grundlagen, LDH, Trypsin)", m: 120, s: "biochem" },
            { t: "BioChem: Enzyme 9–15 (endogene Enzyme, Bräunung, Hydrolasen)", m: 90, s: "biochem" },
            { t: "TOGV: Rohware & Grundlagen + Zerkleinerung/Reinigung (1–9)", m: 120, s: "prozess" },
        ],
        extra: [
            { t: "MolBio: Begriffsliste — erste 12 Begriffe als Karteikarten", m: 45, s: "molbio" },
            { t: "TOGV: Blanchieren, Konglomerate & Schönung (10–13)", m: 75, s: "prozess" },
        ] },
    { n: 2, from: "2026-08-24", to: "2026-08-30", title: "Methoden und Enzyme",
        must: [
            { t: "MolBio: Western Blot, Flow Cytometry, FACS", m: 105, s: "molbio" },
            { t: "MolBio: FISH — Prinzip, Labeling, Inter-/Metaphase, break-apart", m: 105, s: "molbio" },
            { t: "BioChem: Enzyme 16–22 (Proteasen, Lyasen, exogene Enzyme)", m: 120, s: "biochem" },
            { t: "BioChem: Enzyme 23–27 (Lipasen, Glycosidasen, Stärke, Laktase)", m: 90, s: "biochem" },
            { t: "TOGV: Blanchieren & Schönung + Haltbarmachung/Mikrobiologie (10–18)", m: 150, s: "prozess" },
        ],
        extra: [
            { t: "BioChem: Enzymblock komplett frei abrufen", m: 60, s: "biochem" },
            { t: "MolBio: Begriffsliste — Begriffe 13–24", m: 45, s: "molbio" },
        ] },
    { n: 3, from: "2026-08-31", to: "2026-09-06", title: "PCR, Fermentation, Milch beginnen",
        must: [
            { t: "MolBio: PCR, RT-PCR, qRT-PCR — Taqman gegen SYBR green", m: 120, s: "molbio" },
            { t: "MolBio: SPR — Prinzip, Signalverschiebung, Diagramm", m: 75, s: "molbio" },
            { t: "BioChem: Fermentation 28–35 (Grundlagen, Arten, Faktoren)", m: 120, s: "biochem" },
            { t: "BioChem: Fermentation 36–41 (Glykolyse, EMP-Weg, alkoholische Gärung)", m: 120, s: "biochem" },
            { t: "TOGV: Verfahrenstechnik & Konzentrate (19–27)", m: 120, s: "prozess" },
            { t: "Milch: Gefahren & Fremdstoffe (1–13)", m: 105, s: "prozess" },
        ],
        extra: [
            { t: "BioChem: EMP-Weg auf leeres Blatt zeichnen", m: 45, s: "biochem" },
            { t: "TOGV: Destillat-Technologie (28–34)", m: 90, s: "prozess" },
        ] },
    { n: 4, from: "2026-09-07", to: "2026-09-13", title: "Klonierung, Fermentation schließen, Milch",
        must: [
            { t: "MolBio: rekombinante Klonierung, Vektoren, Affinity-Tags", m: 120, s: "molbio" },
            { t: "MolBio: transgene Pflanzen — Ti-Plasmid, Biolistics, Elektroporation", m: 120, s: "molbio" },
            { t: "BioChem: Fermentation 42–48 (Milchsäure, ED-Weg, TCA)", m: 120, s: "biochem" },
            { t: "BioChem: Fermentation 49–54 (Glyoxylat, Säuregärungen, SCOBY)", m: 90, s: "biochem" },
            { t: "TOGV: Destillat-Technologie abschließen (28–34)", m: 90, s: "prozess" },
            { t: "Milch: Mikrobiologie & Kühlung + Verarbeitung (14–34)", m: 150, s: "prozess" },
        ],
        extra: [
            { t: "MolBio: Bioreaktoren, hairy root, CRISPR-Cas9", m: 105, s: "molbio" },
            { t: "TOGV: komplett frei abrufen", m: 60, s: "prozess" },
        ] },
    { n: 5, from: "2026-09-14", to: "2026-09-20", title: "MolBio-Endspurt, Milch fertig",
        must: [
            { t: "MolBio: Bioreaktoren, hairy root, CRISPR nachziehen", m: 105, s: "molbio" },
            { t: "MolBio: alle 38 Fragen durchgehen, Lücken markieren", m: 150, s: "molbio" },
            { t: "MolBio: die zehn wichtigsten Skizzen frei zeichnen", m: 90, s: "molbio" },
            { t: "BioChem: Mikroplastik & Zelltod (55–67)", m: 150, s: "biochem" },
            { t: "Milch: Erzeugnisse & Käsereitechnologie (35–66)", m: 180, s: "prozess" },
        ],
        extra: [
            { t: "MolBio: Begriffsliste komplett abfragen", m: 45, s: "molbio" },
            { t: "BioChem: Gewichtsregulation & Geschmack (68–77)", m: 105, s: "biochem" },
        ] },
    { n: 6, from: "2026-09-21", to: "2026-09-27", title: "Prüfung 1, dann BioChem",
        must: [
            { t: "Mo: MolBio markierte Lücken schließen", m: 120, s: "molbio" },
            { t: "Di: MolBio Skizzen und Begriffe, Sachen für morgen richten", m: 120, s: "molbio" },
            { t: "Mi 23.09.: PRÜFUNG Molekularbiologie 2", m: 15, s: "molbio" },
            { t: "Do: BioChem Gewicht & Geschmack abschließen (68–77)", m: 105, s: "biochem" },
            { t: "Fr: BioChem Enzyme + Fermentation frei abrufen", m: 150, s: "biochem" },
            { t: "Sa: BioChem alle 77 Fragen überfliegen, Lücken markieren", m: 120, s: "biochem" },
            { t: "So: BioChem Lücken gezielt nacharbeiten", m: 120, s: "biochem" },
        ],
        extra: [
            { t: "Fleisch: Grundlagen + Kochpökelerzeugnisse (1–12)", m: 105, s: "prozess" },
        ] },
    { n: 7, from: "2026-09-28", to: "2026-10-04", title: "Prüfung 2 und 3",
        must: [
            { t: "Mo 28.09.: PRÜFUNG Biochemie & Diätetik", m: 15, s: "biochem" },
            { t: "Mo: Fleisch Grundlagen, Kochpökelwaren, Brühwurst (1–17)", m: 150, s: "prozess" },
            { t: "Di: Fleisch frisches Fleisch, Mariniertes, Rohwurst (18–36)", m: 180, s: "prozess" },
            { t: "Mi: TOGV komplett wiederholen", m: 120, s: "prozess" },
            { t: "Do: Milch komplett wiederholen", m: 180, s: "prozess" },
            { t: "Do: alle drei Kataloge überfliegen, Restlücken markieren", m: 90, s: "prozess" },
            { t: "Fr 02.10.: PRÜFUNG Lebensmittelprozesstechnik", m: 15, s: "prozess" },
        ],
        extra: [] },
    { n: 8, from: "2026-10-05", to: "2026-10-11", title: "Thermo: Bestandsaufnahme",
        must: [
            { t: "Thermo: Altklausuren sammeln, Aufgabentypen katalogisieren", m: 90, s: "thermo" },
            { t: "Thermo: eigene Formelsammlung Teil 1 schreiben", m: 90, s: "thermo" },
            { t: "Thermo: Typ 1 und 2 rechnen, Fehlerlogbuch anlegen", m: 120, s: "thermo" },
        ],
        extra: [
            { t: "Thermo: Grundbegriffe und Einheiten auffrischen", m: 60, s: "thermo" },
        ] },
    { n: 9, from: "2026-10-12", to: "2026-10-18", title: "Thermo: Aufgabentypen durcharbeiten",
        must: [
            { t: "Thermo: Typ 3 und 4 rechnen", m: 120, s: "thermo" },
            { t: "Thermo: Typ 5 und 6 rechnen", m: 120, s: "thermo" },
            { t: "Thermo: Formelsammlung vervollständigen", m: 60, s: "thermo" },
            { t: "Thermo: Fehlerlogbuch durchgehen, Muster erkennen", m: 45, s: "thermo" },
        ],
        extra: [
            { t: "Thermo: gemischte Aufgaben ohne Vorlage", m: 90, s: "thermo" },
        ] },
    { n: 10, from: "2026-10-19", to: "2026-10-25", title: "Thermo: unter Zeitdruck",
        must: [
            { t: "Thermo: erste Altklausur unter Prüfungsbedingungen", m: 120, s: "thermo" },
            { t: "Thermo: Fehler aus der Altklausur gezielt nacharbeiten", m: 90, s: "thermo" },
            { t: "Thermo: zweite Altklausur unter Zeitdruck", m: 120, s: "thermo" },
            { t: "Thermo: alle Aufgabentypen einmal frei durchrechnen", m: 120, s: "thermo" },
        ],
        extra: [
            { t: "Thermo: Formelsammlung auswendig reproduzieren", m: 45, s: "thermo" },
        ] },
    { n: 11, from: "2026-10-26", to: "2026-11-01", title: "Thermo-Prüfung",
        must: [
            { t: "Mo: schwächste Aufgabentypen wiederholen", m: 120, s: "thermo" },
            { t: "Mo: Formelsammlung und Taschenrechner richten", m: 20, s: "thermo" },
            { t: "Di 27.10.: PRÜFUNG Technische Thermodynamik", m: 15, s: "thermo" },
        ],
        extra: [] },
];
/* Hochzählen, sobald sich Prüfungen oder Wochen im Programm ändern.
   Beim Laden wird ein älterer gespeicherter Plan dann automatisch ersetzt. */
const STUDY_PLAN_VERSION = 3;
function initStudy() {
    return {
        v: STUDY_PLAN_VERSION,
        exams: STUDY_EXAMS.map((e) => ({ ...e })),
        weeks: STUDY_WEEKS.map((w) => ({
            n: w.n, from: w.from, to: w.to, title: w.title,
            must: w.must.map((t, i) => ({ id: "w" + w.n + "-must-" + i, t: t.t, m: t.m, s: t.s })),
            extra: w.extra.map((t, i) => ({ id: "w" + w.n + "-extra-" + i, t: t.t, m: t.m, s: t.s })),
        })),
    };
}
/* Neue Prüfungstermine in einen vorhandenen Lernplan nachtragen.

   Nicht über eine neue Planversion: Die wirft den ganzen Lernplan weg,
   samt eigener Wochen und abgehakter Aufgaben. Hier kommen nur die
   Termine dazu, die noch fehlen.

   Der Stand-Vermerk macht daraus eine einmalige Sache. Ohne ihn käme
   eine Prüfung, die er bewusst löscht - weil er sie nicht antritt -
   beim nächsten Öffnen wieder zurück. */
function pruefungenNachtragen(study) {
    if (!study || study.pruefStand === STUDY_EXAMS_STAND)
        return study;
    const da = study.exams || [];
    const fehlen = STUDY_EXAMS.filter((e) => !da.some((x) => x.id === e.id));
    return {
        ...study,
        pruefStand: STUDY_EXAMS_STAND,
        exams: [...da, ...fehlen.map((e) => ({ ...e }))],
    };
}
const DEFAULT_STATE = {
    blocks: [],
    todos: [],
    routines: [
        { id: "r1", title: "Bouldern", cat: "training" },
        { id: "r2", title: "Krafttraining", cat: "training" },
        { id: "r3", title: "Lernblock", cat: "fokus" },
        { id: "r4", title: "Lesen", cat: "privat" },
        { id: "r-huefte", title: "Hüfte dehnen (3 min)", cat: "training", taeglich: true },
    ],
    checks: {},
    template: [],
    materialized: {},
    projects: [],
    studyDone: {},
    study: null,
    training: null,
    recipes: [],
    /* Erinnerungen laufen im Gerät selbst, ohne fremden Dienst */
    notify: { an: false, vorlauf: 10 },
    /* Tagesverse: der zuletzt gezeigte Tag und die Sammlung der gelesenen */
    bibel: { zuletzt: "", gelesen: [] },
    /* Abendplanung, je geplantem Tag: { fertig, vorsatz, habits: [id] } */
    abend: {},
    /* Taktikaufgaben: gelöst, versucht, laufende und beste Serie */
    schach: { ...SCHACH_LEER },
    kurse: {},
    updatedAt: 0,
};
/* ════════════════════════════════════════════════════════════
   Hauptkomponente
════════════════════════════════════════════════════════════ */
function PlannerApp() {
    var _a, _b;
    const today = useMemo(() => new Date(), []);
    const [weekStart, setWeekStart] = useState(() => mondayOf(new Date()));
    const [selectedDay, setSelectedDay] = useState(() => dayKey(new Date()));
    const [state, setState] = useState(DEFAULT_STATE);
    const [loaded, setLoaded] = useState(false);
    const [external, setExternal] = useState([]);
    /* Dieselben Termine, aber für die Erinnerungen: zwei Wochen voraus und
       auch dann noch da, wenn die Anmeldung bei Google abgelaufen ist */
    const [vorrat, setVorrat] = useState(vorratLesen);
    const vorratMerken = useCallback((von, anzahl, gelesen) => setVorrat((alt) => {
        const neu = vorratDazu(alt, von, anzahl, gelesen, Date.now());
        vorratSchreiben(neu);
        return neu;
    }), []);
    const vorratVergessen = () => {
        vorratSchreiben(null);
        setVorrat({ stand: 0, tage: {} });
    };
    const [sync, setSync] = useState({ status: "idle", msg: "" });
    const [view, setView] = useState(START_BEREICH);
    /* Lernen-Tab: "trainer" (Prüfungstrainer) oder "plan" (Lernplan) */
    const [lernTeil, setLernTeil] = useState("trainer");
    const [weekIdx, setWeekIdx] = useState(() => {
        const t = dayKey(new Date());
        const i = STUDY_WEEKS.findIndex((w) => t >= w.from && t <= w.to);
        return i === -1 ? (t < STUDY_WEEKS[0].from ? 0 : STUDY_WEEKS.length - 1) : i;
    });
    const [panel, setPanel] = useState("todos");
    const [editor, setEditor] = useState(null);
    /* Rezepte: geöffnet zum Lesen bzw. zum Bearbeiten (jeweils die id) */
    const [recipeOpen, setRecipeOpen] = useState(null);
    const [recipeEdit, setRecipeEdit] = useState(null);
    /* Tagesvers: offen, solange er nicht weggetippt wurde */
    const [versOffen, setVersOffen] = useState(false);
    /* Abendplanung für morgen */
    /* Rezept aus eingefügtem Text übernehmen */
    const [recipePaste, setRecipePaste] = useState(false);
    /* Suche über alle Tabs */
    const [sucheOffen, setSucheOffen] = useState(false);
    const [mehrOffen, setMehrOffen] = useState(false);
    const [recipeFilter, setRecipeFilter] = useState("alle");
    const [recipeQuery, setRecipeQuery] = useState("");
    const [recipeKi, setRecipeKi] = useState(false);
    const [pendingTodo, setPendingTodo] = useState(null);
    const [celebration, setCelebration] = useState(null);
    const [manualPick, setManualPick] = useState(null);
    const [detailId, setDetailId] = useState(null);
    const [cloud, setCloud] = useState({ state: "off", msg: "" });
    /* Das gemerkte Konto als Zustand, damit der Wechsel-Knopf auftaucht,
       sobald eines bekannt ist — localStorage allein löst kein Neuzeichnen aus */
    const [kontoName, setKontoName] = useState(() => gcKonto());
    /* Nach jedem Abgleich oder Kalenderabruf nachsehen, ob nun eines bekannt ist */
    useEffect(() => {
        const jetzt = gcKonto();
        setKontoName((alt) => (alt === jetzt ? alt : jetzt));
    });
    const cloudRef = useRef({ armed: false, timer: null, offen: false });
    /* Wann zuletzt von selbst abgeglichen wurde - gegen zu häufiges Nachfragen */
    const autoSyncRef = useRef(0);
    const undoRef = useRef([]);
    /* Ob der Fokus-Wecker klingeln darf. Als Ref, weil advanceFocus sonst
       bei jeder Änderung neu gebaut würde. */
    const tonRef = useRef(true);
    const [canUndo, setCanUndo] = useState(false);
    const [timer, setTimer] = useState(() => {
        try {
            const raw = localStorage.getItem(TIMER_KEY);
            return raw ? JSON.parse(raw) : null;
        }
        catch (e) {
            return null;
        }
    });
    const [beat, setBeat] = useState(0);
    const [zoom, setZoom] = useState("normal");
    /* Am Handy drei Tage statt fünf: Bei 375 Pixeln Breite blieben für
       eine Spalte 62 Pixel - zwei überschneidende Termine also 27, und
       jeder Titel endete nach vier Buchstaben. Drei Tage geben gut 100
       Pixel je Spalte, und damit steht wieder etwas Lesbares darin. */
    const [cols, setCols] = useState(() => spaltenFuerBreite(typeof window !== "undefined" ? window.innerWidth : 1200));
    const [viewH, setViewH] = useState(() => (typeof window !== "undefined" ? window.innerHeight : 800));
    const [viewW, setViewW] = useState(() => (typeof window !== "undefined" ? window.innerWidth : 1200));
    const [now, setNow] = useState(new Date());
    const gridRef = useRef(null);
    /* Das Routinenband unter dem Raster. Das Raster misst seine Höhe,
       um sie sich nicht selbst zu nehmen. */
    const bandRef = useRef(null);
    const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart]);
    const todayKey = dayKey(today);
    /* Uhr. Läuft die App im Hintergrund, hält das Gerät den Takt an - beim
       Zurückkehren daher sofort nachziehen. Sonst bliebe die App nach
       Mitternacht auf dem gestrigen Tag stehen und der Tagesvers käme nicht. */
    useEffect(() => {
        const t = setInterval(() => setNow(new Date()), 60000);
        const beiRueckkehr = () => {
            if (document.visibilityState === "visible")
                setNow(new Date());
        };
        document.addEventListener("visibilitychange", beiRueckkehr);
        return () => {
            clearInterval(t);
            document.removeEventListener("visibilitychange", beiRueckkehr);
        };
    }, []);
    /* Bildschirmhöhe für die Maßstabsberechnung */
    useEffect(() => {
        const on = () => { setViewH(window.innerHeight); setViewW(window.innerWidth); };
        window.addEventListener("resize", on);
        return () => window.removeEventListener("resize", on);
    }, []);
    const visibleDays = useMemo(() => tagesFenster(days, cols, selectedDay), [cols, days, selectedDay]);
    /* Fester Maßstab statt "ganzer Tag auf einen Blick". Der gequetschte
       Tag war der Grund, warum 15 und 30 Minuten gleich hoch aussahen:
       17 Stunden auf halber Bildschirmhöhe sind 0,4 px je Minute, ein
       Viertelstundenblock also 6 px - unlesbar, weshalb eine Mindesthöhe
       von 16 px alles unter einer Dreiviertelstunde gleich groß machte.
       Jetzt gilt eine feste Höhe und das Raster scrollt, so wie es jeder
       gewohnte Kalender hält. 0,9 px je Minute sind 54 px je Stunde. */
    const ppm = zoom === "klein" ? 0.6 : zoom === "gross" ? 1.4 : 0.9;
    /* Am Handy nimmt das Raster mehr als die Haelfte des Schirms: To-dos
       und Projekte stehen darunter und sind einen Daumen weit entfernt,
       das Raster dagegen ist der Grund, warum man die Seite aufmacht. */
    const gridMaxH = Math.round(Math.max(320, viewH * 0.72));
    /* Laden */
    useEffect(() => {
        (async () => {
            let planErneuert = false;
            let trainErneuert = false;
            let pruefNeu = false;
            try {
                const r = await window.storage.get(STORE_KEY);
                if (r === null || r === void 0 ? void 0 : r.value) {
                    const loaded = { ...DEFAULT_STATE, ...JSON.parse(r.value) };
                    if (!loaded.training || loaded.training.v !== TRAINING_VERSION) {
                        loaded.training = migrateTraining(loaded.training);
                        trainErneuert = true;
                    }
                    /* Physio: 3 Minuten Hüfte, jeden Tag */
                    if (trainErneuert && !(loaded.routines || []).some((r) => /h(ü|ue)fte/i.test(r.title || ""))) {
                        loaded.routines = [...(loaded.routines || []),
                            { id: "r-huefte", title: "Hüfte dehnen (3 min)", cat: "training", taeglich: true }];
                    }
                    if (!loaded.study || loaded.study.v !== STUDY_PLAN_VERSION) {
                        loaded.study = initStudy();
                        loaded.studyDone = {};
                        planErneuert = true;
                    }
                    else {
                        /* Plan bleibt stehen, nur fehlende Prüfungen dazu */
                        const mitPruef = pruefungenNachtragen(loaded.study);
                        if (mitPruef !== loaded.study) {
                            loaded.study = mitPruef;
                            pruefNeu = true;
                        }
                    }
                    applyCats(loaded.cats);
                    DARK = (loaded.theme || "dark") === "dark";
                    setState(loaded);
                }
                else {
                    setState({ ...DEFAULT_STATE, study: initStudy(), training: initTraining() });
                }
            }
            catch {
                setState({ ...DEFAULT_STATE, study: initStudy(), training: initTraining() });
            }
            if (planErneuert) {
                setSync({ status: "ok", msg: "Lernplan auf den neuen Stand gebracht" });
                }
                if (trainErneuert) {
                    setSync({ status: "ok", msg: "Trainingsplan erweitert — Einheiten bleiben erhalten" });
            }
            if (pruefNeu) {
                setSync({ status: "ok", msg: "Neue Prüfungstermine im Lernplan" });
            }
            setLoaded(true);
        })();
    }, []);
    /* Speichern */
    const undo = () => {
        const prev = undoRef.current.pop();
        if (!prev) {
            setCanUndo(false);
            return;
        }
        setState(prev);
        window.storage.set(STORE_KEY, JSON.stringify(prev)).catch(() => { });
        setCanUndo(undoRef.current.length > 0);
        buzz(10);
    };
    /* Nur lokal sichern - ohne Rückspielen in die Cloud */
    const persistLocal = useCallback((next) => {
        setState(next);
        window.storage.set(STORE_KEY, JSON.stringify(next)).catch(() => { });
    }, []);
    /* optionen.undo === false: Änderung wird gesichert und abgeglichen, kommt
       aber nicht in den Rückgängig-Speicher. Für Dinge, die die App von selbst
       tut - "Rückgängig" soll immer die letzte eigene Handlung zurücknehmen. */
    const persist = useCallback((nextOrFn, optionen) => {
        const mitUndo = !(optionen && optionen.undo === false);
        setState((prev) => {
            if (mitUndo) {
                undoRef.current.push(prev);
                if (undoRef.current.length > 25)
                    undoRef.current.shift();
                setCanUndo(true);
            }
            const jetzt = Date.now();
            const base = typeof nextOrFn === "function" ? nextOrFn(prev) : nextOrFn;
            /* Jeden geänderten Eintrag stempeln und jeden entfernten vermerken,
               damit der Abgleich später Eintrag für Eintrag zusammenführen kann
               statt den ganzen Stand des anderen Geräts wegzuwerfen. */
            const next = { ...stempeln(prev, base, jetzt), updatedAt: jetzt };
            window.storage.set(STORE_KEY, JSON.stringify(next)).catch(() => { });
            if (cloudRef.current.armed) {
                clearTimeout(cloudRef.current.timer);
                /* Merken, dass noch etwas hochzuladen ist - solange darf der
                   selbsttätige Abgleich nichts herunterladen, sonst käme der
                   fremde Stand über die eigenen frischen Änderungen */
                cloudRef.current.offen = true;
                cloudRef.current.timer = setTimeout(() => {
                    /* Erst lesen, dann zusammenführen, dann schreiben. Ein
                       blindes Überschreiben würde löschen, was das andere Gerät
                       in der Zwischenzeit eingetragen hat. */
                    driveLoad()
                        .then((fremd) => {
                        const ziel = fremd
                            ? zusammenfuehren(next, { ...DEFAULT_STATE, ...fremd })
                            : next;
                        return driveSave(ziel).then(() => ziel);
                    })
                        .then((ziel) => {
                        cloudRef.current.offen = false;
                        /* Kam vom anderen Gerät etwas mit, hier hereinnehmen -
                           gegen den frischesten Stand, nicht gegen den von vorhin. */
                        if (!inhaltGleich(ziel, next)) {
                            setState((jetzigerStand) => {
                                const zusammen = zusammenfuehren(jetzigerStand, ziel);
                                window.storage.set(STORE_KEY, JSON.stringify(zusammen)).catch(() => { });
                                return zusammen;
                            });
                        }
                        setCloud({ state: "ok", msg: "gesichert " + new Date().toLocaleTimeString("de-AT", { hour: "2-digit", minute: "2-digit" }) });
                    })
                        .catch((e) => {
                        cloudRef.current.offen = false;
                        setCloud({ state: "error", msg: e.message });
                    });
                }, 4000);
            }
            return next;
        });
    }, []);
    /* Prüfungstrainer: Schreibt er etwas in den Gerätespeicher, kommt es in
       den Stand und wird mit abgeglichen. Er läuft in einem eigenen Rahmen,
       deshalb meldet der Browser das hier als "storage". */
    useEffect(() => {
        let uhr = 0;
        const gemeldet = (e) => {
            if (e.key !== TRAINER_ABLAGE)
                return;
            clearTimeout(uhr);
            uhr = setTimeout(() => persist((prev) => ({
                ...prev, trainer: trainerMischen(prev.trainer, trainerLesen()),
            }), { undo: false }), 1500);
        };
        window.addEventListener("storage", gemeldet);
        return () => {
            clearTimeout(uhr);
            window.removeEventListener("storage", gemeldet);
        };
    }, [persist]);
    /* Und umgekehrt: Was vom anderen Gerät kommt, bekommt der Trainer. */
    useEffect(() => {
        if (!loaded || !state.trainer)
            return;
        const hier = trainerLesen();
        const neu = trainerMischen(hier, state.trainer);
        if (stabil(neu) !== stabil(hier)) {
            try {
                localStorage.setItem(TRAINER_ABLAGE, JSON.stringify(neu));
            }
            catch (e) { }
        }
    }, [loaded, state.trainer]);
    /* Kalender holen */
    const fetchCal = useCallback(async () => {
        setSync({ status: "loading", msg: "Kalender wird gelesen…" });
        try {
            const gelesen = await loadCalendar(weekStart);
            const evs = gelesen.termine;
            setExternal(evs);
            vorratMerken(weekStart, 7, gelesen);
            setSync({
                status: gcUebersprungen.length ? "error" : "ok",
                msg: (evs.length ? `${evs.length} Termine geladen` : "Keine Termine in dieser Woche")
                    + (gcUebersprungen.length ? ` · ${gcUebersprungen.join(", ")} nicht erreichbar` : ""),
            });
            cloudRef.current.armed = true;
        }
        catch (err) {
            setSync({ status: "error", msg: gcConfigured() ? ("Kalender: " + err.message) : "Keine Google-Client-ID hinterlegt — siehe SETUP.md" });
        }
    }, [weekStart, vorratMerken]);
    useEffect(() => {
        const keys = Array.from({ length: 7 }, (_, i) => dayKey(addDays(weekStart, i)));
        setSelectedDay((cur) => (keys.includes(cur) ? cur : keys.includes(todayKey) ? todayKey : keys[0]));
    }, [weekStart, todayKey]);
    /* Kalender selbsttätig laden, solange die Anmeldung gilt.
       Ohne gültiges Token passiert nichts - sonst ginge beim Start ein Fenster auf. */
    useEffect(() => {
        if (!loaded || !gcConfigured())
            return;
        if (!gcHasToken()) {
            setExternal([]);
            return;
        }
        let abgebrochen = false;
        setSync({ status: "loading", msg: "Kalender wird gelesen…" });
        loadCalendar(weekStart)
            .then((gelesen) => {
            vorratMerken(weekStart, 7, gelesen);
            if (abgebrochen)
                return;
            const evs = gelesen.termine;
            setExternal(evs);
            setSync({
                status: gcUebersprungen.length ? "error" : "ok",
                msg: (evs.length ? `${evs.length} Termine` : "keine Termine")
                    + (gcUebersprungen.length ? ` · ${gcUebersprungen.join(", ")} nicht erreichbar` : ""),
            });
            cloudRef.current.armed = true;
        })
            .catch(() => { if (!abgebrochen)
            setSync({ status: "idle", msg: "" }); });
        return () => { abgebrochen = true; };
    }, [loaded, weekStart, vorratMerken]);
    /* Vorlage: automatische Einträge einmal pro Woche anlegen */
    useEffect(() => {
        var _a;
        if (!loaded)
            return;
        const wk = dayKey(weekStart);
        if ((_a = state.materialized) === null || _a === void 0 ? void 0 : _a[wk])
            return;
        const auto = (state.template || []).filter((t) => t.auto);
        if (auto.length === 0)
            return;
        const fresh = auto
            .map((t) => ({
            id: uid(),
            day: dayKey(addDays(weekStart, t.weekday)),
            start: t.start, dur: t.dur, title: t.title, cat: t.cat,
            tplId: t.id, synced: false,
        }))
            .filter((b) => !state.blocks.some((x) => x.day === b.day && x.tplId === b.tplId));
        persist({
            ...state,
            blocks: [...state.blocks, ...fresh],
            materialized: { ...state.materialized, [wk]: true },
        });
    }, [loaded, weekStart, state, persist]);
    const weekKeys = useMemo(() => Array.from({ length: 7 }, (_, i) => dayKey(addDays(weekStart, i))), [weekStart]);
    const applyTemplate = () => {
        const fresh = (state.template || [])
            .map((t) => ({
            id: uid(), day: weekKeys[t.weekday],
            start: t.start, dur: t.dur, title: t.title, cat: t.cat,
            tplId: t.id, synced: false,
        }))
            .filter((b) => !state.blocks.some((x) => x.day === b.day && x.tplId === b.tplId));
        if (fresh.length === 0) {
            setSync({ status: "ok", msg: "Vorlage steht schon in dieser Woche" });
            return;
        }
        persist({
            ...state,
            blocks: [...state.blocks, ...fresh],
            materialized: { ...state.materialized, [dayKey(weekStart)]: true },
        });
        setSync({ status: "ok", msg: `${fresh.length} Blöcke aus der Vorlage übernommen` });
    };
    const saveWeekAsTemplate = () => {
        const mine = state.blocks.filter((b) => weekKeys.includes(b.day) && b.title);
        if (mine.length === 0) {
            setSync({ status: "error", msg: "Diese Woche enthält keine eigenen Blöcke" });
            return;
        }
        const tpl = mine.map((b) => ({
            id: uid(),
            weekday: weekKeys.indexOf(b.day),
            start: b.start, dur: b.dur, title: b.title, cat: b.cat,
            auto: true,
        }));
        const linked = state.blocks.map((b) => {
            const i = mine.findIndex((m) => m.id === b.id);
            return i === -1 ? b : { ...b, tplId: tpl[i].id };
        });
        persist({
            ...state, template: tpl, blocks: linked,
            materialized: { ...state.materialized, [dayKey(weekStart)]: true },
        });
        setSync({ status: "ok", msg: `Vorlage aus ${tpl.length} Blöcken gesichert` });
    };
    const removeTemplateEntry = (id) => persist((prev) => ({ ...prev, template: prev.template.filter((t) => t.id !== id) }));
    const toggleTemplateAuto = (id) => persist({
        ...state,
        template: state.template.map((t) => (t.id === id ? { ...t, auto: !t.auto } : t)),
    });
    /* Block als wöchentlich markieren / lösen */
    const toggleRepeat = (block) => {
        const existing = block.tplId && state.template.find((t) => t.id === block.tplId);
        if (existing) {
            persist({
                ...state,
                template: state.template.filter((t) => t.id !== block.tplId),
                blocks: state.blocks.map((b) => (b.id === block.id ? { ...b, tplId: null } : b)),
            });
            setEditor((e) => (e ? { ...e, tplId: null } : e));
            return;
        }
        const tid = uid();
        const entry = {
            id: tid, weekday: Math.max(0, weekKeys.indexOf(block.day)),
            start: block.start, dur: block.dur,
            title: block.title || "Ohne Titel", cat: block.cat, auto: true,
        };
        persist({
            ...state,
            template: [...state.template, entry],
            blocks: state.blocks.map((b) => (b.id === block.id ? { ...b, tplId: tid } : b)),
        });
        setEditor((e) => (e ? { ...e, tplId: tid } : e));
    };
    /* Ganze Woche in den Kalender schreiben */
    const syncWeek = async () => {
        const open = state.blocks.filter((b) => weekKeys.includes(b.day) && b.title && !b.synced);
        if (open.length === 0) {
            setSync({ status: "ok", msg: "Alles schon im Kalender" });
            return;
        }
        let ok = 0;
        const ids = {};
        for (let i = 0; i < open.length; i++) {
            setSync({ status: "loading", msg: `Schreibe ${i + 1} von ${open.length}…` });
            try {
                const gid = await pushToCalendar(open[i]);
                ids[open[i].id] = gid || open[i].gcalId || null;
                ok++;
            }
            catch {
                /* einzelner Fehler stoppt den Rest nicht */
            }
        }
        persist((prev) => ({
            ...prev,
            blocks: prev.blocks.map((b) => Object.prototype.hasOwnProperty.call(ids, b.id)
                ? { ...b, synced: true, gcalId: ids[b.id] }
                : b),
        }));
        setSync(ok === open.length
            ? { status: "ok", msg: `${ok} Blöcke im Kalender` }
            : { status: "error", msg: `${ok} von ${open.length} geschrieben. Rest nochmal versuchen.` });
    };
    /* Projekte */
    const addProject = (title, cat, target) => persist((prev) => ({
        ...prev,
        projects: [...(prev.projects || []), { id: uid(), title, cat, target }],
    }));
    const removeProject = (id) => persist((prev) => ({
        ...prev,
        projects: (prev.projects || []).filter((p) => p.id !== id),
        blocks: prev.blocks.map((b) => (b.projectId === id ? { ...b, projectId: null } : b)),
    }));
    const setProjectTarget = (id, target) => persist((prev) => ({
        ...prev,
        projects: (prev.projects || []).map((p) => (p.id === id ? { ...p, target } : p)),
    }));
    /* Projekt zusätzlich im Lernen-Tab zeigen */
    const toggleProjectLearn = (id) => persist((prev) => ({
        ...prev,
        projects: (prev.projects || []).map((p) => (p.id === id ? { ...p, imLernen: !p.imLernen } : p)),
    }));
    /* ── Erinnerungen ───────────────────────────────────────
       Was wann klingelt, rechnet hinweisListe() aus, und hinweiseStellen()
       bringt es dorthin, wo geklingelt wird. Hier steht nur, wer es
       einschaltet und wann neu gestellt wird. */
    const notify = state.notify || DEFAULT_STATE.notify;
    const setNotify = (patch) => persist((prev) => ({
        ...prev,
        notify: { ...DEFAULT_STATE.notify, ...(prev.notify || {}), ...patch },
    }));
    const [geraetWahl, setGeraetWahl] = useState(erinnernGemerkt);
    const erinnern = geraetWahl ? geraetWahl === "an" : !!notify.an;
    const erinnernSetzen = (an) => {
        const wahl = an ? "an" : "aus";
        try {
            localStorage.setItem(ERINNERN_KEY, wahl);
        }
        catch (e) { }
        setGeraetWahl(wahl);
    };
    /* In der eigenen App entscheidet der Android-Wecker, nicht der
       Browser: Dort gibt es die Notification-Schnittstelle gar nicht,
       und ohne diese Abfrage stünde hier "Dieser Browser kann keine
       Hinweise anzeigen" - obwohl er es über Android sehr wohl kann. */
    const rechtLesen = () => weckerNativ()
        ? (weckerErlaubt() ? "granted" : "default")
        : (typeof Notification !== "undefined" ? Notification.permission : "unsupported");
    const [notifyRecht, setNotifyRecht] = useState(rechtLesen);
    const [rechtFrage, setRechtFrage] = useState(false);
    /* Erlauben und verbieten lässt sich auch in den Einstellungen des
       Geräts. Kommt man von dort zurück, noch einmal nachsehen. */
    useEffect(() => {
        const nachsehen = () => {
            if (document.visibilityState === "visible")
                setNotifyRecht(rechtLesen());
        };
        document.addEventListener("visibilitychange", nachsehen);
        return () => document.removeEventListener("visibilitychange", nachsehen);
    }, []);
    const notifyAnschalten = async () => {
        const w = weckerNativ();
        if (w && !weckerErlaubt()) {
            /* Android fragt in einem eigenen Fenster, und das bleibt offen,
               solange der Mensch davor überlegt. Früher wurde nach einer
               halben Sekunde ein einziges Mal nachgesehen - da war noch gar
               nichts angetippt, und die Erinnerungen blieben aus. */
            setRechtFrage(true);
            try {
                w.erlaubnisAnfragen();
            }
            catch (e) { }
            for (let i = 0; i < 240 && !weckerErlaubt(); i++)
                await new Promise((weiter) => setTimeout(weiter, 500));
            setRechtFrage(false);
        }
        else if (!w && typeof Notification !== "undefined" && Notification.permission === "default") {
            try {
                await Notification.requestPermission();
            }
            catch (e) { /* Nutzer hat abgelehnt oder Browser blockt */ }
        }
        const recht = rechtLesen();
        setNotifyRecht(recht);
        if (recht === "granted")
            erinnernSetzen(true);
    };
    /* null heißt: noch nicht gestellt */
    const [hinweisStand, setHinweisStand] = useState({ kommend: null, fehler: "" });
    /* Zählt hoch, wenn auf Wunsch neu gestellt werden soll */
    const [neuStellen, setNeuStellen] = useState(0);
    /* Alles, was stellt oder absagt, geht der Reihe nach. Überholte eine
       ältere Meldung die neuere, stünde beim Dienst wieder der alte Plan. */
    const stellReihe = useRef(Promise.resolve());
    const anstellen = (was) => {
        stellReihe.current = stellReihe.current.then(was)
            .catch((e) => console.warn("Erinnerungen:", e && e.message));
    };
    /* Aus heißt aus — auch für das, was noch von früher gestellt ist: Lange
       hat das Ausschalten nur verhindert, dass Neues dazukommt. */
    useEffect(() => {
        if (!loaded || erinnern)
            return;
        setHinweisStand({ kommend: null, fehler: "" });
        anstellen(hinweiseAbstellen);
    }, [loaded, erinnern]);
    /* ── Rezepte ────────────────────────────────────────── */
    /* Immer frisch aus dem Zustand lesen, damit die Sheets Änderungen sofort zeigen */
    const offenesRezept = (state.recipes || []).find((r) => r.id === recipeOpen) || null;
    const bearbeitetesRezept = (state.recipes || []).find((r) => r.id === recipeEdit) || null;
    const addRecipe = () => {
        const r = {
            id: uid(), title: "", cat: "hauptgericht",
            portions: 2, timeMin: 30,
            ingredients: [{ id: uid(), amount: "", unit: "g", name: "" }],
            steps: [""],
            /* leer heißt: aus den Zutaten rechnen */
            kcal: "", kh: "", protein: "", fett: "",
            createdAt: Date.now(),
        };
        persist((prev) => ({ ...prev, recipes: [r, ...(prev.recipes || [])] }));
        setRecipeEdit(r.id);
    };
    /* patch darf eine Funktion sein - siehe updateBlock */
    const updateRecipe = (id, patch) => persist((prev) => ({
        ...prev,
        recipes: (prev.recipes || []).map((r) => (r.id === id
            ? { ...r, ...(typeof patch === "function" ? patch(r) : patch) }
            : r)),
    }));
    const removeRecipe = (id) => persist((prev) => ({
        ...prev,
        recipes: (prev.recipes || []).filter((r) => r.id !== id),
    }));
    /* ── Bibelverse ─────────────────────────────────────── */
    const bibel = state.bibel || { zuletzt: "", gelesen: [] };
    /* Der Tag kommt aus der laufenden Uhr, nicht aus dem beim Start
       festgehaltenen Datum - sonst bliebe eine über Nacht offene App auf
       dem Vers von gestern stehen. */
    const bibelTag = dayKey(now);
    const tagesVers = useMemo(() => versDesTages(bibelTag), [bibelTag]);
    /* Einmal am Tag, beim ersten Öffnen. Wartet auf den geladenen Stand -
       sonst blitzte der Vers auch dann auf, wenn er heute schon dran war,
       weil "zuletzt" im frischen Zustand noch leer ist.
       Der Eintrag wird gleich beim Zeigen gesichert, nicht erst beim
       Wegtippen: so kommt er verlässlich genau einmal. */
    useEffect(() => {
        if (!loaded || !tagesVers || bibel.zuletzt === bibelTag)
            return;
        setVersOffen(true);
        persist((prev) => {
            const alt = prev.bibel || { zuletzt: "", gelesen: [] };
            if (alt.zuletzt === bibelTag)
                return prev;
            const ohneHeute = (alt.gelesen || []).filter((g) => g.datum !== bibelTag);
            return {
                ...prev,
                bibel: {
                    zuletzt: bibelTag,
                    gelesen: [{
                            datum: bibelTag, kap: tagesVers.kap,
                            vers: tagesVers.vers, text: tagesVers.text,
                        }, ...ohneHeute],
                },
            };
        }, { undo: false });
    }, [loaded, tagesVers, bibelTag, bibel.zuletzt, persist]);
    /* ── Schach ─────────────────────────────────────────── */
    const schachStand = schachStandAngleichen(state.schach);
    /* sauber = ohne falschen Zug und ohne gezeigte Lösung. Nur das
       zählt für die Serie - sonst wäre sie geschenkt.

       Die Wertung bewegt sich wie eine Elo-Zahl, damit die Aufgaben von
       selbst zu deinem Niveau passen. Gelöste Aufgaben werden vermerkt,
       damit dieselbe nicht zweimal kommt. */
    const schachErgebnis = (nr, sauber) => persist((prev) => {
        const alt = schachStandAngleichen(prev.schach);
        const liste = aufgabenListe();
        const schwere = liste[nr] ? liste[nr].wertung : alt.wertung;
        const neueWertung = wertungNeu(alt.wertung, schwere, sauber);
        const serie = sauber ? alt.serie + 1 : 0;
        const erledigt = (nr >= 0 && alt.erledigt.indexOf(nr) === -1)
            ? [...alt.erledigt, nr] : alt.erledigt;
        return {
            ...prev,
            schach: {
                wertung: neueWertung,
                geloest: alt.geloest + (sauber ? 1 : 0),
                versucht: alt.versucht + 1,
                serie: serie,
                besteSerie: Math.max(alt.besteSerie || 0, serie),
                erledigt: erledigt,
                zuletzt: { delta: neueWertung - alt.wertung, sauber: sauber },
                fassung: alt.fassung,
            },
        };
    }, { undo: false });
    /* Die Stufe des Computergegners merken - sie soll beim nächsten Mal
       noch gelten. Ohne Undo: eine Einstellung gehört nicht in den
       Verlauf der Änderungen. */
    const schachStufe = (k) => persist((prev) => ({
        ...prev,
        schach: { ...schachStandAngleichen(prev.schach), botStufe: k },
    }), { undo: false });
    /* Eigener Schalter, getrennt vom Weckton des Fokus-Timers
       (state.notify.ton): Man will vielleicht den Wecker hören, aber
       keine Klickgeräusche - oder genau umgekehrt. */
    const schachTon = (an) => persist((prev) => ({
        ...prev,
        schach: { ...schachStandAngleichen(prev.schach), ton: !!an },
    }), { undo: false });
    const schachAnalyseStufe = (k) => persist((prev) => ({
        ...prev,
        schach: { ...schachStandAngleichen(prev.schach), analyseStufe: k },
    }), { undo: false });
    /* Wenn wirklich alle Aufgaben durch sind: die Liste leeren, Wertung
       und Serien bleiben stehen - die sind ja verdient. */
    const schachZuruecksetzen = () => persist((prev) => ({
        ...prev,
        schach: { ...schachStandAngleichen(prev.schach), erledigt: [] },
    }), { undo: false });
    /* ── Postfach ───────────────────────────────────────── */
    /* Zählt hoch, wenn der Schlüssel gesetzt wird - sonst müsste man die
       App neu starten, damit das Abfragen anläuft. */
    const [postKeyStand, setPostKeyStand] = useState(0);
    const [mails, setMails] = useState([]);
    const [postFehler, setPostFehler] = useState("");
    /* Beim Öffnen holen und danach beim Zurückkehren zur App. Die App
       fragt nach, statt dass der Dienst sie weckt - in einer WebView
       gibt es keinen Weg, von außen hereinzurufen. */
    useEffect(() => {
        if (!loaded || !postfachMoeglich())
            return;
        let weg = false;
        const holen = () => {
            if (document.visibilityState !== "visible")
                return;
            postfachHolen()
                .then((m) => { if (!weg) { setMails(m); setPostFehler(""); } })
                .catch((e) => { if (!weg) setPostFehler(e.message); });
        };
        holen();
        document.addEventListener("visibilitychange", holen);
        const takt = setInterval(holen, 5 * 60000);
        return () => {
            weg = true;
            document.removeEventListener("visibilitychange", holen);
            clearInterval(takt);
        };
    }, [loaded, postKeyStand]);
    /* ── Assistent ──────────────────────────────────────── */
    const [assiOffen, setAssiOffen] = useState(false);
    /* Führt einen Werkzeugaufruf aus. Alles läuft über dieselben
       Funktionen wie eine Eingabe von Hand - also auch über denselben
       Rückgängig-Speicher. Was der Assistent anlegt, lässt sich
       genauso zurücknehmen wie das Eigene. */
    const assiAnlegen = (name, ein) => {
        const kat = (k) => (catsNow[k] ? k : "fokus");
        if (name === "termin_anlegen") {
            const tag = String(ein.tag || "");
            if (!/^\d{4}-\d{2}-\d{2}$/.test(tag))
                return { ok: false, meldung: "Das Datum muss JJJJ-MM-TT sein." };
            const start = Math.max(0, Math.min(23 * 60, Number(ein.start) || 0));
            const dur = Math.max(15, Math.min(12 * 60, Number(ein.dauer) || 60));
            addBlock(tag, start, { dur: dur, title: String(ein.titel || "").slice(0, 120), cat: kat(ein.kategorie), stillAnlegen: true });
            return { ok: true, beschreibung: ein.titel + " am " + datumKurz(tag) + " um " + minsToLabel(start) };
        }
        if (name === "aufgabe_anlegen") {
            const est = Math.max(0, Math.min(8 * 60, Number(ein.dauer) || 0));
            addTodo(String(ein.titel || "").slice(0, 120), kat(ein.kategorie), est || undefined);
            return { ok: true, beschreibung: "Aufgabe: " + ein.titel };
        }
        if (name === "gewohnheit_anlegen") {
            const zeit = zeitInMinuten(ein.zeit) === null ? "" : String(ein.zeit).trim();
            const id = uid();
            persist((prev) => ({
                ...prev,
                routines: [...(prev.routines || []), {
                        id: id, title: String(ein.titel || "").slice(0, 80),
                        cat: kat(ein.kategorie), taeglich: true, zeit: zeit,
                    }],
            }));
            return { ok: true, beschreibung: "Gewohnheit: " + ein.titel + (zeit ? " um " + zeit : "") };
        }
        if (name === "pruefung_anlegen") {
            const datum = String(ein.datum || "");
            if (!/^\d{4}-\d{2}-\d{2}$/.test(datum))
                return { ok: false, meldung: "Das Datum muss JJJJ-MM-TT sein." };
            updateStudy((st) => ({
                ...st,
                exams: [...(st.exams || []), { id: uid(), title: String(ein.titel || "").slice(0, 80), date: datum }],
            }));
            return { ok: true, beschreibung: "Prüfung: " + ein.titel + " am " + datumKurz(datum) };
        }
        return { ok: false, meldung: "Unbekanntes Werkzeug: " + name };
    };
    /* ── Suche ──────────────────────────────────────────── */
    /* Ein Treffer führt dorthin, wo er zu Hause ist: erst den Tag und
       die Woche stellen, dann den Tab wechseln, dann das Einzelne
       öffnen - in dieser Reihenfolge, sonst zeigt der Tab noch auf den
       alten Tag, wenn das Detail schon offen ist. */
    const suchZiel = (ziel) => {
        setSucheOffen(false);
        if (!ziel)
            return;
        if (ziel.tag) {
            setSelectedDay(ziel.tag);
            setWeekStart(mondayOf(new Date(ziel.tag + "T00:00:00")));
        }
        if (ziel.panel)
            setPanel(ziel.panel);
        if (ziel.woche !== undefined && ziel.woche !== null) {
            setWeekIdx(ziel.woche);
            setLernTeil("plan");
        }
        if (ziel.view)
            goView(ziel.view);
        if (ziel.block)
            setDetailId(ziel.block);
        if (ziel.rezept)
            setRecipeOpen(ziel.rezept);
    };
    const projectStats = useMemo(() => {
        const map = {};
        for (const p of state.projects || [])
            map[p.id] = { planned: 0, done: 0 };
        for (const b of state.blocks) {
            if (!weekKeys.includes(b.day) || !b.projectId || !map[b.projectId])
                continue;
            map[b.projectId].planned += b.dur;
            if (b.status === "done")
                map[b.projectId].done += b.dur;
        }
        return map;
    }, [state.projects, state.blocks, weekKeys]);
    const detailBlock = useMemo(() => {
        if (!detailId)
            return null;
        const fremd = external.find((b) => b.id === detailId);
        return state.blocks.find((b) => b.id === detailId)
            || (fremd ? mitKurs(fremd, state.kurse) : null);
    }, [detailId, state.blocks, external, state.kurse]);
    /* Farbe, Notiz und Ort einer Lehrveranstaltung ändern. Gespeichert
       wird unter ihrem Namen, nicht am einzelnen Termin - siehe mitKurs. */
    const kursSetzen = (titel, patch) => persist((prev) => {
        const key = kursSchluessel(titel);
        if (!key)
            return prev;
        const neu = { ...((prev.kurse || {})[key] || {}), ...patch };
        /* Leergeräumte Felder nicht aufbewahren, sonst wächst der Stand
           mit lauter leeren Einträgen. */
        for (const f of Object.keys(neu))
            if (!neu[f])
                delete neu[f];
        const kurse = { ...(prev.kurse || {}) };
        if (Object.keys(neu).length)
            kurse[key] = neu;
        else
            delete kurse[key];
        return { ...prev, kurse: kurse };
    });
    /* Feier, sobald der Trainingszyklus voll ist */
    const trainStats = useMemo(() => trainingStats(state.training, todayKey), [state.training, todayKey]);
    const zyklusRef = useRef(null);
    useEffect(() => {
        if (!loaded) return;
        const vorher = zyklusRef.current;
        zyklusRef.current = trainStats.komplett;
        if (vorher === false && trainStats.komplett) {
            setCelebration({
                id: uid(),
                title: trainStats.ist + " Einheiten",
                sub: "Zyklus komplett in " + trainStats.win + " Tagen",
                color: lift("#1E6E5A"),
            });
            buzz([18, 60, 25]);
        }
    }, [loaded, trainStats.komplett, trainStats.ist, trainStats.win]);

    /* Kumulierte Projektstunden über alle Wochen */
    const projectTotals = useMemo(() => {
        const map = {};
        for (const b of state.blocks) {
            if (!b.projectId || b.status !== "done")
                continue;
            map[b.projectId] = (map[b.projectId] || 0) + b.dur;
        }
        return map;
    }, [state.blocks]);
    /* Meilensteine feiern, jeden nur einmal */
    useEffect(() => {
        var _a;
        if (!loaded)
            return;
        const reached = state.reached || {};
        let hit = null;
        for (const p of state.projects || []) {
            const h = Math.floor((projectTotals[p.id] || 0) / 60);
            const already = reached[p.id] || [];
            const fresh = MILESTONES.filter((m) => h >= m && !already.includes(m));
            if (fresh.length) {
                hit = { project: p, m: Math.max(...fresh), fresh };
                break;
            }
        }
        if (!hit)
            return;
        persist((prev) => ({
            ...prev,
            reached: { ...(prev.reached || {}), [hit.project.id]: [...((prev.reached || {})[hit.project.id] || []), ...hit.fresh] },
        }));
        setCelebration({ id: uid(), title: `${hit.m} Stunden`, sub: hit.project.title, color: (_a = CATS[hit.project.cat]) === null || _a === void 0 ? void 0 : _a.color });
        buzz([18, 60, 25]);
    }, [loaded, projectTotals, state.projects, state.reached, persist]);
    /* Jahresraster: 52 Wochen rückwärts, Quote je Woche */
    const yearGrid = useMemo(() => {
        const buckets = {};
        for (const b of state.blocks) {
            if (!b.title)
                continue;
            const ws = dayKey(mondayOf(new Date(b.day + "T00:00:00")));
            if (!buckets[ws])
                buckets[ws] = { planned: 0, done: 0 };
            buckets[ws].planned += b.dur;
            if (b.status === "done")
                buckets[ws].done += b.dur;
        }
        return Array.from({ length: 52 }, (_, i) => {
            const ws = addDays(weekStart, -7 * (51 - i));
            const k = dayKey(ws);
            const d = buckets[k];
            return {
                key: k, date: ws,
                quote: d && d.planned ? d.done / d.planned : null,
                hours: d ? d.done / 60 : 0,
                isCurrent: k === dayKey(weekStart),
            };
        });
    }, [state.blocks, weekStart]);
    /* Lernplan bearbeiten */
    const studyWeeks = (state.study && state.study.weeks) || [];
    const studyExams = (state.study && state.study.exams)
        || (state.study && state.study.exam ? [{ id: "ex1", ...state.study.exam }] : STUDY_EXAMS);
    const updateStudy = (fn) => persist((prev) => {
        const st = prev.study || initStudy();
        return { ...prev, study: fn(st) };
    });
    const setWeekField = (idx, field, value) => updateStudy((st) => ({
        ...st,
        weeks: st.weeks.map((w, i) => (i === idx ? { ...w, [field]: value } : w)),
    }));
    const addStudyTask = (idx, kind) => updateStudy((st) => ({
        ...st,
        weeks: st.weeks.map((w, i) => i === idx ? { ...w, [kind]: [...w[kind], { id: uid(), t: "", m: 60, s: "molbio" }] } : w),
    }));
    const editStudyTask = (idx, kind, id, patch) => updateStudy((st) => ({
        ...st,
        weeks: st.weeks.map((w, i) => i === idx ? { ...w, [kind]: w[kind].map((t) => (t.id === id ? { ...t, ...patch } : t)) } : w),
    }));
    const deleteStudyTask = (idx, kind, id) => updateStudy((st) => ({
        ...st,
        weeks: st.weeks.map((w, i) => i === idx ? { ...w, [kind]: w[kind].filter((t) => t.id !== id) } : w),
    }));
    const setExamField = (id, field, value) => updateStudy((st) => ({
        ...st,
        exams: (st.exams || []).map((e) => (e.id === id ? { ...e, [field]: value } : e)),
    }));
    const addExam = () => updateStudy((st) => ({
        ...st,
        exams: [...(st.exams || []), { id: uid(), title: "Neue Prüfung", date: dayKey(addDays(new Date(), 30)) }],
    }));
    const deleteExam = (id) => updateStudy((st) => ({ ...st, exams: (st.exams || []).filter((e) => e.id !== id) }));
    /* Alle vorbei auf einmal - einzeln wegzutippen ist mühsam, und als ein
       Schritt lässt es sich mit "Rückgängig" auch wieder zurückholen. */
    const deleteExamsVorbei = () => updateStudy((st) => ({
        ...st,
        exams: (st.exams || []).filter((e) => e.date >= dayKey(new Date())),
    }));
    const resetStudyPlan = () => persist((prev) => ({ ...prev, study: initStudy() }));
    /* Ausprobieren */
    const loadDemo = () => {
        persist(makeDemoState());
        setSync({ status: "ok", msg: "Beispieldaten geladen" });
    };
    const resetAll = () => {
        persist({ ...DEFAULT_STATE });
        setExternal([]);
        vorratVergessen();
        setSync({ status: "ok", msg: "Alles zurückgesetzt" });
    };
    const testConfetti = () => {
        buzz([18, 60, 25]);
        setCelebration({ id: uid(), title: "25 Stunden", sub: "Testlauf", color: CATS.training.color });
    };
    /* Wochenbilanz */
    const weekStats = useMemo(() => {
        const mine = state.blocks.filter((b) => weekKeys.includes(b.day) && b.title);
        const endOf = (b) => new Date(b.day + "T00:00:00").getTime() + (b.start + b.dur) * 60000;
        const byCat = {};
        let planned = 0, done = 0, skipped = 0, moved = 0;
        for (const b of mine) {
            planned += b.dur;
            if (b.status === "done")
                done += b.dur;
            if (b.status === "skipped")
                skipped += b.dur;
            if (b.status === "moved")
                moved += b.dur;
            if (!byCat[b.cat])
                byCat[b.cat] = { planned: 0, done: 0 };
            byCat[b.cat].planned += b.dur;
            if (b.status === "done")
                byCat[b.cat].done += b.dur;
        }
        const pending = mine
            .filter((b) => !b.status && endOf(b) < now.getTime())
            .sort((a, b) => endOf(a) - endOf(b));
        const routineCount = {};
        for (const r of state.routines) {
            routineCount[r.id] = weekKeys.filter((k) => (state.checks[k] || []).includes(r.id)).length;
        }
        const alle = [...mine].sort((a, b) => a.day === b.day ? a.start - b.start : (a.day < b.day ? -1 : 1));
        return { planned, done, skipped, moved, byCat, pending, alle, routineCount };
    }, [state.blocks, state.routines, state.checks, weekKeys, now]);
    /* Blöcke pro Tag */
    /* Google-IDs, die zu eigenen Blöcken gehören - die dürfen nicht doppelt erscheinen */
    /* Wie viel ist je Lernaufgabe schon zusammengekommen? Aus den erledigten
       Blöcken gerechnet statt mitgeschrieben — so stimmt es auch, wenn ein
       Block nachträglich verlängert, gekürzt oder gelöscht wird, und nichts
       kann doppelt gezählt werden. */
    const studyMinuten = useMemo(() => {
        const map = {};
        for (const b of state.blocks) {
            if (b.studyKey && b.status === "done")
                map[b.studyKey] = (map[b.studyKey] || 0) + (Number(b.dur) || 0);
        }
        return map;
    }, [state.blocks]);
    const eigeneGcalIds = useMemo(() => {
        const set = {};
        for (const b of state.blocks)
            if (b.gcalId)
                set[b.gcalId] = true;
        return set;
    }, [state.blocks]);
    /* Mehrtägige Einträge tauchen an jedem Tag auf, den sie berühren.
       "spanFolge" merkt sich, dass es nicht der erste Tag ist — daran
       hängt die Optik des durchgehenden Balkens. */
    const blocksFor = useCallback((key) => [
        ...state.blocks.filter((b) => spanntUeber(b, key))
            .map((b) => (b.day === key ? b : { ...b, spanFolge: true })),
        ...external.filter((b) => b.day === key && !eigeneGcalIds[b.gcalRawId])
            .map((b) => mitKurs(b, state.kurse)),
    ].sort((a, b) => a.start - b.start), [state.blocks, external, eigeneGcalIds, state.kurse]);
    /* Was an jedem Tag der Woche ansteht - daraus werden die Berge, der
       Punkt am Hang und der Satz darüber */
    const laeufe = useMemo(() => {
        const jetzt = now.getHours() * 60 + now.getMinutes(), map = {};
        for (const d of days) {
            const k = dayKey(d);
            map[k] = tagesLauf(blocksFor(k), k < todayKey ? 1440 : k > todayKey ? -1 : jetzt);
        }
        return map;
    }, [days, blocksFor, now, todayKey]);
    /* Eben Eingetragenes bestätigt der Satz ganz kurz, sobald das
       Fenster zugeht: Dann sieht man wieder die Karte, um die es geht. */
    const neuRef = useRef(null);
    const [bestaetigt, setBestaetigt] = useState("");
    useEffect(() => {
        if (detailId || editor || !neuRef.current)
            return;
        const b = state.blocks.find((x) => x.id === neuRef.current);
        neuRef.current = null;
        if (b && b.title)
            setBestaetigt((b.title + " ist auf der Karte.").length <= SATZ_MAX ? b.title + " ist auf der Karte." : "Ist auf der Karte.");
    }, [detailId, editor]);
    useEffect(() => {
        if (!bestaetigt)
            return;
        const t = setTimeout(() => setBestaetigt(""), 4500);
        return () => clearTimeout(t);
    }, [bestaetigt]);
    /* ── Erinnerungen stellen ─────────────────────────────── */
    const hinweisTag = dayKey(now);
    useEffect(() => {
        if (!loaded || !erinnern || notifyRecht !== "granted")
            return;
        let weg = false, uhr = 0, versuch = 0;
        const stellen = () => {
            clearTimeout(uhr);
            uhr = 0;
            anstellen(async () => {
                if (weg)
                    return;
                const erg = await hinweiseStellen(hinweisListe({
                    blocks: state.blocks, template: state.template, materialized: state.materialized,
                    routines: state.routines, checks: state.checks, kurse: state.kurse,
                    notify: notify, vorrat: vorrat, fokus: timer,
                }, Date.now()));
                if (weg)
                    return;
                setHinweisStand(erg);
                /* Kein Netz oder der Dienst klemmt: dranbleiben */
                if (erg.nochmal && !uhr)
                    uhr = setTimeout(stellen, [1, 5, 15][Math.min(versuch++, 2)] * 60000);
            });
        };
        /* Kurz warten, damit nicht jede Tasteneingabe eine Meldung auslöst.
           Geht die App in den Hintergrund, aber sofort: Wer etwas einträgt
           und sie gleich wegwischt, soll trotzdem erinnert werden. */
        uhr = setTimeout(stellen, 1500);
        const sofort = () => { if (uhr)
            stellen(); };
        const beimGehen = () => { if (document.visibilityState === "hidden")
            sofort(); };
        document.addEventListener("visibilitychange", beimGehen);
        window.addEventListener("pagehide", sofort);
        window.addEventListener("online", sofort);
        return () => {
            weg = true;
            clearTimeout(uhr);
            document.removeEventListener("visibilitychange", beimGehen);
            window.removeEventListener("pagehide", sofort);
            window.removeEventListener("online", sofort);
        };
    }, [loaded, erinnern, notifyRecht, hinweisTag, neuStellen, notify, vorrat, timer,
        state.blocks, state.template, state.materialized, state.routines, state.checks, state.kurse]);
    /* Solange die App offen ist, klingelt sie selbst - pünktlicher als jeder
       Dienst und auch ohne Netz. In der eigenen App macht das Android. */
    useEffect(() => {
        if (!loaded || !erinnern || notifyRecht !== "granted" || weckerNativ())
            return;
        let weg = false, uhr = 0;
        const naechster = async () => {
            clearTimeout(uhr);
            const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
            /* Beim Öffnen nur nachreichen, was gerade erst war */
            await Hinweise.zeigeFaellige(reg, { frist: 10 * 60000, sichtbar: document.visibilityState === "visible" });
            const n = Hinweise.kommende(await Hinweise.alle(), Date.now())[0];
            if (n && !weg)
                uhr = setTimeout(los, Math.min(n.weckzeit - Date.now(), 3600000) + 20);
        };
        const los = () => { naechster().catch((e) => console.warn("Erinnerungen:", e && e.message)); };
        los();
        const beiRueckkehr = () => { if (document.visibilityState === "visible")
            los(); };
        const vomDienst = (e) => { if (e.data && e.data.planerHinweis === "gestellt")
            los(); };
        document.addEventListener("visibilitychange", beiRueckkehr);
        if (navigator.serviceWorker)
            navigator.serviceWorker.addEventListener("message", vomDienst);
        return () => {
            weg = true;
            clearTimeout(uhr);
            document.removeEventListener("visibilitychange", beiRueckkehr);
            if (navigator.serviceWorker)
                navigator.serviceWorker.removeEventListener("message", vomDienst);
        };
    }, [loaded, erinnern, notifyRecht, hinweisStand]);
    /* "Erledigt" am Hinweis hakt die Gewohnheit ab, auch wenn der Planer
       dabei zu war: Der Griff liegt bereit, bis ihn hier jemand abholt. */
    useEffect(() => {
        if (!loaded)
            return;
        const holen = async () => {
            const w = weckerNeu();
            const griffe = w ? JSON.parse(w.handgriffe() || "[]")
                : weckerNativ() ? [] : await Hinweise.handgriffeHolen();
            for (const g of griffe) {
                if (g.was !== "erledigt" || !g.routine || !g.tag)
                    continue;
                persist((prev) => {
                    const hat = (prev.checks || {})[g.tag] || [];
                    return hat.includes(g.routine) ? prev
                        : { ...prev, checks: { ...prev.checks, [g.tag]: [...hat, g.routine] } };
                });
            }
        };
        const los = () => { holen().catch((e) => console.warn("Handgriffe:", e && e.message)); };
        los();
        const beiRueckkehr = () => { if (document.visibilityState === "visible")
            los(); };
        const vomDienst = (e) => { if (e.data && e.data.planerHinweis === "handgriff")
            los(); };
        document.addEventListener("visibilitychange", beiRueckkehr);
        /* So meldet sich die eigene App, wenn der Planer gerade offen ist */
        window.addEventListener("planer-handgriff", los);
        if (navigator.serviceWorker)
            navigator.serviceWorker.addEventListener("message", vomDienst);
        return () => {
            document.removeEventListener("visibilitychange", beiRueckkehr);
            window.removeEventListener("planer-handgriff", los);
            if (navigator.serviceWorker)
                navigator.serviceWorker.removeEventListener("message", vomDienst);
        };
    }, [loaded, persist]);
    /* Für die Erinnerungen zwei Wochen Kalender vorauslesen, egal welche
       Woche gerade offen ist. Nur mit gültigem Zugang - sonst ginge hier
       eine Anmeldung auf, nach der niemand gefragt hat. */
    const vorratGelesen = useRef(0);
    useEffect(() => {
        if (!loaded || !erinnern || notify.kalender === false || !gcConfigured())
            return;
        const holen = () => {
            if (document.visibilityState !== "visible" || !(gcHasToken() || gcDauerhaft())
                || Date.now() - vorratGelesen.current < 15 * 60000)
                return;
            vorratGelesen.current = Date.now();
            const heute = new Date();
            kalenderLesen(heute, HINWEIS_TAGE)
                .then((gelesen) => vorratMerken(heute, HINWEIS_TAGE, gelesen))
                .catch(() => { vorratGelesen.current = 0; });
        };
        holen();
        document.addEventListener("visibilitychange", holen);
        return () => document.removeEventListener("visibilitychange", holen);
    }, [loaded, erinnern, notify.kalender, external, cloud.state, vorratMerken]);
    /* Freie Lücken eines Tages */
    const gapsFor = useCallback((key) => {
        const bs = blocksFor(key);
        const out = [];
        let cursor = DAY_START * 60;
        for (const b of bs) {
            if (b.start > cursor)
                out.push({ start: cursor, dur: b.start - cursor });
            cursor = Math.max(cursor, b.start + b.dur);
        }
        if (cursor < DAY_END * 60)
            out.push({ start: cursor, dur: DAY_END * 60 - cursor });
        return out.filter((g) => g.dur >= 30);
    }, [blocksFor]);
    /* ── Aktionen ── */
    const addBlock = (day, start, patch = {}) => {
        const b = {
            id: uid(), day, start,
            dur: patch.dur || 60,
            allDay: !!patch.allDay,
            days: patch.days || 1,
            title: patch.title || "",
            cat: patch.cat || "fokus",
            todoId: patch.todoId || null,
            projectId: patch.projectId || null,
            studyKey: patch.studyKey || null,
            /* Welcher Trainingstag hier steht. Dadurch lässt sich beim
               Antippen des Termins gleich eintragen, wie er lief. */
            trainId: patch.trainId || null,
            status: null,
            synced: false,
        };
        persist((prev) => ({ ...prev, blocks: [...prev.blocks, b] }));
        /* Von Hand angelegt will man den Termin gleich ausfüllen. Legt ihn
           dagegen der Assistent an, schöbe sich das Detailfenster über das
           Gespräch - und bei mehreren Terminen gleich mehrfach. */
        if (!patch.stillAnlegen) {
            neuRef.current = b.id;
            setDetailId(b.id);
        }
        return b;
    };
    /* patch darf eine Funktion sein, die den aktuellen Block bekommt. Nur so
       rechnen schnell aufeinander folgende Klicks (Tage +) korrekt weiter,
       statt alle vom selben veralteten Stand auszugehen. */
    const updateBlock = (id, patch) => persist((prev) => ({
        ...prev,
        blocks: prev.blocks.map((b) => (b.id === id
            ? { ...b, ...(typeof patch === "function" ? patch(b) : patch) }
            : b)),
    }));
    const setBlockStatus = (id, status) => persist((prev) => {
        const b = prev.blocks.find((x) => x.id === id);
        const next = {
            ...prev,
            blocks: prev.blocks.map((x) => (x.id === id ? { ...x, status } : x)),
        };
        /* Lernaufgaben werden hier bewusst NICHT abgehakt. Wer von fünf
           Stunden eine schafft, hat eine Stunde geschafft - nicht die
           Aufgabe. Der Fortschritt ergibt sich aus den erledigten Blöcken
           (siehe studyMinuten). */
        /* Hängt ein To-do daran, wandert es mit */
        if (b && b.todoId) {
            next.todos = prev.todos.map((t) => (t.id === b.todoId ? { ...t, done: status === "done" } : t));
        }
        return next;
    });
    /* ── Fokus-Timer ─────────────────────────────────────────
       Runden ergeben sich aus der Blockdauer: 25 min Fokus + 5 min Pause. */
    /* Tonkanal beim Antippen öffnen — später ließe der Browser ihn nicht zu */
    useEffect(() => { tonRef.current = (state.notify || {}).ton !== false; }, [state.notify]);
    const startFocus = (block) => {
        tonFreischalten();
        const rounds = Math.max(1, Math.round(block.dur / 30));
        const t = {
            blockId: block.id, title: block.title, cat: block.cat, blockDur: block.dur,
            rounds: rounds, round: 1, phase: "focus",
            endsAt: Date.now() + FOCUS_MIN * 60000, focused: 0, paused: false, remain: 0,
        };
        setTimer(t);
        try {
            localStorage.setItem(TIMER_KEY, JSON.stringify(t));
        }
        catch (e) { }
        buzz(14);
    };
    const stopFocus = (fertig) => {
        const t = timer;
        setTimer(null);
        try {
            localStorage.removeItem(TIMER_KEY);
        }
        catch (e) { }
        if (!t)
            return;
        /* Die angefangene Runde zählt anteilig mit. Wer nach 20 von 25
           Minuten aufhört, soll die 20 nicht verlieren. */
        let min = t.focused;
        if (t.phase === "focus") {
            const rest = t.paused ? t.remain : Math.max(0, t.endsAt - Date.now());
            min += Math.max(0, Math.round((FOCUS_MIN * 60000 - rest) / 60000));
        }
        if (min > 0) {
            persist((prev) => ({
                ...prev,
                blocks: prev.blocks.map((b) => (b.id === t.blockId ? { ...b, focused: (b.focused || 0) + min } : b)),
            }));
        }
        if (fertig && min >= t.blockDur * 0.7)
            setBlockStatus(t.blockId, "done");
    };
    const advanceFocus = useCallback(() => {
        setTimer((t) => {
            if (!t)
                return t;
            const war = t.phase;
            const focused = war === "focus" ? t.focused + FOCUS_MIN : t.focused;
            buzz([20, 80, 20]);
            /* Wecker: am Ende von allem länger als zwischen den Runden */
            if (tonRef.current)
                klingel(war === "focus" && t.round >= t.rounds ? 5 : 2);
            if (war === "focus" && t.round >= t.rounds) {
                const fertig = { ...t, phase: "done", focused: focused, remain: 0 };
                try {
                    localStorage.setItem(TIMER_KEY, JSON.stringify(fertig));
                }
                catch (e) { }
                return fertig;
            }
            const next = war === "focus"
                ? { ...t, phase: "break", focused: focused, endsAt: Date.now() + BREAK_MIN * 60000 }
                : { ...t, phase: "focus", round: t.round + 1, endsAt: Date.now() + FOCUS_MIN * 60000 };
            try {
                localStorage.setItem(TIMER_KEY, JSON.stringify(next));
            }
            catch (e) { }
            return next;
        });
    }, []);
    const pauseFocus = () => setTimer((t) => {
        if (!t)
            return t;
        const n = t.paused
            ? { ...t, paused: false, endsAt: Date.now() + t.remain }
            : { ...t, paused: true, remain: Math.max(0, t.endsAt - Date.now()) };
        try {
            localStorage.setItem(TIMER_KEY, JSON.stringify(n));
        }
        catch (e) { }
        return n;
    });
    /* Sekundentakt, nur solange ein Timer läuft */
    useEffect(() => {
        if (!timer || timer.phase === "done" || timer.paused)
            return;
        const i = setInterval(() => setBeat((b) => b + 1), 1000);
        return () => clearInterval(i);
    }, [timer]);
    useEffect(() => {
        if (!timer || timer.phase === "done" || timer.paused)
            return;
        if (timer.endsAt - Date.now() <= 0)
            advanceFocus();
    }, [beat, timer, advanceFocus]);
    /* Termin zum To-do machen — beide bleiben verbunden */
    const blockZuTodo = (block) => {
        const neuId = uid();
        persist((prev) => ({
            ...prev,
            todos: [...prev.todos, {
                id: neuId,
                title: block.title || "Ohne Titel",
                cat: block.cat, est: block.dur,
                done: block.status === "done",
            }],
            blocks: prev.blocks.map((b) => (b.id === block.id ? { ...b, todoId: neuId } : b)),
        }));
        buzz(12);
        setSync({ status: "ok", msg: "als To-do angelegt" });
    };

    /* Welcher Termin gehört zu welchem To-do? */
    const todoPlan = useMemo(() => {
        const m = {};
        for (const b of state.blocks) {
            if (!b.todoId) continue;
            const alt = m[b.todoId];
            if (!alt || b.day + pad(b.start) < alt.day + pad(alt.start)) m[b.todoId] = b;
        }
        return m;
    }, [state.blocks]);

    const moveBlock = (id, day, start) => persist((prev) => ({
        ...prev,
        blocks: prev.blocks.map((b) => (b.id === id ? { ...b, day: day, start: start, synced: false } : b)),
    }));
    const removeBlockAndCalendar = (id) => {
        const b = state.blocks.find((x) => x.id === id);
        if (b && b.gcalId)
            deleteFromCalendar(b.gcalId);
        removeBlock(id);
    };
    const removeBlock = (id) => persist((prev) => ({ ...prev, blocks: prev.blocks.filter((b) => b.id !== id) }));
    const handleSlotClick = (day, minutes) => {
        if (manualPick) {
            const t = manualPick;
            addBlock(day, minutes, {
                title: t.title, cat: t.cat, dur: t.est,
                todoId: t.todoId || null, projectId: t.projectId || null, studyKey: t.studyKey || null,
                trainId: t.trainId || null,
            });
            setManualPick(null);
            buzz(10);
            return;
        }
        addBlock(day, minutes);
    };
    /* Früher ließ sich hier zwischen den Ansichten wischen. Das ist
       bewusst entfernt: Es blätterte durch alle acht alten Ansichten in
       einer Reihenfolge, die seit der unteren Leiste niemand mehr sieht -
       man landete also irgendwo. Seit die Leiste die Navigation ist, war
       die Geste überflüssig, und beim Ziehen der Schachfiguren hat sie
       zusätzlich gestört. Mit ihr sind die Schiebe-Animation und die
       Klicksperre weggefallen, die nur sie gebraucht hat. */
    /* ── Wechsel zwischen den Bereichen ────────────────────────
       Drei Kleinigkeiten, die zusammen den Unterschied machen:

       1. Jeder Bereich merkt sich, wo er stand. Vorher landete man beim
          Zurückkommen immer ganz oben und musste die Stelle suchen, an
          der man eben noch war.
       2. Der neue Bereich kommt von der Seite herein, auf der er in der
          Leiste liegt. Ein harter Schnitt lässt offen, ob man vor- oder
          zurückgegangen ist; die Richtung beantwortet das ohne Worte.
       3. Die Zurück-Taste führt zum vorigen Bereich statt aus der App.
          Als installierte App war Zurück bisher ein Ausgang.

       Gewischt wird bewusst NICHT - das war vorher drin und hat beim
       Scrollen ständig den Bereich gewechselt. */
    const scrollStand = useRef({});
    const inhaltRef = useRef(null);
    const richtung = useRef(0);
    const goView = (k, vonZurueck) => {
        if (k === view)
            return;
        scrollStand.current[view] = typeof window !== "undefined" ? window.scrollY || 0 : 0;
        richtung.current = BEREICHS_FOLGE.indexOf(k) >= BEREICHS_FOLGE.indexOf(view) ? 1 : -1;
        setView(k);
        if (!vonZurueck && typeof history !== "undefined" && history.pushState)
            history.pushState({ planerBereich: k }, "");
    };
    /* Zurück-Taste und Wischgeste des Systems */
    useEffect(() => {
        if (typeof window === "undefined")
            return;
        const zurueck = (e) => {
            const k = e.state && e.state.planerBereich;
            goView(BEREICHS_FOLGE.indexOf(k) > -1 ? k : START_BEREICH, true);
        };
        window.addEventListener("popstate", zurueck);
        return () => window.removeEventListener("popstate", zurueck);
    });
    /* Stand wiederherstellen und den neuen Bereich hereinschieben.
       Kein key am Inhalt, also kein Neuaufbau: Eine laufende Schachpartie
       oder ein halb getippter Text soll den Wechsel überleben. */
    useLayoutEffect(() => {
        if (typeof window === "undefined")
            return;
        window.scrollTo(0, scrollStand.current[view] || 0);
        const el = inhaltRef.current;
        const ruhig = window.matchMedia
            && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (!el || !el.animate || ruhig || !richtung.current)
            return;
        el.animate([
            { opacity: 0, transform: "translateX(" + (richtung.current * 12) + "px)" },
            { opacity: 1, transform: "none" },
        ], { duration: 170, easing: "cubic-bezier(.2,.8,.25,1)" });
    }, [view]);
    /* Am Rechner die Zifferntasten - aber nur, wenn gerade nichts
       getippt wird und kein Blatt offen ist. */
    useEffect(() => {
        if (typeof window === "undefined")
            return;
        const taste = (e) => {
            if (e.ctrlKey || e.metaKey || e.altKey)
                return;
            const a = document.activeElement;
            if (a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable))
                return;
            if (document.querySelector(".pl-sheet"))
                return;
            const nr = Number(e.key);
            if (nr >= 1 && nr <= BEREICHS_FOLGE.length) {
                e.preventDefault();
                goView(BEREICHS_FOLGE[nr - 1]);
            }
        };
        window.addEventListener("keydown", taste);
        return () => window.removeEventListener("keydown", taste);
    });
    const toggleStudyTask = (k) => persist((prev) => ({
        ...prev,
        studyDone: { ...(prev.studyDone || {}), [k]: !(prev.studyDone || {})[k] },
    }));
    const planStudyTask = (task) => {
        /* Nur noch die offene Zeit vorschlagen — wer von fünf Stunden zwei
           hat, will beim nächsten Mal nicht wieder fünf einplanen. Auf zwei
           Stunden gedeckelt, weil längere Blöcke am Stück selten aufgehen. */
        const geschafft = studyMinuten[task.id] || 0;
        const offen = Math.max(0, task.m - geschafft);
        const vorschlag = offen > 0 ? Math.min(120, offen) : task.m;
        startPlacing({
            title: (SUBJECTS[task.s] ? SUBJECTS[task.s].short + ": " : "") + task.t,
            cat: "uni", est: vorschlag, studyKey: task.id,
        });
    };
    /* Abgleich mit Google Drive: der neuere Stand gewinnt */
    /* Enthält dieser Stand überhaupt eigene Eingaben? */
    const inhaltLeer = (d) => !d || (
        (d.blocks || []).length === 0 &&
        (d.todos || []).length === 0 &&
        (d.projects || []).length === 0 &&
        Object.keys(d.checks || {}).length === 0 &&
        ((d.training || {}).sessions || []).length === 0
    );

    /* Ausdrücklich in eine Richtung, wenn der Vergleich danebenliegt */
    const cloudLaden = async () => {
        setCloud({ state: "busy", msg: "wird geladen…" });
        try {
            const remote = await driveLoad();
            if (!remote) { setCloud({ state: "error", msg: "Keine Daten im Konto gefunden" }); return; }
            persistLocal({ ...DEFAULT_STATE, ...remote });
            cloudRef.current.armed = true;
            setCloud({ state: "ok", msg: "Cloud-Stand übernommen" });
            buzz(10);
        } catch (e) { setCloud({ state: "error", msg: e.message }); }
    };

    const cloudSpeichern = async () => {
        setCloud({ state: "busy", msg: "wird hochgeladen…" });
        try {
            await driveSave({ ...state, updatedAt: Date.now() });
            cloudRef.current.armed = true;
            setCloud({ state: "ok", msg: "dieses Gerät hochgeladen" });
            buzz(10);
        } catch (e) { setCloud({ state: "error", msg: e.message }); }
    };

    const syncCloud = useCallback(async (silent) => {
        if (!gcConfigured()) {
            if (!silent)
                setCloud({ state: "error", msg: "keine Google-Client-ID hinterlegt" });
            return;
        }
        /* Falls dafür eine Anmeldung nötig wird, soll der Abgleich nach der
           Rückkehr von selbst weiterlaufen */
        gcWunschNachRueckkehr = "sync";
        setCloud({ state: "busy", msg: "Abgleich läuft…" });
        try {
            const remote = await driveLoad();
            const localAt = state.updatedAt || 0;
            const remoteAt = (remote && remote.updatedAt) || 0;
            const zeit = (ms) => ms ? new Date(ms).toLocaleString("de-AT",
                { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "—";

            if (!remote) {
                /* Noch keine Datei im Konto — hier liegt der häufigste Stolperstein:
                   ein anderes Google-Konto sieht einen leeren Ablageordner. */
                if (inhaltLeer(state)) {
                    setCloud({ state: "error", msg: "Nichts gefunden — anderes Google-Konto?" });
                    return;
                }
                await driveSave({ ...state, updatedAt: localAt || Date.now() });
                setCloud({ state: "ok", msg: "erstmals hochgeladen" });
                cloudRef.current.armed = true;
                return;
            }

            /* Beide Stände zusammenführen, statt einen davon wegzuwerfen.
               Früher entschied hier allein der jüngere Zeitstempel - wer am
               selben Tag auf zwei Geräten etwas eintrug, verlor eine Seite. */
            const fremd = { ...DEFAULT_STATE, ...remote };
            const gemischt = zusammenfuehren(state, fremd);
            const hierNeu = !inhaltGleich(gemischt, state);
            const dortNeu = !inhaltGleich(gemischt, fremd);
            if (hierNeu)
                persistLocal(gemischt);
            if (dortNeu)
                await driveSave(gemischt);
            setCloud({
                state: "ok",
                msg: hierNeu && dortNeu ? "zusammengeführt — beide Geräte hatten Neues"
                    : hierNeu ? "geladen — Stand " + zeit(remoteAt)
                        : dortNeu ? "hochgeladen — Cloud war " + zeit(remoteAt)
                            : "gleicher Stand",
            });
            cloudRef.current.armed = true;
        }
        catch (e) {
            setCloud({ state: "error", msg: e.message });
        }
    }, [state, persistLocal]);
    /* Beim Start einmal die Geräte abgleichen, wenn die Anmeldung noch gilt.
       Kommen wir gerade von der Google-Weiterleitung zurück, wird der
       Abgleich sichtbar ausgeführt statt still — der Nutzer hat ihn ja
       angestoßen und wartet darauf. */
    useEffect(() => {
        if (!loaded || !gcConfigured())
            return;
        if (gcRueckkehrHinweis) {
            setCloud({ state: "error", msg: gcRueckkehrHinweis });
            gcRueckkehrHinweis = "";
            return;
        }
        if (!gcHasToken() && !gcDauerhaft() && !gcTauschLaeuft) {
            /* Der Google-Zugang gilt nur eine Stunde. Zuerst der stille
               Versuch: Meist lässt Google ihn ohne jede Rückfrage
               erneuern, und dann ist von der ganzen Anmelderei nichts zu
               sehen. Die Seite geht dabei kurz zu Google - danach ist sie
               wieder hier und gleicht ab.
               Ist das Gerät dauerhaft angemeldet, erledigt das ohnehin
               der eigene Dienst im Abgleich weiter unten - dann ist hier
               nichts zu melden und nichts anzutippen. */
            if (gcStilleVerlaengerung()) {
                setCloud({ state: "busy", msg: "Abgleich wird aufgeweckt …" });
                return;
            }
            /* Ging es nicht still, bleibt es beim deutlichen Hinweis:
               Stillschweigend nichts mehr hochzuladen hieße, dass alles
               Eingetragene unbemerkt auf dem Gerät liegen bleibt. */
            setCloud({ state: "schlaeft", msg: "Abgleich schläft — antippen" });
            return;
        }
        const zurueckVonAnmeldung = gcAbsichtNachRueckkehr === "sync";
        gcAbsichtNachRueckkehr = "";
        autoSyncRef.current = Date.now();
        syncCloud(!zurueckVonAnmeldung);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [loaded]);
    /* Von selbst abgleichen, damit Änderungen vom anderen Gerät ankommen,
       ohne dass jemand einen Knopf drückt. Hochgeladen wird ohnehin schon
       kurz nach jeder Änderung — hier geht es ums Holen.
       Ausgelöst beim Zurückkommen zur App und in ruhigen Abständen; nie
       öfter als alle 45 Sekunden und nie, solange noch etwas hochzuladen
       ist. */
    useEffect(() => {
        if (!loaded || !gcConfigured())
            return;
        const MINDESTABSTAND = 45000;
        const versuch = (gradeZurueck) => {
            if (document.visibilityState !== "visible")
                return;
            if (!gcHasToken() && !gcDauerhaft()) {
                /* Kommt die App gerade nach vorne, erst still verlängern
                   versuchen - eine App, die tagelang im Speicher liegt,
                   lädt sonst nie neu und bliebe ewig im Schlafzustand.
                   Nur in diesem Moment, nicht aus dem Takt heraus: Ein
                   Neuladen mitten im Lesen wäre ein Übergriff.
                   Dauerhaft angemeldet braucht es das alles nicht - der
                   Abgleich holt sich den Zugang selbst. */
                if (gradeZurueck === true && gcStilleVerlaengerung()) {
                    setCloud({ state: "busy", msg: "Abgleich wird aufgeweckt …" });
                    return;
                }
                /* Zugang abgelaufen: nichts mehr hochladen (das würde die App
                   zur Google-Anmeldung verlassen), aber sichtbar machen. */
                cloudRef.current.armed = false;
                setCloud((c) => (c && c.state === "schlaeft"
                    ? c
                    : { state: "schlaeft", msg: "Abgleich schläft — antippen" }));
                return;
            }
            /* Zugang wieder gültig: Hochladen scharf schalten, damit auch das
               mitgeht, was in der Zwischenzeit liegen geblieben ist. */
            cloudRef.current.armed = true;
            if (cloudRef.current.offen)
                return;
            const jetzt = Date.now();
            if (jetzt - autoSyncRef.current < MINDESTABSTAND)
                return;
            autoSyncRef.current = jetzt;
            syncCloud(true);
        };
        const beiRueckkehr = () => { if (document.visibilityState === "visible")
            versuch(true); };
        const beiFokus = () => versuch(true);
        document.addEventListener("visibilitychange", beiRueckkehr);
        window.addEventListener("focus", beiFokus);
        const takt = setInterval(() => versuch(false), 4 * 60000);
        return () => {
            document.removeEventListener("visibilitychange", beiRueckkehr);
            window.removeEventListener("focus", beiFokus);
            clearInterval(takt);
        };
    }, [loaded, syncCloud]);
    /* Einplanen: direkt ins Wochenraster, Sheet bleibt als Alternative */
    const startPlacing = (item) => {
        if (!item) {
            setManualPick(null);
            return;
        }
        setPendingTodo(null);
        setDetailId(null);
        setManualPick({ ...item, est: item.est || 60 });
        goView("woche");
        /* Am Handy stehen die To-dos unter dem Raster, Dauer und Hinweis
           aber darüber - ohne das hier sähe der Tipper wirkungslos aus. */
        setTimeout(() => {
            const el = document.querySelector(".pl-legen");
            if (el && el.getBoundingClientRect().top < 0)
                window.scrollTo({ top: 0, behavior: "smooth" });
        }, 60);
    };
    /* ── Training ───────────────────────────────────────── */
    const trainingNow = state.training || initTraining();

    const saveTraining = (fn) => persist((prev) => ({
        ...prev,
        training: fn(prev.training || initTraining()),
    }));

    const logSession = (typeId, datum) => {
        const ty = (trainingNow.types || []).find((x) => x.id === typeId);
        buzz(14);
        persist((prev) => {
            const tr0 = prev.training || initTraining();
            const tr = tr0;
            const vorher = {};
            for (const ex of (ty && ty.exercises) || []) {
                if (!ex.kg) continue;
                const w = letztesGewicht(tr0, ex.id);
                if (w !== null) vorher[ex.id] = w;
            }
            const neu = {
                id: uid(), date: datum, typeId: typeId,
                dur: ty && (ty.routine === "Bouldern" ? 90 : /boulder|limit|flow|capacity/i.test(ty.name) ? 120 : 75),
                rpe: 3, note: "", done: [], kg: vorher,
            };
            /* Passende Routine gleich mit abhaken */
            let checks = prev.checks;
            const r = ty && prev.routines.find((x) =>
                x.title.toLowerCase() === String(ty.routine || ty.name).toLowerCase());
            if (r && !(prev.checks[datum] || []).includes(r.id)) {
                checks = { ...prev.checks, [datum]: [...(prev.checks[datum] || []), r.id] };
            }
            return { ...prev, checks: checks, training: { ...tr, sessions: [...(tr.sessions || []), neu] } };
        });
    };

    const removeSession = (id) =>
        saveTraining((tr) => ({ ...tr, sessions: (tr.sessions || []).filter((x) => x.id !== id) }));

    const editSession = (id, patch) =>
        saveTraining((tr) => ({
            ...tr,
            sessions: (tr.sessions || []).map((x) => (x.id === id ? { ...x, ...patch } : x)),
        }));

    const setCheck = (datum, feld, wert) => {
        buzz(8);
        saveTraining((tr) => ({
            ...tr,
            checks: { ...(tr.checks || {}), [datum]: { ...((tr.checks || {})[datum] || {}), [feld]: wert } },
        }));
    };

    const setTypeField = (id, feld, wert) =>
        saveTraining((tr) => ({
            ...tr,
            types: (tr.types || []).map((x) => (x.id === id ? { ...x, [feld]: wert } : x)),
        }));

    const addTrainingType = () =>
        saveTraining((tr) => ({
            ...tr,
            types: [...(tr.types || []), { id: uid(), name: "Neue Art", color: PALETTE[12], target: 1, routine: "" }],
        }));

    const removeTrainingType = (id) =>
        saveTraining((tr) => ({ ...tr, types: (tr.types || []).filter((x) => x.id !== id) }));

    const toggleExercise = (sessionId, exId) => {
        buzz(10);
        saveTraining((tr) => ({
            ...tr,
            sessions: (tr.sessions || []).map((x) => {
                if (x.id !== sessionId) return x;
                const done = x.done || [];
                return { ...x, done: done.includes(exId) ? done.filter((e) => e !== exId) : [...done, exId] };
            }),
        }));
    };

    const setWeight = (sessionId, exId, wert) => {
        buzz(6);
        saveTraining((tr) => ({
            ...tr,
            sessions: (tr.sessions || []).map((x) => (x.id === sessionId
                ? { ...x, kg: { ...(x.kg || {}), [exId]: wert } }
                : x)),
        }));
    };

    const setExField = (typeId, exId, feld, wert) =>
        saveTraining((tr) => ({
            ...tr,
            types: (tr.types || []).map((ty) => ty.id !== typeId ? ty : {
                ...ty,
                exercises: (ty.exercises || []).map((e) => (e.id === exId ? { ...e, [feld]: wert } : e)),
            }),
        }));

    const addExercise = (typeId) =>
        saveTraining((tr) => ({
            ...tr,
            types: (tr.types || []).map((ty) => ty.id !== typeId ? ty : {
                ...ty,
                exercises: [...(ty.exercises || []), { id: uid(), name: "Neue Übung", note: "" }],
            }),
        }));

    const removeExercise = (typeId, exId) =>
        saveTraining((tr) => ({
            ...tr,
            types: (tr.types || []).map((ty) => ty.id !== typeId ? ty : {
                ...ty,
                exercises: (ty.exercises || []).filter((e) => e.id !== exId),
            }),
        }));

    const setMilestone = (id, patch) => {
        const m = (trainingNow.milestones || []).find((x) => x.id === id);
        if (m && patch.erreicht && !m.erreicht) {
            setCelebration({ id: uid(), title: m.name, sub: "Ziel erreicht", color: lift("#1E6E5A") });
            buzz([18, 60, 25]);
        }
        saveTraining((tr) => ({
            ...tr,
            milestones: (tr.milestones || []).map((x) => (x.id === id ? { ...x, ...patch } : x)),
        }));
    };

    const addMilestone = () =>
        saveTraining((tr) => ({
            ...tr,
            milestones: [...(tr.milestones || []), { id: uid(), name: "Neues Ziel", ziel: "", wert: 0, einheit: "", erreicht: false }],
        }));

    const removeMilestone = (id) =>
        saveTraining((tr) => ({ ...tr, milestones: (tr.milestones || []).filter((x) => x.id !== id) }));

    const setHinweis = (text) => saveTraining((tr) => ({ ...tr, hinweis: text }));

    const setGoalField = (feld, wert) =>
        saveTraining((tr) => ({ ...tr, goal: { ...(tr.goal || {}), [feld]: wert } }));

    const addTerminHere = () => {
        const isToday = selectedDay === todayKey;
        const earliest = isToday
            ? Math.min(DAY_END * 60 - 60, Math.max(DAY_START * 60, Math.ceil((now.getHours() * 60 + now.getMinutes()) / SLOT) * SLOT))
            : 9 * 60;
        const g = gapsFor(selectedDay).find((x) => x.start + x.dur - Math.max(x.start, earliest) >= 60);
        const start = g ? Math.max(g.start, earliest) : earliest;
        addBlock(selectedDay, Math.min(start, DAY_END * 60 - 60));
    };
    const confirmSchedule = (day, minutes, dur) => {
        const t = pendingTodo;
        addBlock(day, minutes, {
            title: t.title, cat: t.cat, dur,
            todoId: t.todoId || null, projectId: t.projectId || null, studyKey: t.studyKey || null,
        });
        setPendingTodo(null);
        setWeekStart(mondayOf(new Date(day + "T00:00:00")));
        setSelectedDay(day);
        buzz(12);
    };
    const syncBlock = async (block) => {
        setSync({ status: "loading", msg: `„${block.title}" wird gespeichert…` });
        try {
            const gid = await pushToCalendar(block);
            updateBlock(block.id, { synced: true, gcalId: gid || block.gcalId || null });
            setSync({ status: "ok", msg: "In Google Calendar gespeichert" });
            setEditor((e) => (e && e.id === block.id ? { ...e, synced: true } : e));
        }
        catch {
            setSync({ status: "error", msg: "Speichern fehlgeschlagen. Nochmal versuchen." });
        }
    };
    /* To-dos */
    /* Alle diese Änderungen nehmen den vorigen Stand als Vorlage, statt den
       beim Rendern festgehaltenen. Mit dem festgehaltenen ging bei zwei
       Änderungen kurz hintereinander die erste verloren: Die zweite schrieb
       einen Stand zurück, der die erste noch gar nicht enthielt. Von Hand
       fällt das kaum auf, der Assistent legt aber mehrere auf einmal an. */
    const addTodo = (title, cat, est) => persist((prev) => ({ ...prev, todos: [...prev.todos, { id: uid(), title, cat, est, done: false }] }));
    /* Todoist-Aufgaben übernehmen: vorhandene aktualisieren, neue anlegen */
    const importTodoist = useCallback(async () => {
        setSync({ status: "loading", msg: "Todoist wird gelesen…" });
        try {
            const remote = await tdLoadTasks();
            persist((prev) => {
                const byId = {};
                for (const t of prev.todos)
                    if (t.todoistId)
                        byId[t.todoistId] = t;
                const kept = prev.todos.filter((t) => !t.todoistId || remote.some((r) => r.todoistId === t.todoistId));
                const merged = kept.map((t) => {
                    if (!t.todoistId)
                        return t;
                    const r = remote.find((x) => x.todoistId === t.todoistId);
                    return r ? { ...t, title: r.title } : t;
                });
                const neu = remote
                    .filter((r) => !byId[r.todoistId])
                    .map((r) => ({
                    id: uid(), title: r.title, cat: "arbeit", est: r.est,
                    done: false, todoistId: r.todoistId,
                }));
                return { ...prev, todos: [...merged, ...neu] };
            });
            setSync({ status: "ok", msg: `${remote.length} Aufgaben aus Todoist` });
        }
        catch (e) {
            setSync({ status: "error", msg: e.message });
        }
    }, [persist]);
    const toggleTodo = (id) => {
        const t = state.todos.find((x) => x.id === id);
        if (t && t.todoistId && !t.done) {
            tdCloseTask(t.todoistId)
                .then(() => setSync({ status: "ok", msg: "in Todoist erledigt" }))
                .catch((e) => setSync({ status: "error", msg: "Todoist: " + e.message }));
        }
        persist((prev) => ({
            ...prev,
            todos: prev.todos.map((x) => (x.id === id ? { ...x, done: !x.done } : x)),
        }));
    };
    const removeTodo = (id) => persist((prev) => ({ ...prev, todos: prev.todos.filter((t) => t.id !== id) }));
    /* Routinen */
    const addRoutine = (title, cat) => persist((prev) => ({ ...prev, routines: [...prev.routines, { id: uid(), title, cat }] }));
    /* ── Gewohnheiten und Abendplanung ──────────────────── */
    const setRoutineFeld = (id, patch) => persist((prev) => ({
        ...prev,
        routines: (prev.routines || []).map((r) => (r.id === id ? { ...r, ...patch } : r)),
    }));
    const dark = (state.theme || "dark") === "dark";
    DARK = dark;
    const toggleTheme = () => {
        DARK = !dark;
        persist((prev) => ({ ...prev, theme: dark ? "light" : "dark" }));
        buzz(8);
    };
    /* Statusleiste und der Grund, der beim Überziehen hinter der App
       vorschaut, gehören zum Himmel. Gemerkt wird die Farbe für den
       nächsten Start: Der Startschirm steht, bevor diese Datei hier
       geladen ist, und wüsste sonst nicht, ob es Tag oder Nacht ist. */
    useEffect(() => {
        if (typeof document === "undefined" || !loaded)
            return;
        const himmel = dark ? "#0E1B2A" : "#1F5A93";
        document.documentElement.style.background = himmel;
        document.body.style.background = himmel;
        const m = document.querySelector('meta[name="theme-color"]');
        if (m)
            m.setAttribute("content", himmel);
        try {
            window.localStorage.setItem("planer-himmel", himmel);
        }
        catch (e) { /* kein Speicher - dann eben in der Grundfarbe */ }
    }, [dark, loaded]);

    const catsNow = state.cats || DEFAULT_CATS;
    const saveCats = (next) => {
        applyCats(next);
        persist((prev) => ({ ...prev, cats: next }));
    };
    const setCatField = (key, field, value) => saveCats({ ...catsNow, [key]: { ...catsNow[key], [field]: value } });
    const addCat = (label, color) => saveCats({ ...catsNow, ["c" + uid()]: { label: label, color: color } });
    const removeCat = (key) => {
        const next = { ...catsNow };
        delete next[key];
        if (Object.keys(next).length === 0)
            return;
        saveCats(next);
    };
    const setRoutineTarget = (id, weekTarget) => persist((prev) => ({
        ...prev,
        routines: prev.routines.map((r) => (r.id === id ? { ...r, weekTarget } : r)),
    }));
    const removeRoutine = (id) => persist((prev) => ({ ...prev, routines: prev.routines.filter((r) => r.id !== id) }));
    /* Gerechnet wird im Updater, nicht davor: Vorher griff das auf den
       Stand zu, der beim Zeichnen galt. Hakte man zwei Routinen schnell
       hintereinander ab, rechnete die zweite noch mit der Liste von vor
       der ersten - und überschrieb sie damit. Das Häkchen erschien kurz
       und war wieder weg. Im Routinenband stehen die Knöpfe nebeneinander,
       dort passiert genau das besonders leicht. */
    /* Eine Routine aus dem Band ins Raster gezogen. Sie wird zu einer
       halben Stunde an der Stelle, auf die gezeigt wurde.

       Ohne Detailfenster danach: Der Termin ist mit Titel, Farbe und
       Dauer schon vollständig, und das Fenster legte sich ausgerechnet
       über das Raster, in dem man gerade weiterplant. Wer doch etwas
       ändern will, tippt den Block an. */
    const routineEinplanen = (r, tag, start) => {
        if (!r || !tag)
            return;
        addBlock(tag, start, { title: r.title, cat: r.cat, dur: ROUTINE_DAUER, stillAnlegen: true });
    };
    const toggleCheck = (routineId, key) => {
        persist((prev) => ({
            ...prev,
            checks: { ...prev.checks, [key]: checksUmschalten(prev.checks, routineId, key) },
        }));
    };
    /* ── Render ── */
    /* Welchen Tag hakt das Routinenband ab */
    const routinenZielTag = abhakTag(selectedDay, weekStart, todayKey);
    if (!loaded) {
        return (React.createElement("div", { className: "pl-root flex items-center justify-center", style: { minHeight: "100vh" } },
            React.createElement("span", { className: "text-sm" }, "Plan wird geladen\u2026")));
    }
    const satz = view !== "woche" ? "" : bestaetigt
        || bergSatz({ laeufe: laeufe, days: days, visibleDays: visibleDays, todayKey: todayKey, selectedDay: selectedDay });
    return (React.createElement("div", { className: "pl-root" + (dark ? " pl-dark" : "") },
        React.createElement("style", null, `
        .pl-root{
          /* "Bergkamm": Oben ist Himmel, darunter liegt Schnee, und die
             Karte mit dem Raster wächst als Kamm in den Himmel hinein.
             Der Himmel trägt die Stimmung und alles, was die App sagt;
             die Karte trägt die Information. */
          --himmel:#1F5A93; --himmel-ink:#FFFFFF; --himmel-leise:#CFE2F4; --himmel-warn:#FFD6D3;
          --fern:#417DB6; --ferner:#2A68A3; --fels:#E1EBF5;
          --paper:#E9F0F7; --card:#FFFFFF; --feld:#ECF2F8; --ink:#132A42; --muted:#53677C;
          --line:#D0DDE9; --line-soft:#E3EAF1;
          --hover:#F4F8FC;
          /* Das Rot der Wegmarken, siehe akzent(): nur für "hier bist du" */
          --akzent:#D6242C;
          /* Fokusrahmen: blau, weil ein roter nach Fehler aussieht */
          --fokus:#1F5A93;
          --wahl:#FFFFFF; --wahl-ink:#132A42;
          --leiste:rgba(255,255,255,.95);
          --schleier:rgba(11,26,42,.44);
          /* Weiche Kurve fuer alle Uebergaenge - laesst Bewegung ausrollen
             statt abrupt zu stoppen */
          --weich:cubic-bezier(.22,.8,.28,1);
          /* Tiefe kommt ueber Schatten statt ueber harte Kanten. Der
             Schatten hat den Ton der Schrift, ein neutralgrauer saehe
             auf dem blaeulichen Schnee schmutzig aus. */
          --schein:0 1px 2px rgba(19,42,66,.05), 0 4px 14px -5px rgba(19,42,66,.12);
          --schein-hoch:0 2px 5px rgba(19,42,66,.07), 0 10px 26px -8px rgba(19,42,66,.20);
          --schein-sheet:0 2px 8px rgba(19,42,66,.10), 0 30px 60px -18px rgba(19,42,66,.40);
          background:var(--paper); color:var(--ink); min-height:100vh;
          font-family:'Overpass',ui-sans-serif,system-ui,sans-serif;font-weight:500;
          -webkit-font-smoothing:antialiased;
        }
        .pl-root *{box-sizing:border-box;}
        /* Zeiten und Zahlen: gleich breite Ziffern, damit nichts zappelt,
           wenn eine Uhr weiterspringt. Eine eigene Schreibmaschinen-
           schrift braucht es dafür nicht mehr. */
        .mono{font-variant-numeric:tabular-nums;}
        .pl-root .font-medium{font-weight:600;}
        .pl-root .font-semibold{font-weight:700;}
        /* Die kleinen Überschriften stehen in normaler Schreibung: In
           Versalien las man sie Buchstabe für Buchstabe. */
        .pl-root .uppercase{text-transform:none;}
        .pl-root .tracking-widest{letter-spacing:0;}
        .pl-muted{color:var(--muted);}
        /* Flaechen tragen eine zarte Kante plus weichen Schein - die harte
           1px-Linie allein wirkte kantig */
        .pl-card{background:var(--card);border:1px solid var(--line-soft);
          border-radius:14px;box-shadow:var(--schein);}
        .pl-hair{border-color:var(--line-soft);}
        /* Das Raster ist die Karte, aus der die Berge wachsen. Oben hat sie
           deshalb keinen Rand und keine Ecken - dort ist sie der Kamm. Am
           Handy geht sie ganz an den Rand: Jeder Pixel Breite ist einer
           mehr fuer die Titel. */
        .pl-raster{overflow:clip;}
        .pl-rasterkarte{background:var(--card);}
        @media(min-width:1024px){.pl-raster{border-radius:0 0 16px 16px;}}
        .pl-btn{border:1px solid var(--line);background:var(--card);color:var(--ink);
          transition:background .2s var(--weich),border-color .2s var(--weich),
            box-shadow .2s var(--weich),transform .2s var(--weich);}
        /* Nur mit echter Maus anheben - auf dem Tablet bliebe der Hover
           nach dem Tippen sonst haengen */
        @media (hover:hover){
          .pl-btn:hover{background:var(--hover);border-color:var(--line);
            box-shadow:var(--schein-hoch);transform:translateY(-1px);}
        }
        .pl-btn:active{transform:translateY(0);box-shadow:var(--schein);}
        .pl-dark{
          /* Nachts steht derselbe Berg im Dunkeln: Himmel fast schwarzblau,
             die Karte davor eine Stufe heller. */
          --himmel:#0E1B2A; --himmel-ink:#EEF5FC; --himmel-leise:#A3B8CD; --himmel-warn:#FF9298;
          --fern:#17334E; --ferner:#122639; --fels:#223850;
          --paper:#13212F; --card:#1A2B3E; --feld:#27405A; --ink:#EEF5FC; --muted:#A3B8CD;
          --line:#374D64; --line-soft:#2A3E54;
          --hover:#223649;
          --akzent:#F0525A;
          --fokus:#7FB6EA;
          --wahl:#27405A; --wahl-ink:#EEF5FC;
          --leiste:rgba(22,37,54,.95);
          --schleier:rgba(4,10,17,.58);
          --schein:0 1px 2px rgba(0,0,0,.25), 0 3px 10px -4px rgba(0,0,0,.35);
          --schein-hoch:0 2px 4px rgba(0,0,0,.35), 0 8px 20px -6px rgba(0,0,0,.50);
          --schein-sheet:0 2px 6px rgba(0,0,0,.40), 0 28px 56px -18px rgba(0,0,0,.65);
          color-scheme:dark;
        }
        .pl-dark input,.pl-dark textarea{color:var(--ink);}
        .pl-dark input::placeholder,.pl-dark textarea::placeholder{color:var(--muted);}
        .pl-btn:focus-visible,.pl-tap:focus-visible{outline:2px solid var(--fokus);outline-offset:2px;}
        .pl-slot{transition:background .18s var(--weich);}
        /* Nur wo es wirklich ein Darüberfahren gibt: Am Handy bliebe die
           Spalte nach dem Antippen sonst eingefärbt stehen */
        @media(hover:hover){
          .pl-slot:hover{background:rgba(65,125,182,.09);}
          .pl-arm .pl-slot:hover{background:rgba(65,125,182,.2);}
        }
        .pl-block{border-radius:5px;overflow:hidden;text-align:left;width:100%;
          transition:filter .2s var(--weich),box-shadow .2s var(--weich);}
        @media (hover:hover){
          .pl-block:hover{filter:brightness(.97);box-shadow:var(--schein-hoch);}
        }
        /* ── Scrollbalken ───────────────────────────────────────
           Eine graue Rinne mit Daumen ist ein Fenstergriff aus den
           Neunzigern: sie nimmt Breite weg, steht immer da und sagt
           nur, was der Inhalt selbst schon zeigt. Hier bleibt sie
           unsichtbar, bis die Maus im Feld ist - dann ein schmaler
           Strich ohne Rinne, ohne Rahmen, ohne Pfeile. Am Fingergerät
           gar nichts, dort schiebt man den Inhalt ohnehin direkt. */
        .pl-scroll{scrollbar-width:thin;scrollbar-color:transparent transparent;}
        .pl-scroll:hover,.pl-scroll:focus-within{scrollbar-color:var(--line) transparent;}
        .pl-scroll::-webkit-scrollbar{width:7px;height:7px;}
        .pl-scroll::-webkit-scrollbar-track{background:transparent;}
        .pl-scroll::-webkit-scrollbar-thumb{background:transparent;border-radius:999px;
          transition:background .2s linear;}
        .pl-scroll:hover::-webkit-scrollbar-thumb,
        .pl-scroll:focus-within::-webkit-scrollbar-thumb{background:var(--line);}
        .pl-scroll::-webkit-scrollbar-thumb:hover{background:var(--muted);}
        @media(hover:none){
          .pl-scroll{scrollbar-width:none;}
          .pl-scroll::-webkit-scrollbar{display:none;}
        }
        /* Auch der Balken der ganzen Seite: dünn und ohne Rinne, damit
           er nicht als grauer Streifen neben dem Papier steht. */
        html{scrollbar-width:thin;scrollbar-color:var(--line) transparent;}
        body::-webkit-scrollbar{width:9px;}
        body::-webkit-scrollbar-track{background:transparent;}
        body::-webkit-scrollbar-thumb{background:var(--line);border-radius:999px;}
        body::-webkit-scrollbar-thumb:hover{background:var(--muted);}
        /* Im Raster gar kein Balken: welche Stunde oben steht, sagt die
           Stundenleiste links viel genauer als ein Daumen - und die
           sieben Pixel Rinne schnitten die Sonntagsspalte an. Dass es
           weitergeht, zeigt stattdessen eine weiche Kante. */
        .pl-tagscroll{scrollbar-width:none;-ms-overflow-style:none;}
        .pl-tagscroll::-webkit-scrollbar{display:none;}
        .pl-kante{position:absolute;left:0;right:0;height:26px;pointer-events:none;
          opacity:0;transition:opacity .2s linear;z-index:12;}
        .pl-kante.an{opacity:1;}
        .pl-kante-oben{top:0;
          background:linear-gradient(to bottom,var(--card) 10%,transparent);}
        .pl-kante-unten{bottom:0;
          background:linear-gradient(to top,var(--card) 10%,transparent);}
        /* ── Am Himmel ──────────────────────────────────────────
           Hier steht, was die App sagt und womit man blättert. Knöpfe
           haben oben keinen Kasten: Acht weiße Plättchen nebeneinander
           waren lauter als der Kalender darunter. Nur das Plus ist
           gefüllt, weil es das ist, wofür man herkommt. */
        .pl-himmel{background:var(--himmel);color:var(--himmel-ink);
          padding-top:env(safe-area-inset-top);}
        .pl-wolke{display:inline-flex;align-items:center;justify-content:center;gap:7px;
          flex-shrink:0;min-width:42px;min-height:42px;padding:0 11px;border-radius:999px;
          color:var(--himmel-leise);font-size:14px;font-weight:600;white-space:nowrap;
          transition:background .2s var(--weich),color .2s var(--weich);}
        .pl-wolke:disabled{opacity:.45;cursor:default;}
        @media(hover:hover){.pl-wolke:not(:disabled):hover{background:rgba(255,255,255,.13);color:var(--himmel-ink);}}
        .pl-wolke:focus-visible,.pl-wahl button:focus-visible,.pl-kettentag:focus-visible,
        .pl-plus:focus-visible{outline:2px solid var(--himmel-ink);outline-offset:-3px;}
        .pl-plus:focus-visible{outline-offset:2px;}
        .pl-plus{display:inline-flex;align-items:center;justify-content:center;gap:6px;flex-shrink:0;
          width:44px;height:44px;border-radius:999px;background:var(--himmel-ink);color:#132A42;
          font-size:14.5px;font-weight:700;transition:transform .2s var(--weich);}
        .pl-plus:active{transform:scale(.95);}
        /* Der eine Satz, der sagt, wo man steht. Die Schrift folgt der
           Breite des Schirms, damit er auf jedem Handy in eine Zeile passt. */
        .pl-satz{font-weight:800;letter-spacing:-.01em;line-height:1.2;
          font-size:clamp(20px,6.6vw,26px);
          white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
        .pl-obenzeile{display:flex;align-items:center;gap:2px;min-height:44px;padding:3px 8px 0 16px;}
        .pl-obenzeile .pl-satz{display:none;}
        .pl-stand{display:flex;align-items:center;gap:7px;flex:1;min-width:0;min-height:40px;
          text-align:left;color:var(--himmel-leise);font-size:13px;}
        .pl-stand.schlecht{color:var(--himmel-warn);}
        /* Zwei Teile, eine Zeile hoch: Passt der Nachsatz nicht mehr,
           rutscht er in die zweite Zeile und damit aus dem Bild. */
        .pl-stand-text{display:flex;flex-wrap:wrap;min-width:0;height:1.35em;line-height:1.35;overflow:hidden;text-align:left;}
        .pl-stand-text span{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:pre;}
        /* Am Handy drei Zeilen: Woche und Plus, der Satz, die Ansicht. Am
           großen Schirm steht alles in einer, und der Satz rückt nach oben
           neben den Abgleich - sonst fehlte dem Raster seine Höhe. */
        .pl-kopf{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;
          grid-template-areas:"nav nav plus" "satz satz satz" "wahl werk werk" "legen legen legen";padding:0 10px;}
        .pl-kopf-nav{grid-area:nav;display:flex;align-items:center;min-width:0;}
        .pl-kopf-nav .pl-wolke{min-width:38px;padding:0 9px;}
        .pl-spanne{display:flex;align-items:baseline;gap:7px;min-width:0;white-space:nowrap;
          font-size:15px;color:var(--himmel-leise);}
        .pl-spanne b{font-size:16.5px;font-weight:800;color:var(--himmel-ink);}
        .pl-kopf .pl-plus{grid-area:plus;justify-self:end;}
        .pl-kopf .pl-satz{grid-area:satz;padding:3px 6px 0;}
        .pl-kopf .pl-wahl{grid-area:wahl;}
        .pl-kopf-werk{grid-area:werk;display:flex;justify-self:end;}
        .pl-kopf-werk .pl-wolke{min-width:40px;padding:0 9px;}
        .pl-legen{grid-area:legen;margin:4px 6px 10px;padding:12px 14px;border-radius:14px;
          background:var(--card);color:var(--ink);display:flex;flex-direction:column;gap:10px;}
        .pl-wahl{display:flex;}
        .pl-wahl button{min-height:44px;padding:0 1px;}
        .pl-wahl span{display:flex;align-items:center;height:32px;padding:0 13px;border-radius:999px;
          color:var(--himmel-leise);font-size:14.5px;font-weight:600;white-space:nowrap;
          transition:background .2s var(--weich),color .2s var(--weich);}
        .pl-wahl button[aria-pressed=true] span{background:var(--wahl);color:var(--wahl-ink);font-weight:700;}
        @media(max-width:359px){.pl-wahl span{padding:0 9px;font-size:13.5px;}}
        @media(min-width:768px){
          .pl-obenzeile{padding:6px 16px 0 24px;}
          .pl-obenzeile .pl-satz{display:block;flex:1;min-width:0;font-size:25px;}
          .pl-obenzeile .pl-satz + .pl-stand{flex:0 1 auto;padding:0 8px;}
          .pl-kopf{display:flex;flex-wrap:wrap;padding:0 16px 0 15px;min-height:50px;}
          .pl-kopf .pl-satz{display:none;}
          .pl-kopf .pl-wahl{margin-left:10px;}
          .pl-kopf-werk{margin-left:auto;margin-right:8px;}
          .pl-kopf .pl-plus{width:auto;height:40px;padding:0 18px 0 13px;}
          .pl-legen{flex:0 0 560px;margin-right:calc(100% - 572px);}
        }

        /* ── Der Kamm ───────────────────────────────────────────
           Kopfzeile des Rasters. Die weißen Berge gehören zur Karte und
           sind so hoch wie die geplanten Stunden ihres Tages; dahinter
           steht, blauer, die ganze Woche. Am Handy bleibt er beim
           Scrollen oben stehen - sonst weiß man am Abend nicht mehr,
           welche Spalte welcher Tag ist. Nur der leere Himmel darüber
           rutscht hinaus (--weg). Deshalb auch clip statt hidden am
           Rahmen: hidden macht aus ihm ein eigenes Scrollfeld, und
           darin klebt nichts mehr. */
        .pl-tagkopf{position:relative;--namen:27px;height:calc(var(--tal) + var(--namen));}
        .pl-tagkopf::after{content:"";position:absolute;left:0;right:0;bottom:0;
          height:calc(var(--namen) + .5px);background:var(--card);}
        .pl-fernkamm{position:absolute;left:0;right:0;bottom:var(--namen);height:36px;overflow:hidden;
          color:var(--fern);pointer-events:none;}
        .pl-fernkamm svg{display:block;}
        .pl-fernberge{position:absolute;left:0;right:0;bottom:var(--namen);display:grid;
          grid-template-columns:repeat(7,1fr);align-items:end;color:var(--fern);
          border-bottom:13px solid var(--fern);padding:0 4px;overflow:hidden;pointer-events:none;}
        .pl-fernberge > span{position:relative;display:block;margin:0 -16%;
          transition:height .55s var(--weich);}
        .pl-kette{position:absolute;left:0;right:0;top:0;z-index:4;padding:0 4px;display:grid;
          grid-template-columns:repeat(7,1fr);}
        .pl-kettentag{height:46px;padding-top:1px;line-height:22px;align-self:start;
          display:block;color:var(--himmel-leise);font-size:13px;font-weight:600;white-space:nowrap;}
        .pl-kettentag.vorn{color:var(--himmel-ink);font-weight:800;}
        .pl-gipfelzeile{position:absolute;left:0;right:0;bottom:0;z-index:2;display:grid;}
        .pl-gipfel{position:relative;display:block;height:calc(36px + var(--namen));padding:36px 0 0;}
        .pl-berg{position:absolute;left:50%;bottom:var(--namen);
          width:calc(100% + 1px);max-width:220px;transform:translateX(-50%);
          transition:height .55s var(--weich);}
        .pl-berg svg,.pl-fernberge svg{position:absolute;inset:0;width:100%;height:100%;
          display:block;overflow:visible;}
        .pl-wanderer{position:absolute;width:12px;height:12px;margin:-6px 0 0 -6px;border-radius:50%;
          background:var(--akzent);box-shadow:0 0 0 2px var(--card);
          transition:left .7s var(--weich),top .7s var(--weich);}
        .pl-wanderer.klein{width:9px;height:9px;margin:-4.5px 0 0 -4.5px;}
        .pl-wanderer.fern{box-shadow:0 0 0 2px var(--himmel);}
        .pl-tagname{position:relative;display:inline-block;line-height:var(--namen);
          font-size:15.5px;font-weight:600;color:var(--ink);white-space:nowrap;}
        .pl-tagname.heute{font-weight:800;}
        .pl-tagname.gewaehlt::after{content:"";position:absolute;left:0;right:0;bottom:3px;
          height:2px;border-radius:2px;background:var(--ink);}
        .pl-tagname.eng{font-size:13px;}
        .pl-gipfel:focus-visible{outline:2px solid var(--fokus);outline-offset:-2px;}
        @media(max-width:1023px){
          .pl-tagkopf{position:sticky;top:calc(-1 * var(--weg));z-index:22;background:var(--himmel);}
        }
        /* Himmel und fernster Kamm hinter Raster und Seitenspalte: am
           großen Schirm über die ganze Breite, dort steht das Raster nur
           links. Am Handy bringt die Kopfzeile ihren Himmel selbst mit,
           weil sie beim Scrollen kleben bleibt. */
        .pl-landschaft{position:relative;display:flex;flex-direction:column;gap:16px;}
        .pl-landschaft > .pl-luft{display:none;}
        .pl-unten{padding-left:16px;padding-right:16px;}
        @media(min-width:768px){.pl-unten{padding-left:24px;padding-right:24px;}}
        @media(min-width:1024px){
          .pl-landschaft{flex-direction:row;padding:4px 24px 12px;}
          .pl-landschaft > .pl-luft{display:block;position:absolute;left:0;right:0;top:0;
            height:calc(var(--tal) + 4px);background:var(--himmel);overflow:hidden;--namen:0px;}
          .pl-landschaft > *:not(.pl-luft){position:relative;}
          .pl-tagkopf .pl-fernkamm{display:none;}
          .pl-unten{padding-left:0;padding-right:0;}
        }
        @media(min-width:1024px){.pl-seite{padding-top:calc(var(--tal) + 14px);}}
        /* Die anderen Bereiche haben denselben Himmel, nur niedriger */
        .pl-horizont{position:relative;height:30px;overflow:hidden;color:var(--fern);}
        .pl-horizont svg{position:absolute;left:0;bottom:0;display:block;}
        .pl-input{background:var(--card);border:1px solid var(--line);color:var(--ink);width:100%;
          transition:border-color .2s var(--weich),box-shadow .2s var(--weich);}
        .pl-input:focus{outline:2px solid var(--fokus);outline-offset:-1px;}
        /* Der Dialog stand vorher in einer harten fast schwarzen Linie -
           jetzt hebt ihn ein weicher Schatten von der Seite ab */
        .pl-sheet{background:var(--card);border:1px solid var(--line-soft);
          box-shadow:var(--schein-sheet);}
        /* Nachts liegt ein Blatt eine Stufe über der Karte - der Schatten
           allein ist im Dunkeln nicht zu sehen */
        .pl-dark .pl-sheet{--card:#23384F;--feld:#2F465F;--line:#435B74;--line-soft:#33495F;--hover:#2B425A;}
        /* Kategorie wählen: kleine Gipfel */
        .pl-gipfelwahl{display:grid;gap:2px 0;margin:0 -6px;max-width:520px;}
        .pl-gipfelwahl button{min-width:0;padding:2px 1px 5px;
          display:flex;flex-direction:column;align-items:center;gap:3px;border-radius:12px;
          color:var(--muted);font-size:12.5px;line-height:1.25;transition:color .2s var(--weich);}
        .pl-gipfelwahl button span{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
        .pl-gipfelwahl button[aria-pressed=true]{color:var(--ink);font-weight:700;}
        .pl-gipfelwahl button:focus-visible{outline:2px solid var(--fokus);outline-offset:-1px;}
        @media(hover:hover){.pl-gipfelwahl button:hover{color:var(--ink);}}
        .pl-tonkopf .pl-feld,.pl-tonkopf .pl-btn{background:var(--card);}
        /* Zeit und Dauer: ein gefülltes Feld statt drei Kästchen */
        .pl-feld{display:flex;align-items:center;border-radius:14px;background:var(--feld);}
        .pl-feld button.pl-schritt{width:44px;height:46px;font-size:20px;font-weight:700;line-height:1;
          border-radius:14px;transition:background .2s var(--weich);}
        @media(hover:hover){.pl-feld button.pl-schritt:hover{background:rgba(65,125,182,.16);}}
        .pl-feld button:focus-visible{outline:2px solid var(--fokus);outline-offset:-2px;}
        @media (prefers-reduced-motion:reduce){.pl-root *{transition:none!important;animation:none!important;}}

        /* Bewegung */
        .pl-bar{transition:width .5s cubic-bezier(.2,.8,.2,1);}
        @keyframes pl-pop{0%{transform:scale(1)}40%{transform:scale(1.32)}100%{transform:scale(1)}}
        .pl-pop{animation:pl-pop .32s cubic-bezier(.34,1.56,.64,1);}
        @keyframes pl-sweep{from{transform:translateX(-100%)}to{transform:translateX(120%)}}
        .pl-sweep::after{content:"";position:absolute;inset:0;pointer-events:none;
          background:linear-gradient(90deg,transparent,rgba(255,255,255,.8),transparent);
          animation:pl-sweep .55s ease-out;}
        @keyframes pl-rise{0%{opacity:0;transform:translateY(6px)}100%{opacity:1;transform:translateY(0)}}
        .pl-rise{animation:pl-rise .3s ease-out;}
        @keyframes pl-fall{
          0%{opacity:1;transform:translate3d(0,0,0) rotate(0deg)}
          100%{opacity:0;transform:translate3d(var(--dx),102vh,0) rotate(var(--rot))}}
        .pl-confetti{position:fixed;top:-14px;z-index:100;pointer-events:none;
          animation:pl-fall linear forwards;}
        @keyframes pl-glow{0%,100%{box-shadow:0 0 0 0 rgba(65,125,182,0)}
          45%{box-shadow:0 0 0 6px rgba(65,125,182,.28)}}
        .pl-glow{animation:pl-glow 1.2s ease-out;}
        @keyframes pl-zoom{from{opacity:0;transform:scale(.9) translateY(10px)}
          to{opacity:1;transform:scale(1) translateY(0)}}
        .pl-zoom{animation:pl-zoom .24s cubic-bezier(.2,.9,.3,1);}
        @keyframes pl-pulse{0%,100%{opacity:1}50%{opacity:.25}}
        .pl-pulse{animation:pl-pulse 1.6s ease-in-out infinite;}
        .pl-digits{display:inline-block;overflow:hidden;height:1.35em;line-height:1.35em;}
        .pl-digits > span{display:inline-block;}
        @keyframes pl-roll-up{from{transform:translateY(105%);opacity:0}to{transform:translateY(0);opacity:1}}
        @keyframes pl-roll-down{from{transform:translateY(-105%);opacity:0}to{transform:translateY(0);opacity:1}}
        .pl-roll-up{animation:pl-roll-up .2s cubic-bezier(.2,.9,.3,1);}
        .pl-roll-down{animation:pl-roll-down .2s cubic-bezier(.2,.9,.3,1);}
        /* Platz für die untere Leiste. Ohne das verschwindet die letzte
           Zeile jeder Ansicht dahinter - und auf Geräten mit Balken am
           unteren Rand zusätzlich dessen Höhe. */
        .pl-unterrand{padding-bottom:calc(60px + env(safe-area-inset-bottom));}
        /* Am großen Schirm schwebt die Leiste 18px über dem Rand und
           braucht deshalb etwas mehr Luft unter dem Inhalt. */
        @media(min-width:768px){.pl-unterrand{padding-bottom:92px;}}
        /* Lernen: vier Tabs im Himmel, das Symbol über dem Wort. Der
           gewählte ist weiß wie die Ansicht im Wochenkopf, und in seinem
           Symbol sitzt der rote Punkt. */
        .pl-lerntabs{display:flex;padding:1px 10px 7px;}
        .pl-lerntabs button{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;
          gap:5px;min-height:56px;padding:7px 2px 5px;border-radius:14px;color:var(--himmel-leise);
          font-size:13px;line-height:1;font-weight:600;white-space:nowrap;
          transition:background .2s var(--weich),color .2s var(--weich);}
        .pl-lerntabs svg{stroke-width:1.9;}
        /* Das ausgefüllte Stück in jedem Symbol. Gilt überall, wo eines steht:
           untere Leiste, "Mehr" und die Lernreiter. Die Lernreiter färben es
           darunter zusätzlich rot, wo man gerade ist. */
        svg .p{fill:currentColor;stroke:none;}
        .pl-lerntabs .p{fill:currentColor;stroke:none;}
        .pl-lerntabs button[aria-current]{background:var(--wahl);color:var(--wahl-ink);font-weight:800;}
        .pl-lerntabs button[aria-current] .p{fill:var(--akzent);}
        .pl-lerntabs button:focus-visible{outline:2px solid var(--himmel-ink);outline-offset:-3px;}
        .pl-lerntabs button[aria-current]:focus-visible{outline-color:var(--akzent);}
        @media(hover:hover){.pl-lerntabs button:not([aria-current]):hover{background:rgba(255,255,255,.13);color:var(--himmel-ink);}}
        /* Prüfungstrainer: füllt den Platz zwischen seinen Tabs (--oben) und
           der unteren Leiste, gescrollt wird nur in ihm. Er malt den Himmel
           selbst weiter; bis er geladen ist, macht das der Hintergrund.
           Die Leiste ist 55 px hoch: 54 der Knopf und ihr Strich oben. */
        .pl-trainer{height:calc(100vh - var(--oben) - 55px - env(safe-area-inset-bottom));
          height:calc(100dvh - var(--oben) - 55px - env(safe-area-inset-bottom));min-height:240px;}
        .pl-trainer iframe{display:block;width:100%;height:100%;border:0;
          background:linear-gradient(var(--himmel) 210px,var(--paper) 0);}
        @media(min-width:768px){
          .pl-lerntabs{gap:4px;padding:0 max(18px,calc((100% - 1040px)/2)) 6px;}
          .pl-lerntabs button{flex:none;flex-direction:row;gap:8px;min-height:44px;padding:0 17px 0 13px;
            border-radius:999px;font-size:15px;}
          /* Läuft unter der schwebenden Leiste durch, wie jede andere Ansicht.
             Den Platz unter dem Inhalt lässt der Trainer selbst (--unten). */
          .pl-trainer{height:calc(100vh - var(--oben));}
        }
        /* "Claude fragen" öffnet sein Fenster im Trainer und kann nur ihn
           abdunkeln. Der Himmel darüber und die Leiste ziehen hier nach. */
        .pl-trainerblatt .pl-himmel{position:relative;}
        .pl-trainerblatt .pl-himmel::after,.pl-trainerblatt .pl-leiste::after{content:"";position:absolute;inset:0;z-index:1;
          background:var(--schleier);}
        /* Zugliste: waagrecht schiebbar, aber ohne sichtbaren Balken -
           der zerschnitte die schmale Zeile. */
        .pl-zugliste{scrollbar-width:none;-ms-overflow-style:none;scroll-behavior:smooth;}
        .pl-zugliste::-webkit-scrollbar{display:none;}
        /* Partiezeilen ruecken beim Zeigen ein Stueck heraus. Nur dort,
           wo es einen Mauszeiger gibt - am Handy gaebe es kein Zeigen,
           nur ein haengenbleibendes Hervorheben nach dem Tippen. */
        .pl-partie{transition:transform .16s cubic-bezier(.2,.8,.25,1), filter .16s linear;}
        @media(hover:hover){.pl-partie:hover{transform:translateX(3px);filter:brightness(1.07);}}
        .pl-partie:active{transform:scale(.993);}
        /* Der Bewertungsbalken waechst mit dem Brett mit */
        .pl-balken{width:10px;}
        @media(min-width:768px){.pl-balken{width:16px;}}
        /* Jede neue Aufgabe blendet auf, statt hart umzuspringen */
        @keyframes pl-brett-auf{from{opacity:0;transform:scale(.985)}to{opacity:1;transform:none}}
        .pl-brett-auf{animation:pl-brett-auf .32s cubic-bezier(.2,.8,.25,1);}
        /* Am Handy nimmt das Brett die volle Breite, am Rechner darf es
           deutlich groesser sein - dort ist Platz und man sieht mehr. */
        .pl-brett{width:100%;max-width:420px;margin:0 auto;}
        .pl-schach{width:100%;}
        .pl-schach-raster{display:flex;flex-direction:column;gap:12px;}
        /* Am Rechner steht das Brett links und alles andere rechts
           daneben. Untereinander war das Brett so klein, weil senkrecht
           kein Platz mehr war - waagrecht ist auf einem PC dagegen
           reichlich davon.

           Die Groesse ist ABZIEHEND gerechnet, nicht anteilig: alles an
           Hoehe, was nicht Kopfleiste, Umschalter, Figurenreihen und
           Fussleiste braucht, gehoert dem Brett. Anteilig (72vh) liess
           auf einem grossen Schirm immer denselben Bruchteil ungenutzt -
           und je groesser der Schirm, desto mehr Leerraum. Die 250px
           sind die Summe des Drumherums, gemessen, nicht geschaetzt. */
        @media(min-width:768px){
          .pl-brett{max-width:min(calc(100vh - 250px), 1000px);}
          .pl-schach{max-width:min(calc(100vh - 250px + 440px), 1620px);margin:0 auto;}
          .pl-schach-raster{
            display:grid;
            /* Am Tablet begrenzt die Breite: 330px sind Seitenrand, Abstand
               und die schmalste rechte Spalte. Ohne das ragte die Seite
               ueber den Schirm hinaus. */
            grid-template-columns:min(calc(100vh - 250px), 1000px, calc(100vw - 330px)) minmax(260px, 400px);
            /* Die sechste Zeile ist leer und nimmt die uebrige Hoehe auf -
               sonst zoege das hohe Brett die rechte Spalte auseinander
               und die Knoepfe stuenden einsam ganz unten. */
            grid-template-rows:auto auto auto auto auto 1fr;
            column-gap:22px;row-gap:12px;align-items:start;
          }
          .pl-k-brett{grid-column:1;grid-row:1 / -1;align-self:start;}
          .pl-k-kennzahlen{grid-column:2;grid-row:1;}
          .pl-k-amzug{grid-column:2;grid-row:2;}
          .pl-k-zugliste{grid-column:2;grid-row:3;}
          .pl-k-status{grid-column:2;grid-row:4;}
          .pl-k-knoepfe{grid-column:2;grid-row:5;}
          .pl-k-voll{grid-column:1 / -1;}
        }
        /* Der Fokus-Timer schwebt über der unteren Leiste statt dahinter.
           Vorher klebte er bei bottom:16 - genau dort, wo seit dem Umbau
           die Leiste sitzt, und mit derselben Ebene: Er verschwand hinter
           ihr. Die Werte entsprechen der Höhe der Leiste plus etwas Luft,
           am Rechner schwebt sie zusätzlich 18px über dem Rand. */
        .pl-timer{position:fixed;left:50%;transform:translateX(-50%);
          z-index:41;border:none;cursor:pointer;
          bottom:calc(68px + env(safe-area-inset-bottom));}
        @media(min-width:768px){.pl-timer{bottom:86px;}}
        /* Beschriftungen, die nur am großen Schirm Platz haben */
        .pl-nur-breit{display:none;}
        @media(min-width:768px){.pl-nur-breit{display:inline;}}
        @media(min-width:768px) and (max-width:899px){.pl-kopf-werk .pl-nur-breit{display:none;}}
        /* Die untere Leiste: am Handy am Rand festgeklebt, am großen
           Schirm freischwebend - über die volle Breite sähe sie dort
           aus wie ein abgeschnittener Fuß. */
        .pl-leiste{position:fixed;left:0;right:0;bottom:0;z-index:40;
          border-top:1px solid var(--line);
          padding-bottom:env(safe-area-inset-bottom);}
        @media(min-width:768px){
          .pl-leiste{left:50%;right:auto;bottom:18px;transform:translateX(-50%);
            border:1px solid var(--line);border-radius:999px;overflow:hidden;
            box-shadow:0 10px 30px rgba(0,0,0,.22);padding-bottom:0;}
          .pl-leiste > div{min-width:340px;}
        }
      `),
        React.createElement(ObereLeiste, {
            satz: satz, sync: sync, cloud: cloud, canUndo: canUndo, onUndo: undo,
            onSuche: () => setSucheOffen(true),
            onAssi: () => setAssiOffen(true),
            onAbgleich: () => syncCloud(false),
        }),
        /* Außerhalb des Bereichs, der beim Wechseln hereinrutscht: Die
           Landschaft bleibt stehen, nur der Inhalt davor wechselt. */
        view !== "woche" && view !== "lernen" && React.createElement(Horizont, null),
        /* Lernen baut sich seinen Himmel selbst: Tabs, darunter der Trainer mit
           seinem Berg oder der Lernplan. Steht deshalb nicht im Bereich darunter. */
        React.createElement(LernBereich, { sichtbar: view === "lernen", teil: lernTeil, onTeil: setLernTeil, plan: () => React.createElement(LearnView, { weeks: studyWeeks, exams: studyExams, done: state.studyDone || {}, onToggleTask: toggleStudyTask, onPlanTask: planStudyTask, weekIdx: Math.min(weekIdx, Math.max(0, studyWeeks.length - 1)), setWeekIdx: setWeekIdx, today: today, onWeekField: setWeekField, onAddTask: addStudyTask, onEditTask: editStudyTask, onDeleteTask: deleteStudyTask, onExamField: setExamField, onAddExam: addExam, onDeleteExam: deleteExam, onDeleteVorbei: deleteExamsVorbei, onReset: resetStudyPlan, lernProjekte: (state.projects || []).filter((p) => p.imLernen), projectStats: projectStats, onPlanProject: startPlacing, minuten: studyMinuten }) }),
        React.createElement("div", { className: "pl-unterrand", ref: inhaltRef, style: view === "lernen" ? { display: "none" } : undefined },
            view === "woche" && (React.createElement(React.Fragment, null,
                React.createElement(Wochenkopf, {
                    weekStart: weekStart, satz: satz, cols: cols, zoom: zoom, schmal: viewW < 600,
                    beschaeftigt: sync.status === "loading",
                    onWoche: (n) => setWeekStart(addDays(weekStart, n)),
                    onHeute: () => { setWeekStart(mondayOf(new Date())); setSelectedDay(todayKey); },
                    onCols: setCols,
                    onZoom: () => setZoom(zoom === "klein" ? "normal" : zoom === "normal" ? "gross" : "klein"),
                    onTermin: addTerminHere, onHolen: fetchCal, onSichern: syncWeek,
                },
                    /* Etwas aus der Liste wird gerade von Hand gelegt */
                    manualPick && (React.createElement("div", { className: "pl-rise pl-legen" },
                        React.createElement("div", { className: "flex items-center gap-2" },
                            React.createElement("span", { className: "font-semibold truncate flex-1", style: { color: lift((CATS[manualPick.cat] || {}).color) } }, manualPick.title),
                            React.createElement("button", { onClick: () => setManualPick(null), className: "pl-btn px-3 py-2 rounded text-xs" }, "Abbrechen")),
                        React.createElement("div", { className: "flex items-center gap-1" },
                            React.createElement("span", { className: "text-xs pl-muted shrink-0 pr-1" }, "Dauer"),
                            [30, 60, 90, 120, 180].map((m) => {
                                const farbe = satt((CATS[manualPick.cat] || {}).color || "#5F7388");
                                return (React.createElement("button", { key: m, onClick: () => setManualPick({ ...manualPick, est: m }), "aria-pressed": manualPick.est === m, className: "pl-btn flex-1 py-2 rounded mono text-xs", style: manualPick.est === m
                                        ? { background: farbe, color: "#FFF", borderColor: farbe }
                                        : {} }, m >= 60 ? `${m / 60}h`.replace(".", ",") : `${m}m`));
                            })),
                        React.createElement("span", { className: "text-xs pl-muted" }, "Tippe jetzt die Startzeit im Raster an.")))),
                /* --tal: wie viel Himmel über den Tagesnamen steht. Mit der
                   Kette aller sieben Tage dahinter braucht es mehr davon. */
                React.createElement("div", { className: "pl-landschaft", style: { "--tal": cols < 7 ? "68px" : "46px" } },
                    React.createElement("div", { className: "pl-luft", "aria-hidden": "true" },
                        React.createElement("div", { className: "pl-fernkamm", style: cols < 7 ? { color: "var(--ferner)" } : undefined },
                            React.createElement(Kette, { pfad: KETTE_FERN, hoch: 36 }))),
                    React.createElement("div", { className: "flex-1 min-w-0" },
                        React.createElement("div", { className: `pl-raster ${manualPick ? "pl-arm" : ""}` },
                            React.createElement(Grid, { visibleDays: visibleDays, todayKey: todayKey, now: now, blocksFor: blocksFor, onSlot: handleSlotClick, onBlock: (b) => setDetailId(b.id), onMove: moveBlock, gridRef: gridRef, ppm: ppm, maxH: gridMaxH,
                                woche: days, laeufe: laeufe, offenId: detailId,
                                selectedDay: selectedDay, onSelectDay: setSelectedDay,
                                /* Unter dem Raster kommt am großen Schirm nichts
                                   mehr - also darf es die restliche Höhe nehmen. */
                                fuellen: true,
                                /* Und solange niemand einen Maßstab erzwungen hat,
                                   richtet sich der Tag nach dieser Höhe, statt
                                   darin zu scrollen. */
                                anpassen: zoom === "normal",
                                /* Unter dem Raster steht jetzt doch etwas: das
                                   Routinenband. Seine gemessene Höhe gehört
                                   nicht zum Raster. */
                                untenRef: bandRef,
                                untenStand: (state.routines || []).length })),
                        React.createElement(RoutinenBand, {
                            routines: state.routines, checks: state.checks,
                            weekStart: weekStart, zielTag: routinenZielTag,
                            heuteKey: todayKey, today: today,
                            onToggle: toggleCheck, onEinplanen: routineEinplanen, bandRef: bandRef })),
                    React.createElement("aside", { className: "pl-unten pl-seite lg:w-80 shrink-0 flex flex-col gap-3" },
                        React.createElement("div", { className: "flex gap-1" },
                            React.createElement(TabBtn, { active: panel === "todos", onClick: () => setPanel("todos"), icon: List, label: "To-dos" }),
                            React.createElement(TabBtn, { active: panel === "projekte", onClick: () => setPanel("projekte"), icon: Target, label: "Projekte" }),
                            React.createElement(TabBtn, { active: panel === "vorlage", onClick: () => setPanel("vorlage"), icon: LayoutGrid, label: "Vorlage" })),
                        panel === "todos" && (React.createElement(TodoPanel, { todos: state.todos, plan: todoPlan, onAdd: addTodo, onToggle: toggleTodo, onRemove: removeTodo, onPlan: startPlacing, onOpenBlock: (id) => setDetailId(id), pending: manualPick, onImportTodoist: importTodoist })),
                        panel === "projekte" && (React.createElement(ProjectPanel, { projects: state.projects || [], stats: projectStats, onAdd: addProject, onRemove: removeProject, onTarget: setProjectTarget, onPlan: startPlacing, onToggleLearn: toggleProjectLearn })),
                        panel === "vorlage" && (React.createElement(TemplatePanel, { template: state.template || [], onApply: applyTemplate, onSaveWeek: saveWeekAsTemplate, onRemove: removeTemplateEntry, onToggleAuto: toggleTemplateAuto })))))),
            view === "training" && (React.createElement("div", { className: "px-4 md:px-6 pb-6 md:max-w-2xl md:mx-auto" },
                React.createElement(TrainingView, {
                    training: trainingNow, heuteKey: todayKey,
                    onLog: logSession, onRemoveSession: removeSession, onEditSession: editSession,
                    onCheck: setCheck, onTypeField: setTypeField, onAddType: addTrainingType,
                    onRemoveType: removeTrainingType, onGoalField: setGoalField,
                    onToggleEx: toggleExercise, onWeight: setWeight, onExField: setExField,
                    onAddEx: addExercise, onRemoveEx: removeExercise,
                    onMilestone: setMilestone, onAddMilestone: addMilestone, onRemoveMilestone: removeMilestone, onHinweis: setHinweis,
                    onPlan: (ty) => startPlacing({
                        title: ty.name,
                        /* Der Tag bleibt am Termin hängen - im Wochenplan
                           weiß er damit, welche Einheit gemeint ist. */
                        trainId: ty.id,
                        cat: Object.keys(CATS).find((k) => CATS[k].label === "Training") || "training",
                        est: (ty.routine === "Bouldern" ? 90 : /boulder|limit|flow|capacity/i.test(ty.name) ? 120 : 75),
                    }),
                }))),
            view === "rezepte" && (React.createElement(RecipeList, { recipes: state.recipes || [], filter: recipeFilter, query: recipeQuery, onFilter: setRecipeFilter, onQuery: setRecipeQuery, onAdd: addRecipe, onOpen: (id) => setRecipeOpen(id), onKi: () => setRecipeKi(true), onEinfuegen: () => setRecipePaste(true) })),
            view === "bibel" && (React.createElement(BibelView, { heute: tagesVers, gelesen: bibel.gelesen || [], onOeffnen: () => setVersOffen(true) })),
            view === "schach" && (React.createElement(SchachBereich, { stand: schachStand, onErgebnis: schachErgebnis, onZuruecksetzen: schachZuruecksetzen, onStufe: schachStufe, onTon: schachTon, onAnalyseStufe: schachAnalyseStufe })),
            view === "auswerten" && (React.createElement("div", { className: "px-4 md:px-6 pb-6 flex flex-col gap-3 md:max-w-2xl md:mx-auto" },
                React.createElement("div", { className: "flex items-center justify-center gap-2" },
                    React.createElement("button", { onClick: () => setWeekStart(addDays(weekStart, -7)), className: "pl-btn p-2 rounded", "aria-label": "Woche zur\u00FCck" },
                        React.createElement(ChevronLeft, { size: 16 })),
                    React.createElement("span", { className: "mono text-sm" },
                        React.createElement("b", null, "KW " + isoWeek(weekStart)),
                        " " + wochenSpanne(weekStart)),
                    React.createElement("button", { onClick: () => setWeekStart(addDays(weekStart, 7)), className: "pl-btn p-2 rounded", "aria-label": "Woche vor" },
                        React.createElement(ChevronRight, { size: 16 }))),
                React.createElement(TrainingSummary, {
                    training: trainingNow, heuteKey: todayKey,
                    onOpen: () => goView("training"),
                }),
                React.createElement(ReviewPanel, { stats: weekStats, routines: state.routines, yearGrid: yearGrid, onPickWeek: (d) => setWeekStart(mondayOf(d)), onDemo: loadDemo, onReset: resetAll, onConfetti: testConfetti, onStatus: setBlockStatus, onOpen: (id) => setDetailId(id) }),
                React.createElement(ProjectPanel, { projects: state.projects || [], stats: projectStats, onAdd: addProject, onRemove: removeProject, onTarget: setProjectTarget, onPlan: startPlacing, onToggleLearn: toggleProjectLearn }),
                React.createElement(NotifyPanel, {
                    an: erinnern && notifyRecht === "granted",
                    notify: notify, recht: notifyRecht, fragt: rechtFrage,
                    stand: hinweisStand, gelesen: vorrat.stand, jetzt: now,
                    onAnschalten: notifyAnschalten,
                    onAus: () => erinnernSetzen(false),
                    onGeprueft: () => setNeuStellen((n) => n + 1),
                    onVorlauf: (m) => setNotify({ vorlauf: m }),
                    onKalender: (an) => setNotify({ kalender: an }),
                }),
                React.createElement(PostfachPanel, {
                    anzahl: mails.length, fehler: postFehler,
                    onGesetzt: () => setPostKeyStand((n) => n + 1),
                }),
                React.createElement(ProtokollPanel, null),
                React.createElement(CatPanel, { cats: catsNow, onField: setCatField, onAdd: addCat, onRemove: removeCat }),
                React.createElement(RoutinePanel, { routines: state.routines, checks: state.checks, days: days, weekStart: weekStart, today: today, onAdd: addRoutine, onRemove: removeRoutine, onToggle: toggleCheck, onTarget: setRoutineTarget, onFeld: setRoutineFeld, onPlan: (r) => startPlacing({ title: r.title, cat: r.cat, est: 60 }) })))),
        timer && (React.createElement(FocusTimer, { timer: timer, beat: beat, onPause: pauseFocus, onSkip: advanceFocus, onStop: () => stopFocus(false), onDone: () => stopFocus(true), tonAn: (state.notify || {}).ton !== false, onTon: () => setNotify({ ton: (state.notify || {}).ton === false }) })),
        versOffen && tagesVers && (React.createElement(VersSheet, {
            vers: tagesVers, onClose: () => setVersOffen(false),
            onAlle: () => { setVersOffen(false); goView("bibel"); },
        })),
        React.createElement(Confetti, { trigger: celebration === null || celebration === void 0 ? void 0 : celebration.id }),
        celebration && (React.createElement("button", { onClick: () => setCelebration(null), className: "fixed inset-0 z-50 flex items-center justify-center p-6", style: { background: "var(--schleier)" } },
            React.createElement("div", { className: "pl-sheet pl-rise rounded-lg px-8 py-6 text-center" },
                React.createElement("div", { className: "mono text-xs pl-muted uppercase tracking-widest mb-1" }, "geschafft"),
                React.createElement("div", { className: "text-4xl font-semibold", style: { color: lift(celebration.color) } }, celebration.title),
                React.createElement("div", { className: "text-sm pl-muted mt-1" }, celebration.sub)))),
        detailBlock && (React.createElement(BlockDetail, { block: detailBlock, now: now, projects: state.projects || [],
            frisch: neuRef.current === detailBlock.id, nachbarn: blocksFor(detailBlock.day),
            /* Training direkt am Termin: eintragen, abhaken, Gewicht
               stellen - ohne den Bereich zu wechseln. */
            training: trainingNow,
            onLogTraining: (typeId, tag) => {
                logSession(typeId, tag);
                /* Wer einträgt, war dort - dann soll der Termin nicht
                   weiter als offen danebenstehen. */
                if (detailBlock.status !== "done")
                    setBlockStatus(detailBlock.id, "done");
            },
            onToggleEx: toggleExercise, onWeight: setWeight,
            onEditSession: editSession, onRemoveSession: removeSession,
            onClose: () => setDetailId(null), onEdit: () => { setEditor(detailBlock); setDetailId(null); }, onStatus: (st) => setBlockStatus(detailBlock.id, st), onSave: (patch) => updateBlock(detailBlock.id, patch), onKurs: kursSetzen, onFocus: (b) => { startFocus(b); setDetailId(null); }, onMakeTodo: blockZuTodo, todo: detailBlock && detailBlock.todoId ? state.todos.find((t) => t.id === detailBlock.todoId) : null, onDelete: () => { removeBlockAndCalendar(detailBlock.id); setDetailId(null); }, onSync: () => syncBlock(detailBlock), syncing: sync.status === "loading" })),
        editor && (React.createElement(BlockEditor, { block: editor, onClose: () => setEditor(null), onSave: (patch) => { updateBlock(editor.id, patch); setEditor((e) => ({ ...e, ...(typeof patch === "function" ? patch(e) : patch) })); }, onDelete: () => { removeBlock(editor.id); setEditor(null); }, onSync: () => syncBlock(editor), onRepeat: toggleRepeat, projects: state.projects || [], syncing: sync.status === "loading" })),
        offenesRezept && (React.createElement(RecipeView, {
            recipe: offenesRezept, onClose: () => setRecipeOpen(null),
            onEdit: () => { setRecipeEdit(offenesRezept.id); setRecipeOpen(null); },
        })),
        recipeKi && (React.createElement(RecipeAiSheet, {
            onClose: () => setRecipeKi(false),
            onFertig: (r) => {
                persist((prev) => ({ ...prev, recipes: [r, ...(prev.recipes || [])] }));
                setRecipeKi(false);
                /* Gleich zum Nachbessern öffnen - Claude rät bei Mengen manchmal */
                setRecipeEdit(r.id);
            },
        })),
        assiOffen && (React.createElement(AssiSheet, {
            state: state, blocksFor: blocksFor, heuteK: todayKey,
            katKeys: Object.keys(catsNow), mails: mails,
            onAnlegen: assiAnlegen,
            onClose: () => setAssiOffen(false),
        })),
        sucheOffen && (React.createElement(SearchSheet, {
            state: state, onClose: () => setSucheOffen(false), onZiel: suchZiel,
        })),
        mehrOffen && (React.createElement(MehrSheet, {
            view: view, dark: dark, cloud: cloud, kontoName: kontoName,
            onView: goView, onClose: () => setMehrOffen(false),
            onAbgleich: () => syncCloud(false),
            onLaden: cloudLaden, onSichern: cloudSpeichern,
            onKonto: () => {
                /* Auch den Dauerzugang weggeben, und zwar bei Google
                   selbst: Nur hier zu vergessen hieße, dass der
                   Erneuerungsschlüssel im eigenen Dienst weiterläge und
                   die Erlaubnis bei Google weiter stünde. */
                gcDauerzugangAufgeben();
                gcKontoVergessen(); gcClearToken(); setKontoName("");
                vorratVergessen();
                setCloud({ state: "idle", msg: "Konto vergessen — beim nächsten Abgleich neu wählen" });
            },
            onTheme: toggleTheme,
        })),
        React.createElement(UntereLeiste, {
            view: view, mehrOffen: mehrOffen, onView: goView,
            onMehr: () => setMehrOffen(true),
            offen: weekStats.pending.length,
        }),
        recipePaste && (React.createElement(RecipePasteSheet, {
            onClose: () => setRecipePaste(false),
            onFertig: (r) => {
                persist((prev) => ({ ...prev, recipes: [r, ...(prev.recipes || [])] }));
                setRecipePaste(false);
                /* Gleich zum Nachbessern öffnen - beim Zerlegen bleibt
                   erfahrungsgemäß eine Zeile schief */
                setRecipeEdit(r.id);
            },
        })),
        bearbeitetesRezept && (React.createElement(RecipeEditor, {
            recipe: bearbeitetesRezept, onClose: () => setRecipeEdit(null),
            onSave: (patch) => updateRecipe(bearbeitetesRezept.id, patch),
            onDelete: () => { removeRecipe(bearbeitetesRezept.id); setRecipeEdit(null); },
        }))));
}
/* ════════════════ Navigation ════════════════
   Vorher lagen drei Leisten übereinander, bevor überhaupt Inhalt kam:
   acht Reiter in zwei Zeilen, darunter Suche/Claude/Abgleich/laden/
   sichern, darunter stellenweise noch To-dos/Projekte/Vorlage. Auf dem
   Handy waren das 193 von 812 Pixeln - ein Viertel des Bildschirms,
   bevor etwas zu sehen war.

   Jetzt: unten eine Leiste mit den drei täglichen Bereichen und „Mehr"
   für den Rest - am unteren Rand, weil der Daumen dort hinreicht. Oben
   nur noch eine schmale Zeile mit Suche, Assistent und dem Zustand des
   Abgleichs. Laden, sichern und Erscheinungsbild sind Einstellungen und
   keine täglichen Handgriffe; sie liegen unter „Mehr". */

/* Was unten in der Leiste steht. Training gehört dazu: Es wird
   mehrmals pro Woche gebraucht und lag dafür zu tief unter "Mehr". */
const HAUPT_BEREICHE = [
    ["woche", "Woche", Woche7],
    ["training", "Training", Hantel],
    ["schach", "Schach", Bauer],
];
const MEHR_BEREICHE = [
    ["lernen", "Lernen", Gipfel],
    ["auswerten", "Bilanz", Saeulen],
    ["rezepte", "Rezepte", Topf],
    ["bibel", "Bibel", Buch],
];
/* Womit die App aufmacht - und wohin die Zurück-Taste führt, wenn
   nichts mehr dahinter liegt. Beides derselbe Bereich, sonst landet
   Zurück woanders als der Start. */
const START_BEREICH = "woche";
/* Die Reihenfolge, in der die Bereiche nebeneinander liegen. Sie sagt
   beim Wechsel, von welcher Seite der neue hereinkommt, und bestimmt
   die Zifferntasten am Rechner. */
const BEREICHS_FOLGE = [...HAUPT_BEREICHE, ...MEHR_BEREICHE].map((b) => b[0]);

function LeistenKnopf({ aktiv, icon: Icon, label, hinweis, onClick }) {
    return (React.createElement("button", {
        onClick: onClick, "aria-current": aktiv ? "page" : undefined,
        className: "flex flex-col items-center justify-center relative",
        style: {
            flex: 1, border: "none", background: "transparent", cursor: "pointer",
            padding: "8px 2px 6px", minHeight: 54, gap: 5,
            color: aktiv ? "var(--ink)" : "var(--muted)",
            transition: "color .15s linear",
        },
    },
        React.createElement(Icon, { size: 20, style: { strokeWidth: aktiv ? 2.1 : 1.7 } }),
        React.createElement("span", { style: {
                fontSize: 12.5, lineHeight: 1, fontWeight: aktiv ? 700 : 500,
            } }, label),
        hinweis > 0 && React.createElement("span", { className: "mono", style: {
                position: "absolute", top: 4, right: "50%", marginRight: -21,
                minWidth: 17, height: 17, borderRadius: 999, padding: "0 4px",
                background: satt("#8D3B48"), color: "#FFFFFF",
                fontSize: 12.5, fontWeight: 700, lineHeight: "18px", textAlign: "center",
            } }, hinweis)));
}

function UntereLeiste({ view, mehrOffen, onView, onMehr, offen }) {
    const imMehr = MEHR_BEREICHE.some(([k]) => k === view);
    return (React.createElement("nav", { className: "pl-leiste", style: {
            background: "var(--leiste)",
            backdropFilter: "saturate(1.4) blur(10px)",
            WebkitBackdropFilter: "saturate(1.4) blur(10px)",
        } },
        React.createElement("div", { className: "flex md:max-w-md md:mx-auto" },
            HAUPT_BEREICHE.map(([k, lbl, Icon]) => React.createElement(LeistenKnopf, {
                key: k, aktiv: view === k, icon: Icon, label: lbl,
                onClick: () => onView(k),
            })),
            React.createElement(LeistenKnopf, {
                aktiv: imMehr || mehrOffen, icon: LayoutGrid, label: "Mehr",
                hinweis: offen, onClick: onMehr,
            }))));
}

/* Die schmale Zeile oben: nur was täglich gebraucht wird. Der Zustand
   des Abgleichs steht links - aber nur, wenn es etwas zu sagen gibt.
   Läuft alles, soll dort nichts stehen. */
function ObereLeiste({ satz, sync, cloud, canUndo, onUndo, onSuche, onAssi, onAbgleich }) {
    const meldung = (cloud && cloud.msg) || (sync && sync.msg) || "";
    const schlecht = (cloud && cloud.state === "error") || (sync && sync.status === "error");
    const laeuft = (cloud && cloud.state === "busy") || (sync && sync.status === "loading");
    return (React.createElement("div", { className: "pl-himmel" },
        React.createElement("div", { className: "pl-obenzeile" },
            /* Nur am großen Schirm; am Handy steht er im Wochenkopf */
            satz && React.createElement("div", { className: "pl-satz", title: satz }, satz),
            React.createElement("button", {
                onClick: onAbgleich, className: "pl-stand" + (schlecht ? " schlecht" : ""),
                title: meldung || "Geräte abgleichen",
            },
                React.createElement(schlecht ? AlertCircle : RefreshCw, {
                    size: 14, className: laeuft ? "animate-spin" : "",
                    style: { flexShrink: 0 },
                }),
                React.createElement("span", { className: "pl-stand-text" },
                    (meldung || "Abgleichen").split(/(?= — )/).map((teil, i) => React.createElement("span", { key: i }, teil)))),
            canUndo && React.createElement("button", {
                onClick: onUndo, className: "pl-wolke", title: "Letzte Änderung zurücknehmen",
            }, React.createElement(Undo2, { size: 17 }), "Zurück"),
            React.createElement("button", {
                onClick: onSuche, className: "pl-wolke", title: "Suchen", "aria-label": "Suchen",
            }, React.createElement(Lupe, { size: 19 })),
            React.createElement("button", {
                onClick: onAssi, className: "pl-wolke", title: "Assistent fragen",
            }, "Claude"))));
}

/* „Mehr": die selteneren Bereiche als große Felder, darunter die
   Einstellungen. Alles, was vorher oben in der Werkzeugzeile stand und
   dort jeden Tag Platz weggenommen hat, ohne täglich gebraucht zu
   werden. */
function MehrSheet({ view, offen, dark, cloud, kontoName, onView, onClose,
    onAbgleich, onLaden, onSichern, onKonto, onTheme }) {
    return (React.createElement("div", {
        onClick: onClose,
        className: "fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-6",
        style: { background: "var(--schleier)" },
    },
        React.createElement("div", {
            onClick: (e) => e.stopPropagation(),
            className: "pl-sheet w-full md:max-w-md pl-zoom rounded-t-lg md:rounded-lg",
            style: {
                maxHeight: "86vh", overflowY: "auto",
                paddingBottom: "calc(18px + env(safe-area-inset-bottom))",
            },
        },
            React.createElement("div", { className: "px-5 pt-4 pb-3 flex items-center justify-between" },
                React.createElement("span", { className: "mono pl-muted uppercase tracking-widest", style: { fontSize: 13 } }, "Bereiche"),
                React.createElement("button", { onClick: onClose, className: "pl-btn p-1.5 rounded flex items-center" },
                    React.createElement(X, { size: 14 }))),

            React.createElement("div", { className: "px-4 grid gap-2", style: { gridTemplateColumns: "repeat(3, 1fr)" } },
                MEHR_BEREICHE.map(([k, lbl, Icon]) => React.createElement("button", {
                    key: k,
                    onClick: () => { onView(k); onClose(); },
                    className: "rounded flex flex-col items-center justify-center gap-2",
                    style: {
                        padding: "16px 4px", cursor: "pointer",
                        border: "none",
                        background: view === k ? "var(--ink)" : "var(--feld)",
                        color: view === k ? "var(--card)" : "var(--ink)",
                    },
                },
                    React.createElement(Icon, { size: 20 }),
                    React.createElement("span", { style: { fontSize: 13.5, fontWeight: 600 } }, lbl)))),

            React.createElement("div", { className: "px-5 pt-5 pb-2" },
                React.createElement("span", { className: "mono pl-muted uppercase tracking-widest", style: { fontSize: 13 } }, "Einstellungen")),

            React.createElement("div", { className: "px-4 flex flex-col gap-2" },
                React.createElement("button", {
                    onClick: onAbgleich, disabled: cloud.state === "busy",
                    className: "pl-btn px-3 py-2.5 rounded flex items-center gap-2 mono text-xs",
                },
                    React.createElement(RefreshCw, { size: 13, className: cloud.state === "busy" ? "animate-spin" : "" }),
                    "Geräte abgleichen"),
                cloud.msg && React.createElement("p", { className: "mono text-xs px-1", style: {
                        color: cloud.state === "error" ? lift("#A03A5E") : "var(--muted)",
                    } }, cloud.msg),
                React.createElement("div", { className: "flex gap-2" },
                    React.createElement("button", { onClick: onLaden, disabled: cloud.state === "busy",
                        className: "pl-btn flex-1 px-3 py-2.5 rounded mono text-xs",
                        title: "Cloud-Stand auf dieses Gerät holen" }, "↓ laden"),
                    React.createElement("button", { onClick: onSichern, disabled: cloud.state === "busy",
                        className: "pl-btn flex-1 px-3 py-2.5 rounded mono text-xs",
                        title: "Dieses Gerät in die Cloud schreiben" }, "↑ sichern")),
                React.createElement("button", {
                    onClick: onTheme, className: "pl-btn px-3 py-2.5 rounded flex items-center gap-2 mono text-xs",
                },
                    React.createElement(dark ? Sun : Moon, { size: 13 }),
                    dark ? "Helles Erscheinungsbild" : "Dunkles Erscheinungsbild"),
                /* Ausweg, falls doch mal ein anderes Konto gebraucht wird -
                   sonst käme man am gemerkten nicht mehr vorbei */
                kontoName && React.createElement("button", {
                    onClick: onKonto, className: "pl-btn px-3 py-2.5 rounded mono text-xs text-left",
                    title: "Angemeldet als " + kontoName,
                }, "Konto wechseln · " + kontoName)))));
}

/* ════════════════ Schach ════════════════ */

/* Das Brett besteht aus zwei Schichten: unten die 64 Felder, die
   zugleich die Klickflächen sind, darüber die Figuren. Markierungen,
   Zielpunkte und das Schachsignal zeichnet das Feld selbst als
   Hintergrund - das spart 64 zusätzliche Elemente.

   Die Figuren liegen nicht in den Feldern, sondern frei darüber. Nur
   deshalb können sie beim Ziehen gleiten: Es ist dieselbe Figur, die
   sich bewegt, nicht eine, die hier verschwindet und dort auftaucht. */

/* ── Geschlagene Figuren und Materialstand ──────────────────
   Was vom Brett ist, steht über und unter dem Brett. Das ist nicht nur
   hübsch: Man sieht auf einen Blick, wer wie viel Holz hat, ohne
   nachzuzählen.

   Eine Ungenauigkeit nehmen wir in Kauf: Nach einer Umwandlung steht
   eine Dame zu viel auf dem Brett, dann sieht es aus, als wäre eine
   weniger geschlagen worden. Das machen andere Schachseiten genauso -
   die Alternative wäre, die ganze Zugfolge mitzuschleppen. */
const START_BESTAND = { q: 1, r: 2, b: 2, n: 2, p: 8 };

function geschlagen(fen) {
    let s;
    try { s = new Chess(fen); }
    catch (e) { return { w: [], b: [], vorsprung: 0 }; }
    const da = { w: {}, b: {} };
    const koenige = { w: 0, b: 0 };
    for (const reihe of s.board())
        for (const f of reihe)
            if (f && f.type === "k")
                koenige[f.color]++;
            else if (f)
                da[f.color][f.type] = (da[f.color][f.type] || 0) + 1;
    /* chess.js wirft bei einer unlesbaren Stellung nicht, es räumt
       nur das Brett leer - und dann sähe es hier so aus, als wären
       beide Seiten vollständig geschlagen worden. Zwei Könige hat
       dagegen jede echte Stellung. */
    if (!koenige.w || !koenige.b)
        return { w: [], b: [], vorsprung: 0 };
    const fehlt = (farbe) => {
        const aus = [];
        for (const art of ["q", "r", "b", "n", "p"])
            for (let i = (START_BESTAND[art] || 0) - (da[farbe][art] || 0); i > 0; i--)
                aus.push(art);
        return aus;
    };
    const wert = (arten) => arten.reduce((n, a) => n + (BOT_WERT[a] || 0), 0);
    const vonWeiss = fehlt("b"), vonSchwarz = fehlt("w");
    return {
        w: vonWeiss, b: vonSchwarz,
        vorsprung: Math.round((wert(vonWeiss) - wert(vonSchwarz)) / 100),
    };
}

/* Die Reihe kleiner Figuren über bzw. unter dem Brett */
function GeschlagenReihe({ arten, farbe, vorsprung }) {
    if (!arten.length && !vorsprung)
        return React.createElement("div", { style: { height: 18 } });
    return (React.createElement("div", { className: "flex items-center", style: { height: 18, gap: 1 } },
        arten.map((a, i) => React.createElement("span", {
            key: i,
            style: { width: 15, height: 15, marginLeft: i === 0 ? 0 : -4, opacity: .72 },
        }, React.createElement("svg", {
            viewBox: "0 0 45 45",
            /* Schwarz auf Nachtblau sähe man nicht - dort bekommt die
               Figur einen hellen Saum. */
            style: { display: "block", width: "100%", height: "100%",
                filter: DARK && farbe !== "w" ? "drop-shadow(0 0 .6px #E4EEF8) drop-shadow(0 0 .6px #E4EEF8)" : undefined },
            /* farbe ist die Farbe der gezeichneten Figuren: Großbuchstaben
               sind in FIGUREN_SVG die weißen. */
            dangerouslySetInnerHTML: { __html: FIGUREN_SVG[farbe === "w" ? a.toUpperCase() : a] || "" },
        }))),
        vorsprung > 0 && React.createElement("span", { className: "mono", style: {
                fontSize: 12, marginLeft: 5, color: "var(--muted)",
            } }, "+" + vorsprung)));
}

/* ── Bewertungsbalken ───────────────────────────────────────
   Der schmale Streifen neben dem Brett, wie man ihn von Schachseiten
   kennt: Wie viel Brett einer Seite gehört, so gut steht sie. Gerechnet
   wird in Gewinnaussicht, nicht in Hundertstelbauern - sonst wäre der
   Balken bei großem Vorsprung sofort ganz voll und sagte nichts mehr. */
function BewertungsBalken({ cp, unten, sichtbar }) {
    /* Bei einer Aufgabe verrät der Balken die Lösung - also weg damit.
       Nicht etwa auf die Hälfte stellen: Ein halbvoller Balken behauptet
       „ausgeglichen", und das stimmt in einer Taktikaufgabe so gut wie
       nie. Lieber nichts sagen als etwas Falsches. */
    if (!sichtbar)
        return null;
    const anteil = gewinnAussicht(cp);
    /* Unten steht immer die eigene Farbe - der Balken dreht sich mit. */
    const weissUnten = unten === "w";
    /* Die Breite steckt im Stylesheet, nicht hier: Neben einem Brett von
       sechshundert Pixeln ist ein Streifen von zehn ein Strich. */
    return (React.createElement("div", { className: "pl-balken", style: {
            borderRadius: 999, overflow: "hidden", flexShrink: 0,
            background: weissUnten ? "#2A2E2A" : BRETT_HELL,
            border: "1px solid " + BRETT_RAND,
            display: "flex", flexDirection: "column", justifyContent: "flex-end",
        }, title: "Wer steht besser" },
        React.createElement("div", { style: {
                height: (weissUnten ? anteil : 100 - anteil) + "%",
                background: weissUnten ? BRETT_HELL : "#2A2E2A",
                transition: "height .35s cubic-bezier(.2,.8,.25,1)",
            } })));
}

/* Bewertung immer aus Sicht von Weiß - der Balken kennt keine Seiten,
   er zeigt nur, wem wie viel Brett gehört. botBewerten rechnet dagegen
   aus Sicht der Seite am Zug. */
function weissVorteil(spiel) {
    if (!spiel)
        return 0;
    const w = botBewerten(spiel);
    return spiel.turn() === "w" ? w : -w;
}

/* Brett mit allem drumherum: geschlagene Figuren oben und unten, der
   Bewertungsbalken daneben. Als eigener Baustein, damit Aufgaben,
   Spiel und Analyse dasselbe benutzen. */
function BrettMitRand({ fen, unten, cp, zeigeBalken, brett }) {
    const g = geschlagen(fen);
    const gegen = unten === "w" ? "b" : "w";
    /* Mein Materialvorsprung in Bauern, aus meiner Sicht */
    const meinPlus = unten === "w" ? g.vorsprung : -g.vorsprung;
    return (React.createElement("div", { className: "flex flex-col", style: { gap: 4 } },
        /* Oben sitzt der Gegner: was ER geschlagen hat, sind meine Figuren */
        React.createElement(GeschlagenReihe, {
            arten: g[gegen], farbe: unten, vorsprung: Math.max(0, -meinPlus),
        }),
        React.createElement("div", { className: "flex", style: { gap: 7, alignItems: "stretch" } },
            React.createElement(BewertungsBalken, { cp: cp || 0, unten: unten, sichtbar: !!zeigeBalken }),
            React.createElement("div", { style: { flex: 1, minWidth: 0 } }, brett)),
        React.createElement(GeschlagenReihe, {
            arten: g[unten], farbe: gegen, vorsprung: Math.max(0, meinPlus),
        })));
}

function feldHintergrund({ hell, marke, zielLeer, zielBesetzt, imSchach, fehler }) {
    const schichten = [];
    if (zielLeer)
        schichten.push("radial-gradient(circle closest-side, rgba(" + HINWEIS + ",.26) 0 30%, rgba(0,0,0,0) 31%)");
    if (zielBesetzt)
        schichten.push("radial-gradient(circle closest-side, rgba(0,0,0,0) 0 78%, rgba(" + HINWEIS + ",.30) 79%)");
    if (imSchach)
        schichten.push("radial-gradient(circle closest-side, rgba(178,56,56,.92) 0 26%, rgba(178,56,56,.42) 58%, rgba(0,0,0,0) 100%)");
    if (fehler)
        schichten.push("linear-gradient(rgba(178,56,56,.62), rgba(178,56,56,.62))");
    else if (marke)
        schichten.push("linear-gradient(rgba(" + MARKE + "," + marke + "), rgba(" + MARKE + "," + marke + "))");
    return {
        backgroundColor: hell ? BRETT_HELL : BRETT_DUNKEL,
        backgroundImage: schichten.join(", "),
    };
}

function Brett({ figuren, unten, gewaehlt, ziele, letzter, imSchach, fehlerFeld, ruhig, ziehbar, onFeld }) {
    const reihen = unten === "w" ? [8, 7, 6, 5, 4, 3, 2, 1] : [1, 2, 3, 4, 5, 6, 7, 8];
    const linien = unten === "w" ? LINIEN : LINIEN.slice().reverse();
    const besetzt = {};
    for (const f of figuren)
        if (!f.weg)
            besetzt[f.feld] = true;

    /* Ziehen mit Finger oder Maus. Antippen bleibt daneben bestehen -
       auf dem Handy ist Tippen oft genauer, am Rechner fühlt sich
       Ziehen natürlicher an. Beides soll gehen, nicht entweder-oder. */
    const brettRef = useRef(null);
    const [zieht, setZieht] = useState(null);
    /* Pfeile und Kreise, wie auf chess.com mit der rechten Maustaste
       gezogen. Sie gehören nicht zum Spielstand, sondern sind Notizen
       beim Nachdenken - deshalb liegen sie hier und nicht im
       gespeicherten Zustand, und sie verschwinden bei jedem Zug. */
    const [markierungen, setMarkierungen] = useState([]);
    const rechtsVon = useRef(null);
    useEffect(() => { setMarkierungen([]); }, [letzter]);
    /* Nach einem Zug feuert der Browser noch ein Klick-Ereignis auf dem
       Startfeld. Ohne diese Sperre höbe es die Auswahl gleich wieder auf. */
    const klickSperre = useRef(false);

    const feldUnter = (x, y) => brettRef.current
        ? feldAusPunkt(brettRef.current.getBoundingClientRect(), x, y, unten)
        : null;

    const aufsetzen = (e, feld) => {
        /* Rechte Taste zeichnet, linke spielt. */
        if (e.button === 2) {
            rechtsVon.current = feld;
            try { e.currentTarget.setPointerCapture(e.pointerId); }
            catch (x) { }
            return;
        }
        /* Jeder Griff mit der linken Taste wischt die Notizen weg -
           so macht es chess.com auch, und man kommt nie in die Lage,
           zwischen alten Pfeilen spielen zu müssen. */
        if (markierungen.length)
            setMarkierungen([]);
        if (!ziehbar || !ziehbar(feld))
            return;
        try { e.currentTarget.setPointerCapture(e.pointerId); }
        catch (x) { }
        /* Beim Aufsetzen auswählen, damit die Ziele schon beim Ziehen zu
           sehen sind. Dann muss aber der Klick geschluckt werden, der
           gleich darauf folgt - sonst hebt er die Auswahl sofort wieder
           auf und ein einfaches Antippen bewirkt gar nichts. Genau das
           war seit dem Einbau des Ziehens kaputt.

           Beim zweiten Antippen derselben Figur rufen wir nicht auf,
           dann darf der Klick durch und hebt die Auswahl auf - so soll
           es sein. */
        if (gewaehlt !== feld) {
            onFeld(feld);
            klickSperre.current = true;
            setTimeout(() => { klickSperre.current = false; }, 400);
        }
        const r = brettRef.current ? brettRef.current.getBoundingClientRect() : null;
        setZieht({ von: feld, x: e.clientX, y: e.clientY,
            startX: e.clientX, startY: e.clientY, bewegt: false,
            kachel: r ? r.width / 8 : 44 });
    };
    const bewegen = (e) => {
        if (!zieht)
            return;
        const weit = Math.abs(e.clientX - zieht.startX) + Math.abs(e.clientY - zieht.startY) > 6;
        setZieht({ ...zieht, x: e.clientX, y: e.clientY, bewegt: zieht.bewegt || weit });
    };
    const loslassen = (e) => {
        if (rechtsVon.current !== null) {
            const von = rechtsVon.current;
            rechtsVon.current = null;
            const nach = feldUnter(e.clientX, e.clientY) || von;
            setMarkierungen((alt) => {
                /* Dieselbe Markierung noch einmal gezogen heißt: wieder weg. */
                const gleich = (m) => m.von === von && m.nach === nach;
                return alt.some(gleich) ? alt.filter((m) => !gleich(m)) : [...alt, { von, nach }];
            });
            return;
        }
        if (!zieht)
            return;
        const z = zieht;
        setZieht(null);
        if (!z.bewegt)
            return;   /* war nur ein Tipp - der Klick erledigt den Rest */
        klickSperre.current = true;
        /* Schickt der Browser nach dem Ziehen ausnahmsweise kein
           Klick-Ereignis, bliebe die Sperre stehen und schluckte den
           nächsten echten Tipp. Deshalb fällt sie von selbst wieder ab. */
        setTimeout(() => { klickSperre.current = false; }, 400);
        const ziel = feldUnter(e.clientX, e.clientY);
        if (ziel && ziel !== z.von)
            onFeld(ziel);
    };

    const ziehZiel = zieht && zieht.bewegt ? feldUnter(zieht.x, zieht.y) : null;
    const ziehFigur = zieht ? figuren.find((f) => !f.weg && f.feld === zieht.von) : null;

    const felder = [];
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const linie = linien[c], reihe = reihen[r];
            const feld = linie + reihe;
            /* a1 ist dunkel: Linie + Reihe gerade heißt hell */
            const hell = (LINIEN.indexOf(linie) + reihe) % 2 === 0;
            const istZiel = ziele.indexOf(feld) > -1;
            const marke = (ziehZiel === feld && istZiel) ? 0.66
                : gewaehlt === feld ? 0.58
                    : (letzter && (letzter.from === feld || letzter.to === feld)) ? 0.34
                        : 0;
            const greifbar = !!(ziehbar && ziehbar(feld));
            felder.push(React.createElement("button", {
                key: feld,
                "aria-label": feld,
                onClick: () => {
                    if (klickSperre.current) { klickSperre.current = false; return; }
                    onFeld(feld);
                },
                onPointerDown: (e) => aufsetzen(e, feld),
                onPointerMove: bewegen,
                onPointerUp: loslassen,
                onPointerCancel: () => setZieht(null),
                style: Object.assign({
                    position: "relative", border: "none", padding: 0,
                    appearance: "none",
                    cursor: greifbar ? (zieht ? "grabbing" : "grab") : "pointer",
                    /* Nur auf Feldern mit eigener Figur das Wischen des
                       Browsers abschalten - sonst ließe sich die Seite
                       über dem Brett gar nicht mehr scrollen. */
                    touchAction: greifbar ? "none" : "manipulation",
                    transition: "background-image .12s linear",
                }, feldHintergrund({
                    hell: hell, marke: marke,
                    zielLeer: istZiel && !besetzt[feld],
                    zielBesetzt: istZiel && !!besetzt[feld],
                    imSchach: imSchach === feld,
                    fehler: fehlerFeld === feld,
                })),
            },
                /* Koordinaten am Rand, in der Farbe des Nachbarfeldes */
                c === 0 && React.createElement("span", { style: {
                        position: "absolute", top: "3%", left: "5%",
                        fontSize: "min(2.3vw, 13px)", fontWeight: 600, lineHeight: 1,
                        color: hell ? BRETT_DUNKEL : BRETT_HELL, opacity: .85,
                        pointerEvents: "none",
                    } }, reihe),
                r === 7 && React.createElement("span", { style: {
                        position: "absolute", bottom: "3%", right: "5%",
                        fontSize: "min(2.3vw, 13px)", fontWeight: 600, lineHeight: 1,
                        color: hell ? BRETT_DUNKEL : BRETT_HELL, opacity: .85,
                        pointerEvents: "none",
                    } }, linie)));
        }
    }

    const spalteVon = (feld) => unten === "w" ? LINIEN.indexOf(feld[0]) : 7 - LINIEN.indexOf(feld[0]);
    const reiheVon = (feld) => unten === "w" ? 8 - Number(feld[1]) : Number(feld[1]) - 1;

    /* Die Pfeilebene. Zeichnet in Feldbreiten (viewBox 0 0 8 8), liegt
       über den Figuren und fängt keine Klicks ab. */
    const PFEIL = "#E06C2A";
    const pfeilEbene = markierungen.length === 0 ? null
        : React.createElement("svg", {
            viewBox: "0 0 8 8", preserveAspectRatio: "none",
            style: { position: "absolute", inset: 0, width: "100%", height: "100%",
                pointerEvents: "none", zIndex: 3, opacity: .82 },
        }, markierungen.map((m, i) => {
            const a = feldMitte(m.von, unten), b = feldMitte(m.nach, unten);
            if (!a || !b)
                return null;
            if (m.von === m.nach)
                return React.createElement("circle", { key: i,
                    cx: a.x, cy: a.y, r: 0.42, fill: "none",
                    stroke: PFEIL, strokeWidth: 0.1 });
            /* Der Pfeil endet kurz vor der Feldmitte, sonst verdeckt die
               Spitze genau die Figur, um die es geht. */
            const dx = b.x - a.x, dy = b.y - a.y;
            const laenge = Math.sqrt(dx * dx + dy * dy) || 1;
            const ex = b.x - (dx / laenge) * 0.34, ey = b.y - (dy / laenge) * 0.34;
            const sx = a.x + (dx / laenge) * 0.22, sy = a.y + (dy / laenge) * 0.22;
            /* Schaft hört vor der Spitze auf, damit die Ecken der
               Dreiecksspitze nicht über den Schaft hinausstehen. */
            const kx = ex - (dx / laenge) * 0.3, ky = ey - (dy / laenge) * 0.3;
            const nx = -dy / laenge, ny = dx / laenge;
            const spitze = [
                ex + "," + ey,
                (kx + nx * 0.2) + "," + (ky + ny * 0.2),
                (kx - nx * 0.2) + "," + (ky - ny * 0.2),
            ].join(" ");
            return React.createElement("g", { key: i },
                React.createElement("line", { x1: sx, y1: sy, x2: kx, y2: ky,
                    stroke: PFEIL, strokeWidth: 0.15, strokeLinecap: "round" }),
                React.createElement("polygon", { points: spitze, fill: PFEIL }));
        }));

    const figurBild = (art, schatten) => React.createElement("svg", {
        viewBox: "0 0 45 45",
        style: { display: "block", width: "100%", height: "100%", filter: schatten },
        dangerouslySetInnerHTML: { __html: FIGUREN_SVG[art] || "" },
    });

    /* Die gezogene Figur liegt NEBEN dem Brett, nicht darin: Das Brett
       schneidet an seinen Rändern ab (wegen der runden Ecken), und eine
       über den Rand gezogene Figur verschwände dort sonst. */
    return (React.createElement(React.Fragment, null,
        React.createElement("div", { ref: brettRef, className: "pl-brett",
            /* Ohne das käme beim Pfeilzeichnen das Kontextmenü des
               Browsers über das Brett. */
            onContextMenu: (e) => e.preventDefault(),
            style: {
                position: "relative",
                aspectRatio: "1 / 1", borderRadius: 5, overflow: "hidden",
                border: "1px solid " + BRETT_RAND,
                boxShadow: ruhig
                    ? "0 0 0 2.5px " + lift("#1E6E5A") + ", 0 0 22px -4px " + hexA(lift("#1E6E5A"), .55) + ", 0 10px 28px rgba(0,0,0,.30)"
                    : "0 10px 28px rgba(0,0,0,.30)",
                transition: "box-shadow .25s ease",
            } },
            React.createElement("div", { style: {
                    position: "absolute", inset: 0, display: "grid",
                    gridTemplateColumns: "repeat(8, 1fr)", gridTemplateRows: "repeat(8, 1fr)",
                } }, felder),
            figuren.map((f) => {
                const amFinger = !!(ziehFigur && ziehFigur.id === f.id && zieht && zieht.bewegt);
                return React.createElement("div", {
                    key: f.id,
                    style: {
                        position: "absolute", left: 0, top: 0, width: "12.5%", height: "12.5%",
                        transform: "translate(" + spalteVon(f.feld) * 100 + "%, " + reiheVon(f.feld) * 100 + "%)",
                        /* Während des Ziehens keine Laufanimation - die Figur
                           soll am Finger kleben, nicht hinterherlaufen. */
                        transition: amFinger ? "none" : "transform .19s cubic-bezier(.2,.78,.28,1), opacity .18s linear",
                        opacity: f.weg ? 0 : amFinger ? 0.22 : 1,
                        zIndex: f.weg ? 1 : 2,
                        pointerEvents: "none", willChange: "transform",
                    },
                }, figurBild(f.art, "drop-shadow(0 1px 1.4px rgba(0,0,0,.32))"));
            }),
            pfeilEbene),
        ziehFigur && zieht && zieht.bewegt && React.createElement("div", { style: {
                position: "fixed", pointerEvents: "none", zIndex: 60,
                width: zieht.kachel, height: zieht.kachel,
                left: zieht.x - zieht.kachel / 2,
                top: zieht.y - zieht.kachel / 2,
                transform: "scale(1.12)",
            } }, figurBild(ziehFigur.art, "drop-shadow(0 5px 7px rgba(0,0,0,.45))"))));
}

/* Eine Kennzahl neben der Hauptzahl */
/* ── Partien von chess.com holen ────────────────────────────
   Offene Schnittstelle, keine Anmeldung nötig. Geholt werden die
   letzten Monatsarchive; mehr braucht niemand zum Nachschauen. */
const SCHACH_NUTZER = "jonathan_carlsen1";

async function partienHolen(nutzer, monate) {
    const antwort = await fetch("https://api.chess.com/pub/player/"
        + encodeURIComponent(nutzer) + "/games/archives");
    if (!antwort.ok)
        throw new Error("chess.com antwortet mit " + antwort.status);
    const liste = (await antwort.json()).archives || [];
    const letzte = liste.slice(-(monate || 2));
    const alle = [];
    for (const adresse of letzte) {
        const a = await fetch(adresse);
        if (!a.ok)
            continue;
        for (const p of (await a.json()).games || [])
            alle.push(p);
    }
    /* Neueste zuerst - danach sucht man beim Nachschauen. */
    alle.sort((a, b) => (b.end_time || 0) - (a.end_time || 0));
    return alle;
}

/* Aus einem Partieeintrag das herausziehen, was in der Liste steht. */
function partieKopf(partie, nutzer) {
    const weiss = ((partie.white || {}).username || "");
    const schwarz = ((partie.black || {}).username || "");
    const ichWeiss = weiss.toLowerCase() === String(nutzer).toLowerCase();
    const meine = ichWeiss ? (partie.white || {}) : (partie.black || {});
    const gegen = ichWeiss ? (partie.black || {}) : (partie.white || {});
    const ergebnis = meine.result === "win" ? "gewonnen"
        : ["agreed", "repetition", "stalemate", "insufficient", "50move", "timevsinsufficient"].indexOf(meine.result) > -1
            ? "remis" : "verloren";
    const d = partie.end_time ? new Date(partie.end_time * 1000) : null;
    return {
        farbe: ichWeiss ? "w" : "b",
        gegner: gegen.username || "unbekannt",
        gegnerWertung: gegen.rating || 0,
        eigeneWertung: meine.rating || 0,
        ergebnis: ergebnis,
        datum: d ? d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) : "",
        art: partie.time_class || "",
        adresse: partie.url || "",
        pgn: partie.pgn || "",
    };
}

/* ── Partieanalyse: die Ansicht ─────────────────────────────
   Partie aussuchen, durchrechnen lassen, Zug für Zug nachsehen.

   Gerechnet wird in Häppchen: ein Zug, dann kurz Luft zum Zeichnen.
   Am Stück würde die App für zwanzig Sekunden stillstehen und man
   wüsste nicht, ob sie noch lebt. */

/* Der Schach-Bereich hat zwei Hälften: Aufgaben lösen und eigene
   Partien nachsehen. Welche gerade offen ist, steht hier und nicht im
   gespeicherten Zustand - beim nächsten Öffnen will man wieder bei den
   Aufgaben anfangen. */
function SchachBereich(eigenschaften) {
    const [teil, setTeil] = useState("aufgaben");
    /* Eine Segmentleiste statt zweier Knöpfe über die volle Breite: Das
       ist eine Umschaltung zwischen zwei Hälften, keine Handlung - und
       sie darf nicht aussehen wie der wichtigste Knopf der Seite. */
    const knopf = (k, text) => React.createElement("button", {
        key: k, onClick: () => setTeil(k),
        className: "mono",
        style: {
            flex: 1, cursor: "pointer", border: "none", borderRadius: 999,
            padding: "5px 12px", fontSize: 12.5,
            fontWeight: teil === k ? 600 : 400,
            background: teil === k ? "var(--card)" : "transparent",
            color: teil === k ? "var(--ink)" : "var(--muted)",
            boxShadow: teil === k ? "0 1px 3px rgba(0,0,0,.22)" : "none",
            transition: "background .18s ease, color .18s ease",
        },
    }, text);
    return React.createElement(React.Fragment, null,
        React.createElement("div", { className: "px-4 md:px-6 pb-3 pl-schach" },
            React.createElement("div", { className: "flex", style: {
                    gap: 2, padding: 3, borderRadius: 999,
                    background: hexA(surf("#132A42", "#000000"), .05),
                    border: "1px solid var(--line)",
                } },
                knopf("aufgaben", "Aufgaben"),
                knopf("analyse", "Partieanalyse"))),
        teil === "aufgaben"
            ? React.createElement(SchachView, eigenschaften)
            : React.createElement(AnalyseView, {
                stufe: eigenschaften.stand.analyseStufe || "schnell",
                onStufe: eigenschaften.onAnalyseStufe,
            }));
}

function NotenPunkt({ note }) {
    return React.createElement("span", { style: {
            display: "inline-block", width: 7, height: 7,
            borderRadius: "50%", background: lift(note.farbe), flexShrink: 0,
        } });
}

function AnalyseView({ stufe, onStufe }) {
    const [lage, setLage] = useState("laedt");
    const [fehler, setFehler] = useState("");
    const [partien, setPartien] = useState([]);
    const [gewaehlt, setGewaehlt] = useState(null);
    const [schritte, setSchritte] = useState([]);
    const [noten, setNoten] = useState([]);
    const [blick, setBlick] = useState(0);
    const [begonnen, setBegonnen] = useState(0);
    const abbruch = useRef(false);

    useEffect(() => () => { abbruch.current = true; }, []);

    const laden = useCallback(() => {
        setLage("laedt");
        setFehler("");
        partienHolen(SCHACH_NUTZER, 2)
            .then((rohe) => {
                const kopf = rohe
                    .map((p) => partieKopf(p, SCHACH_NUTZER))
                    .filter((p) => p.pgn && !/\[Variant "/.test(p.pgn));
                setPartien(kopf.slice(0, 40));
                setLage("liste");
            })
            .catch((e) => { setFehler(e.message || "Konnte nicht laden"); setLage("fehler"); });
    }, []);

    useEffect(() => { laden(); }, [laden]);

    const analysieren = (kopf) => {
        const zerlegt = partieZerlegen(kopf.pgn);
        if (!zerlegt || !zerlegt.schritte.length) {
            setFehler("Diese Partie lässt sich nicht lesen.");
            setLage("fehler");
            return;
        }
        abbruch.current = false;
        setGewaehlt(kopf);
        setSchritte(zerlegt.schritte);
        setNoten([]);
        setBlick(0);
        setLage("rechnet");
        setBegonnen(botJetzt());
        const einst = ANALYSE_STUFEN[stufe] || ANALYSE_STUFEN.schnell;
        const fertig = [];
        let i = 0;
        const weiter = () => {
            if (abbruch.current) {
                setLage("liste");
                return;
            }
            if (i >= zerlegt.schritte.length) {
                setLage("fertig");
                setBlick(zerlegt.schritte.length);
                return;
            }
            fertig.push(schrittBewerten(zerlegt.schritte[i], einst));
            i++;
            setNoten(fertig.slice());
            /* Kurz Luft lassen, damit der Fortschritt sichtbar wird */
            setTimeout(weiter, 0);
        };
        setTimeout(weiter, 30);
    };

    if (lage === "laedt" || lage === "fehler")
        return (React.createElement("div", { className: "px-4 md:px-6 pb-6 pl-schach flex flex-col gap-3" },
            React.createElement("div", { className: "pl-card rounded p-5 flex flex-col gap-3" },
                React.createElement("p", { className: "text-sm leading-relaxed" },
                    lage === "laedt" ? "Deine Partien werden von chess.com geholt …" : fehler),
                lage === "fehler" && React.createElement("button", { onClick: laden,
                    className: "pl-btn px-3 py-2 rounded mono text-xs self-start" }, "Nochmal versuchen"))));

    /* ── Partie aussuchen ── */
    /* Dreizehn gleich gebaute Zeilen untereinander liest niemand, man
       überfliegt sie nur. Deshalb Tagesüberschriften: das Datum steht
       einmal oben statt dreizehnmal klein in jeder Zeile - und die
       Zeile trägt dafür die Wertung des Gegners, die beim Durchsehen
       mehr sagt als die Wiederholung desselben Datums. */
    if (lage === "liste") {
        const stufenKnopf = (k) => React.createElement("button", {
            key: k, onClick: () => onStufe(k),
            className: "mono",
            style: {
                cursor: "pointer", border: "none", borderRadius: 999,
                padding: "4px 11px", fontSize: 12,
                fontWeight: stufe === k ? 600 : 400,
                background: stufe === k ? "var(--card)" : "transparent",
                color: stufe === k ? "var(--ink)" : "var(--muted)",
                boxShadow: stufe === k ? "0 1px 3px rgba(0,0,0,.22)" : "none",
                transition: "background .18s ease, color .18s ease",
            },
        }, ANALYSE_STUFEN[k].name);

        /* Nach Tagen bündeln; die Reihenfolge der Liste bleibt, wie sie ist */
        const tage = [];
        for (const p of partien) {
            const letzterTag = tage[tage.length - 1];
            if (letzterTag && letzterTag.datum === p.datum) letzterTag.partien.push(p);
            else tage.push({ datum: p.datum, partien: [p] });
        }
        const ergebnisTon = (e) => e === "gewonnen" ? lift("#1E6E5A")
            : e === "verloren" ? lift("#A03A5E") : lift("#6F756B");

        return (React.createElement("div", { className: "px-4 md:px-6 pb-6 pl-schach flex flex-col gap-3" },
            React.createElement("div", { className: "flex items-center justify-between gap-2" },
                React.createElement("span", { className: "mono pl-muted uppercase tracking-widest", style: { fontSize: 12 } },
                    "Deine letzten Partien"),
                React.createElement("div", { className: "flex", style: {
                        gap: 2, padding: 2, borderRadius: 999,
                        background: hexA(surf("#132A42", "#000000"), .05),
                        border: "1px solid var(--line)",
                    } },
                    Object.keys(ANALYSE_STUFEN).map(stufenKnopf))),
            partien.length === 0
                ? React.createElement("p", { className: "mono text-xs pl-muted" }, "Keine Partien gefunden.")
                : React.createElement("div", { className: "flex flex-col gap-3" },
                    tage.map((tag, ti) => React.createElement("div", { key: ti, className: "flex flex-col gap-1.5" },
                        React.createElement("div", { className: "mono pl-muted uppercase tracking-widest",
                            style: { fontSize: 12, paddingLeft: 3 } }, datumLesbar(tag.datum) || "ohne Datum"),
                        tag.partien.map((p, i) => React.createElement("button", {
                            key: i, onClick: () => analysieren(p),
                            className: "pl-card rounded px-3 py-2.5 flex items-center gap-3 text-left pl-partie",
                            /* Ein schmaler Streifen am linken Rand in der Farbe
                               des Ausgangs: die Bilanz eines Tages sieht man so,
                               ohne eine einzige Vokabel zu lesen. */
                            style: { cursor: "pointer", borderLeft: "3px solid " + ergebnisTon(p.ergebnis) },
                        },
                            React.createElement("span", { style: {
                                    width: 10, height: 10, borderRadius: 2, flexShrink: 0,
                                    background: p.farbe === "w" ? "#F4F1E8" : "#1F211D",
                                    border: "1px solid " + (p.farbe === "w" ? "#1F211D" : "#F4F1E8"),
                                } }),
                            React.createElement("div", { className: "min-w-0 flex-1" },
                                React.createElement("div", { className: "text-sm truncate" }, "gegen " + p.gegner),
                                React.createElement("div", { className: "mono pl-muted", style: { fontSize: 12 } },
                                    p.art + (p.gegnerWertung ? " · " + p.gegnerWertung : ""))),
                            React.createElement("span", { className: "mono shrink-0", style: {
                                    fontSize: 12, padding: "2px 8px", borderRadius: 999,
                                    ...getoent(ergebnisTon(p.ergebnis), .14),
                                } }, p.ergebnis)))))),
            React.createElement("p", { className: "mono text-xs pl-muted leading-relaxed" },
                "Eine Partie durchrechnen dauert mit „Schnell\" rund zwanzig Sekunden, mit „Genau\" etwa eine Minute — am Handy länger. Du kannst jederzeit abbrechen.")));
    }

    /* ── Rechnen und Ergebnis ── */
    const fen = blick === 0
        ? (schritte[0] ? schritte[0].davor : new Chess().fen())
        : (schritte[blick] ? schritte[blick].davor : letzteStellung(schritte));
    const figuren = figurenAusFen(fen);
    const letzter = blick > 0 && schritte[blick - 1]
        ? { from: schritte[blick - 1].zug.from, to: schritte[blick - 1].zug.to } : null;
    const note = blick > 0 ? noten[blick - 1] : null;
    const gerechnet = noten.length;
    const gesamt = schritte.length;

    const meineFarbe = gewaehlt ? gewaehlt.farbe : "w";
    const genauIch = partieGenauigkeit(noten, meineFarbe);
    const genauGegner = partieGenauigkeit(noten, meineFarbe === "w" ? "b" : "w");
    const zaehlung = {};
    for (const b of noten)
        if (b && b.farbe === meineFarbe)
            zaehlung[b.note.schluessel] = (zaehlung[b.note.schluessel] || 0) + 1;

    return (React.createElement("div", { className: "px-4 md:px-6 pb-6 pl-schach pl-schach-raster" },

        React.createElement("div", { className: "pl-card rounded px-4 py-3 flex items-end justify-between gap-3 pl-k-kennzahlen" },
            React.createElement("div", { className: "flex flex-col gap-0.5 min-w-0" },
                React.createElement("span", { className: "mono pl-muted uppercase tracking-widest", style: { fontSize: 12 } },
                    "Deine Genauigkeit"),
                React.createElement("span", { style: { fontSize: 40, fontWeight: 600, lineHeight: 1.05 } },
                    genauIch === null ? "—" : Math.round(genauIch * 10) / 10 + " %"),
                /* Ein schmaler Balken darunter: Eine Zahl allein sagt nicht,
                   ob 83 Prozent viel oder wenig sind. Die Füllung trägt
                   die Wertung, die Spur ist dieselbe Farbe, nur blasser. */
                genauIch !== null && React.createElement("div", { style: {
                        height: 4, borderRadius: 999, marginTop: 6,
                        background: hexA(lift("#1E6E5A"), .16), overflow: "hidden",
                    } },
                    React.createElement("div", { style: {
                            width: Math.max(2, Math.min(100, genauIch)) + "%", height: "100%",
                            background: lift(genauIch >= 80 ? "#1E6E5A" : genauIch >= 60 ? "#A8761A" : "#C2410C"),
                            transition: "width .4s cubic-bezier(.2,.8,.25,1)",
                        } })),
                React.createElement("span", { className: "mono pl-muted", style: { fontSize: 12, marginTop: 4 } },
                    "gegen " + (gewaehlt ? gewaehlt.gegner : "")
                        + (genauGegner === null ? "" : " · " + Math.round(genauGegner) + " %"))),
            React.createElement("button", { onClick: () => { abbruch.current = true; setLage("liste"); },
                className: "pl-btn px-2.5 py-1.5 rounded mono text-xs shrink-0" }, "Andere Partie")),

        lage === "rechnet"
            ? React.createElement("div", { className: "pl-k-amzug flex items-center gap-2" },
                React.createElement("div", { style: {
                        flex: 1, height: 4, borderRadius: 999, background: "var(--line)", overflow: "hidden",
                    } },
                    React.createElement("div", { style: {
                            width: Math.round((gerechnet / Math.max(1, gesamt)) * 100) + "%",
                            height: "100%", background: lift("#1E6E5A"), transition: "width .15s linear",
                        } })),
                /* Restzeit aus dem, was bisher gebraucht wurde - das ist
                   ehrlicher als eine feste Schätzung, weil ein Handy
                   deutlich langsamer rechnet als ein Rechner. */
                React.createElement("span", { className: "mono pl-muted shrink-0", style: { fontSize: 12 } },
                    "Zug " + gerechnet + " von " + gesamt
                        + (gerechnet >= 2 && begonnen
                            ? " · noch etwa " + Math.max(1, Math.round(
                                ((botJetzt() - begonnen) / gerechnet) * (gesamt - gerechnet) / 1000)) + " s"
                            : "")))
            /* Die Note des angesehenen Zuges ist in dieser Ansicht die
               Hauptaussage - sie hat ein farbiges Schild verdient und
               nicht eine Zeile Fließtext mit Gedankenstrich. Der Zug
               selbst steht in der Schreibmaschinenschrift daneben, so
               wie er auch in der Zugliste steht. */
            : React.createElement("div", { className: "pl-k-amzug flex items-center justify-between gap-2" },
                React.createElement("div", { className: "flex items-center gap-2 min-w-0" },
                    note
                        ? React.createElement(React.Fragment, null,
                            React.createElement("span", { className: "mono shrink-0",
                                style: { fontSize: 13, fontWeight: 600 } }, note.san),
                            React.createElement("span", { className: "mono truncate", style: {
                                    fontSize: 12, padding: "3px 9px", borderRadius: 999, fontWeight: 600,
                                    ...getoent(note.note.farbe, .16),
                                } }, note.note.name))
                        : React.createElement("span", { className: "text-sm font-medium truncate" },
                            "Anfangsstellung")),
                note && note.note.schluessel !== "bester" && React.createElement("span", {
                    className: "mono pl-muted shrink-0", style: { fontSize: 12 } },
                    "besser: " + note.besterSan)),

        React.createElement("div", { className: "pl-k-brett" },
            React.createElement(BrettMitRand, {
                fen: fen, unten: meineFarbe,
                /* In der Analyse ist der Balken kein Spoiler, sondern der
                   eigentliche Gewinn: Man sieht, wo die Partie gekippt ist.
                   Solange noch gerechnet wird, steht er still in der Mitte. */
                cp: note ? (note.farbe === "w" ? note.wert : -note.wert) : weissVorteil(new Chess(fen)),
                zeigeBalken: lage === "fertig" || gerechnet > 0,
                brett: React.createElement(Brett, {
                    figuren: figuren, unten: meineFarbe, gewaehlt: null, ziele: [],
                    letzter: letzter, imSchach: schachFeldVon(new Chess(fen)),
                    fehlerFeld: null, ruhig: false, ziehbar: null, onFeld: () => { },
                }),
            })),

        /* Die Züge brechen um, statt waagrecht zu scrollen. In der
           Analyse blättert man ständig hin und her - 40 Züge seitwärts
           durch eine schmale Leiste zu schieben wäre eine Zumutung. */
        React.createElement("div", { className: "pl-k-zugliste flex flex-col gap-2" },
            React.createElement("div", { className: "flex items-center gap-1.5" },
                React.createElement("button", {
                    onClick: () => setBlick(Math.max(0, blick - 1)), disabled: blick <= 0,
                    className: "pl-btn px-1.5 py-1 rounded flex items-center shrink-0",
                    "aria-label": "einen Zug zurück",
                }, React.createElement(ChevronLeft, { size: 13 })),
                React.createElement("button", {
                    onClick: () => setBlick(Math.min(gesamt, blick + 1)), disabled: blick >= gesamt,
                    className: "pl-btn px-1.5 py-1 rounded flex items-center shrink-0",
                    "aria-label": "einen Zug vor",
                }, React.createElement(ChevronRight, { size: 13 })),
                React.createElement("span", { className: "mono pl-muted", style: { fontSize: 12 } },
                    blick === 0 ? "vor dem ersten Zug" : "Zug " + blick + " von " + gesamt)),
            React.createElement("div", { className: "flex flex-wrap gap-1" },
                schritte.map((s, i) => {
                    const b = noten[i];
                    const hier = blick === i + 1;
                    return React.createElement("button", {
                        key: i, onClick: () => setBlick(i + 1),
                        className: "mono rounded flex items-center gap-1",
                        style: {
                            fontSize: 12.5, padding: "3px 6px", border: "none", cursor: "pointer",
                            whiteSpace: "nowrap",
                            background: hier ? "var(--ink)" : "transparent",
                            color: hier ? "var(--paper)" : "var(--ink)",
                        },
                    },
                        b && React.createElement(NotenPunkt, { note: b.note }),
                        s.san);
                }))),

        React.createElement("div", { className: "pl-k-status flex flex-wrap gap-1.5" },
            /* Jede Note trägt ihre eigene Farbe - als Wand gleich grauer
               Pillen sagt die Verteilung auf einen Blick gar nichts. */
            [NOTE_BESTER, ...ZUG_NOTEN].map((n) => (zaehlung[n.schluessel] || 0) === 0 ? null
                : React.createElement("span", {
                    key: n.schluessel, className: "mono flex items-center gap-1.5",
                    style: {
                        fontSize: 12, padding: "3px 9px", borderRadius: 999,
                        border: "1px solid " + hexA(lift(n.farbe), .45),
                        background: hexA(lift(n.farbe), .12),
                        color: "var(--ink)",
                    } },
                    React.createElement(NotenPunkt, { note: n }),
                    n.name,
                    React.createElement("span", { style: { fontWeight: 600 } }, zaehlung[n.schluessel])))),

        React.createElement("div", { className: "pl-k-knoepfe flex flex-col gap-2" },
            gewaehlt && gewaehlt.adresse && React.createElement("a", {
                href: gewaehlt.adresse, target: "_blank", rel: "noreferrer noopener",
                className: "pl-btn w-full py-2.5 rounded mono text-xs text-center",
                style: { textDecoration: "none" },
            }, "Partie auf chess.com ansehen"),
            React.createElement("p", { className: "mono pl-muted leading-relaxed", style: { fontSize: 12 } },
                "Die Noten kommen vom eingebauten Rechner, nicht von chess.com — bei schwierigen Stellungen urteilt er gröber."))));
}

/* Stellung nach dem letzten Zug der Partie */
function letzteStellung(schritte) {
    if (!schritte.length)
        return new Chess().fen();
    const s = new Chess(schritte[schritte.length - 1].davor);
    const z = schritte[schritte.length - 1].zug;
    s.move({ from: z.from, to: z.to, promotion: z.promotion || "q" });
    return s.fen();
}

function SchachKachel({ titel, wert }) {
    return (React.createElement("div", { className: "flex flex-col items-end gap-0.5" },
        React.createElement("span", { className: "mono pl-muted uppercase tracking-widest", style: { fontSize: 12 } }, titel),
        React.createElement("span", { style: { fontSize: 19, fontWeight: 600, lineHeight: 1 } }, wert)));
}

function SchachView({ stand, onErgebnis, onZuruecksetzen, onStufe, onTon }) {
    const [nr, setNr] = useState(-1);
    const [aufgabe, setAufgabe] = useState(null);
    const [spiel, setSpiel] = useState(null);
    const [figuren, setFiguren] = useState([]);
    const [schritt, setSchritt] = useState(0);
    const [gewaehlt, setGewaehlt] = useState(null);
    const [letzter, setLetzter] = useState(null);
    const [fehlerFeld, setFehlerFeld] = useState(null);
    const [lage, setLage] = useState("leer");
    const [gezeigt, setGezeigt] = useState(false);
    const [patzer, setPatzer] = useState(false);
    /* Jeder gespielte Zug wird als Abzug aufbewahrt: Stellung, Figuren
       und der Zug in Schachschrift. Nur so kann man zurückblättern und
       nachsehen, was man eigentlich gezogen hat. */
    const [verlauf, setVerlauf] = useState([]);
    /* null heißt "aktuelle Stellung", sonst die Nummer im Verlauf */
    const [blick, setBlick] = useState(null);
    /* "aufgabe" oder "spiel" - nach dem Lösen kann man die Stellung
       gegen den Computer zu Ende spielen. */
    const [modus, setModus] = useState("aufgabe");
    const [denkt, setDenkt] = useState(false);
    const [ende, setEnde] = useState(null);
    /* Wertung und Erledigtes nur beim Laden lesen - sonst springt
       mitten in der Aufgabe die Auswahl weg. */
    const standRef = useRef(stand);
    standRef.current = stand;

    /* laden() hängt auch direkt an Knöpfen, bekommt dann also das
       Klick-Ereignis als Argument - darum die Prüfung auf eine Liste. */
    const laden = useCallback((erledigtStatt) => {
        const s = standRef.current || SCHACH_LEER;
        const erledigt = Array.isArray(erledigtStatt) ? erledigtStatt : (s.erledigt || []);
        const a = aufgabeWaehlen(s.wertung || SCHACH_START, erledigt, s.versucht || 0);
        setGewaehlt(null); setLetzter(null); setFehlerFeld(null);
        setGezeigt(false); setPatzer(false); setSchritt(0); setBlick(null);
        setModus("aufgabe"); setDenkt(false); setEnde(null);
        if (!a) { setLage("leer"); setAufgabe(null); setVerlauf([]); return; }
        const sp = new Chess(a.fen);
        const figs = figurenAusFen(a.fen);
        setNr(a.nr); setAufgabe(a); setSpiel(sp);
        setFiguren(figs);
        setVerlauf([{ san: null, figuren: figs, letzter: null, imSchach: schachFeldVon(sp), fen: a.fen }]);
        setLage("laeuft");
    }, []);

    /* Einen gespielten Zug in den Verlauf aufnehmen */
    const merken = (s, figs, z) => setVerlauf((v) => [...v,
        { san: z.san, wer: z.color, figuren: figs, letzter: { from: z.from, to: z.to }, imSchach: schachFeldVon(s), fen: s.fen() }]);

    useEffect(() => { if (schachMoeglich()) laden(); }, [laden]);

    if (!schachMoeglich())
        return (React.createElement("div", { className: "px-4 md:px-6 pb-6 pl-schach" },
            React.createElement("p", { className: "mono text-xs pl-muted leading-relaxed" },
                "Die Aufgaben konnten nicht geladen werden. Die Dateien „chess.min.js\" und „aufgaben.js\" müssen im selben Ordner wie „app.js\" liegen.")));

    const meineFarbe = aufgabe ? new Chess(aufgabe.fen).turn() : "w";
    const fertig = aufgabe && schritt >= aufgabe.loesung.length;
    const spielbar = modus === "spiel" ? (!denkt && !ende) : (!fertig && lage === "laeuft");
    const ziele = (!gewaehlt || !spiel || !spielbar) ? [] : spiel
        .moves({ square: gewaehlt, verbose: true }).map((m) => m.to);

    const nachbauen = (s) => new Chess(s.fen());

    const antwortSpielen = (s, figs, naechster) => {
        const gegen = aufgabe.loesung[naechster];
        if (!gegen) {
            setSchritt(naechster);
            setLage("geloest");
            klang("geloest");
            onErgebnis(nr, !patzer && !gezeigt);
            return;
        }
        setTimeout(() => {
            const z = s.move({ from: gegen.slice(0, 2), to: gegen.slice(2, 4), promotion: gegen[4] || "q" });
            if (!z)
                return;
            const neue = figurenNachZug(figs, z);
            setLetzter({ from: z.from, to: z.to });
            setFiguren(neue);
            setSpiel(nachbauen(s));
            merken(s, neue, z);
            klang(klangFuerZug(z, s));
            setSchritt(naechster + 1);
        }, 360);
    };

    /* Welche Figur darf man anfassen? Nur eine eigene, und nur solange
       die Aufgabe läuft. Ohne das ließe sich auch beim Zurückblättern
       oder nach dem Lösen ziehen. */
    const darfZiehen = (feld) => {
        if (!spiel || blick !== null)
            return false;
        if (modus === "spiel") {
            if (denkt || ende || spiel.turn() !== meineFarbe)
                return false;
        }
        else if (lage !== "laeuft" || fertig)
            return false;
        const f = figuren.find((x) => !x.weg && x.feld === feld);
        return !!f && (f.art === f.art.toUpperCase() ? "w" : "b") === spiel.turn();
    };

    /* ── Gegen den Computer ───────────────────────────────────
       Nach dem Lösen kann man die Stellung zu Ende spielen. Die
       Wertung aus den Aufgaben bleibt davon unberührt: Sie misst das
       Lösen von Aufgaben, nicht Partien gegen einen Bot, und die
       Aufgabe ist beim Betreten hier schon abgerechnet. */
    const stufe = stand.botStufe || "normal";
    /* Klang nur, wenn eingeschaltet. Stumm ist für manche der Vorzug,
       und in der Vorlesung will man das ganz sicher nicht. */
    const tonAn = stand.ton !== false;
    const klang = (art) => { if (tonAn) schachKlang(art); };

    const botAmZug = (s, figs) => {
        const aus = botPartieEnde(s, meineFarbe);
        if (aus) {
            setEnde(aus);
            klang(/du hast gewonnen/.test(aus) ? "gewonnen"
                : /Computer hat/.test(aus) ? "verloren" : "remis");
            return;
        }
        setDenkt(true);
        /* Erst zeichnen lassen, dann rechnen - sonst sieht man das
           "denkt nach" nie, weil die Suche den Takt blockiert. */
        setTimeout(() => {
            let z = null;
            try {
                const m = botZug(s.fen(), stufe);
                if (m)
                    z = s.move({ from: m.from, to: m.to, promotion: m.promotion || "q" });
            }
            catch (e) { z = null; }
            setDenkt(false);
            if (!z) { setEnde(botPartieEnde(s, meineFarbe) || "Die Partie ist zu Ende."); return; }
            const neue = figurenNachZug(figs, z);
            setFiguren(neue);
            setLetzter({ from: z.from, to: z.to });
            setSpiel(new Chess(s.fen()));
            merken(s, neue, z);
            const aus2 = botPartieEnde(s, meineFarbe);
            /* Beim Partieende das Ende ansagen, nicht den Zug - sonst
               klingt ein Matt wie ein gewöhnlicher Schlagzug. */
            klang(aus2 ? (/du hast gewonnen/.test(aus2) ? "gewonnen"
                : /Computer hat/.test(aus2) ? "verloren" : "remis")
                : klangFuerZug(z, s));
            setEnde(aus2);
        }, 60);
    };

    const spielStarten = () => {
        if (!spiel || spiel.game_over())
            return;
        setModus("spiel");
        setGewaehlt(null);
        setBlick(null);
        setEnde(null);
        const s = new Chess(spiel.fen());
        /* Nach der Lösung ist der Gegner am Zug - er fängt an. */
        if (s.turn() !== meineFarbe)
            botAmZug(s, figuren);
    };

    const feldTippen = (feld) => {
        /* Wer gerade zurückblättert, kommt mit einem Tipp aufs Brett
           wieder in die laufende Stellung - das ist die natürlichste
           Geste und erspart einen eigenen Knopf. */
        if (blick !== null) {
            setBlick(null);
            return;
        }
        /* Im Spielmodus zählt nicht die Lösung, sondern das Regelwerk:
           jeder legale Zug ist erlaubt. */
        if (modus === "spiel") {
            if (!spiel || denkt || ende || spiel.turn() !== meineFarbe)
                return;
            if (gewaehlt && ziele.indexOf(feld) > -1) {
                const probe = new Chess(spiel.fen());
                const z = probe.move({ from: gewaehlt, to: feld, promotion: "q" });
                if (!z)
                    return;
                setGewaehlt(null);
                const neue = figurenNachZug(figuren, z);
                setFiguren(neue);
                setSpiel(probe);
                setLetzter({ from: z.from, to: z.to });
                merken(probe, neue, z);
                klang(klangFuerZug(z, probe));
                botAmZug(probe, neue);
                return;
            }
            const meine = figuren.find((f) => !f.weg && f.feld === feld);
            setGewaehlt(meine && (meine.art === meine.art.toUpperCase() ? "w" : "b") === spiel.turn()
                ? (feld === gewaehlt ? null : feld) : null);
            return;
        }
        if (!spiel || lage !== "laeuft" || fertig)
            return;
        if (gewaehlt && ziele.indexOf(feld) > -1) {
            const soll = aufgabe.loesung[schritt];
            const versuch = gewaehlt + feld;
            /* Umwandlung: immer zur Dame, außer die Lösung will etwas
               anderes - Unterverwandlung ist selten und dann die Pointe */
            const umwandlung = soll && soll.length === 5 && soll.slice(0, 4) === versuch ? soll[4] : "q";
            const probe = new Chess(spiel.fen());
            const z = probe.move({ from: gewaehlt, to: feld, promotion: umwandlung });
            if (!z)
                return;
            setGewaehlt(null);
            if (zugAlsText(z) !== soll) {
                /* Falscher Zug: Die Stellung bleibt stehen, das Zielfeld
                   blinkt kurz rot. Wer danach löst, bekommt die Aufgabe
                   nicht als sauber gelöst angerechnet. */
                setPatzer(true);
                setFehlerFeld(feld);
                setLage("daneben");
                klang("falsch");
                setTimeout(() => { setFehlerFeld(null); setLage("laeuft"); }, 620);
                return;
            }
            const neueFiguren = figurenNachZug(figuren, z);
            setFiguren(neueFiguren);
            setSpiel(probe);
            setLetzter({ from: z.from, to: z.to });
            merken(probe, neueFiguren, z);
            klang(klangFuerZug(z, probe));
            antwortSpielen(probe, neueFiguren, schritt + 1);
            return;
        }
        const treffer = figuren.find((f) => !f.weg && f.feld === feld);
        if (treffer && (treffer.art === treffer.art.toUpperCase() ? "w" : "b") === spiel.turn()) {
            setGewaehlt(feld === gewaehlt ? null : feld);
            return;
        }
        setGewaehlt(null);
    };

    const loesungZeigen = () => {
        if (!aufgabe || fertig || lage === "geloest")
            return;
        setGezeigt(true);
        setPatzer(true);
        setGewaehlt(null);
        const s = new Chess(spiel.fen());
        let figs = figuren;
        let i = schritt;
        const weiter = () => {
            const zug = aufgabe.loesung[i];
            if (!zug) { setLage("geloest"); onErgebnis(nr, false); return; }
            const z = s.move({ from: zug.slice(0, 2), to: zug.slice(2, 4), promotion: zug[4] || "q" });
            if (!z) { setLage("geloest"); onErgebnis(nr, false); return; }
            figs = figurenNachZug(figs, z);
            setFiguren(figs);
            setLetzter({ from: z.from, to: z.to });
            setSpiel(new Chess(s.fen()));
            merken(s, figs, z);
            klang(klangFuerZug(z, s));
            i++; setSchritt(i);
            setTimeout(weiter, 620);
        };
        weiter();
    };

    /* Was gerade auf dem Brett liegen soll: entweder die aktuelle
       Stellung oder ein Abzug aus dem Verlauf, wenn zurückgeblättert
       wird. */
    const schau = blick !== null && verlauf[blick] ? verlauf[blick] : null;
    const letzterZug = verlauf.length - 1;
    const blaettern = (ziel) => {
        if (ziel < 0 || ziel > letzterZug)
            return;
        setGewaehlt(null);
        setBlick(ziel === letzterZug ? null : ziel);
    };
    const jetzt = blick === null ? letzterZug : blick;

    const gespielt = verlauf.slice(1);
    const marken = zugMarken(aufgabe && aufgabe.fen, gespielt.map((v) => v.wer));
    const zuege = gespielt.map((v, i) => ({ san: v.san, marke: marken[i], nr: i + 1 }));

    const themen = !aufgabe ? []
        : aufgabe.eigen ? [ART_NAMEN[aufgabe.art] || "Eigene Partie"]
            : themenLesbar(aufgabe.themen);
    const offen = aufgabe ? Math.ceil((aufgabe.loesung.length - schritt) / 2) : 0;
    const zuletzt = stand.zuletzt;
    const zeigeDelta = lage === "geloest" && zuletzt && typeof zuletzt.delta === "number";
    const gruen = lift("#1E6E5A"), rot = lift("#A03A5E");

    const meldung = modus === "spiel"
        ? (ende ? { text: ende, farbe: /gewonnen/.test(ende) ? gruen : /Computer hat/.test(ende) ? rot : "var(--muted)" }
            : denkt ? { text: "Der Computer denkt nach …", farbe: "var(--muted)" }
                : { text: "Du bist am Zug", farbe: "var(--muted)" })
        : lage === "daneben" ? { text: "Nicht dieser Zug.", farbe: rot }
            : lage === "geloest" ? (gezeigt ? { text: "Lösung gezeigt.", farbe: "var(--muted)" }
                : patzer ? { text: "Gelöst — mit Umweg.", farbe: "var(--muted)" }
                    : { text: "Gelöst.", farbe: gruen })
                : offen > 1 ? { text: "Noch " + offen + " Züge zu finden", farbe: "var(--muted)" }
                    : { text: "Finde den besten Zug", farbe: "var(--muted)" };
    /* Weiterspielen lohnt nur, wenn die Stellung noch offen ist. */
    const kannWeiterspielen = lage === "geloest" && modus === "aufgabe"
        && spiel && !spiel.game_over();

    return (React.createElement("div", { className: "px-4 md:px-6 pb-6 pl-schach pl-schach-raster" },

        /* Kennzahlen: eine Hauptzahl, daneben zwei kleine */
        React.createElement("div", { className: "pl-card rounded px-4 py-3 flex items-end justify-between gap-3 pl-k-kennzahlen" },
            React.createElement("div", { className: "flex flex-col gap-0.5 min-w-0" },
                React.createElement("span", { className: "mono pl-muted uppercase tracking-widest", style: { fontSize: 12 } }, "Deine Wertung"),
                React.createElement("div", { className: "flex items-baseline gap-2" },
                    React.createElement("span", { style: { fontSize: 40, fontWeight: 600, lineHeight: 1.05, letterSpacing: "-.01em" } },
                        stand.wertung || SCHACH_START),
                    zeigeDelta && React.createElement("span", { className: "mono", style: {
                            fontSize: 12, fontWeight: 600,
                            color: zuletzt.delta >= 0 ? gruen : rot,
                        } }, (zuletzt.delta >= 0 ? "+" : "") + zuletzt.delta)),
                React.createElement("span", { className: "mono pl-muted", style: { fontSize: 12 } },
                    (stand.geloest || 0) + " von " + (stand.versucht || 0) + " gelöst")),
            React.createElement("div", { className: "flex gap-5 shrink-0" },
                React.createElement(SchachKachel, { titel: "Serie", wert: stand.serie || 0 }),
                React.createElement(SchachKachel, { titel: "Beste", wert: stand.besteSerie || 0 }))),

        lage === "leer" || !aufgabe
            ? React.createElement("div", { className: "pl-card rounded p-5 flex flex-col gap-3 pl-k-voll" },
                React.createElement("p", { className: "text-sm leading-relaxed" },
                    "Du hast alle 4000 Aufgaben gelöst. Beachtlich."),
                /* Erst die Liste der gelösten Aufgaben leeren, sonst
                   findet die Auswahl weiterhin nichts. */
                React.createElement("button", { onClick: () => { onZuruecksetzen(); laden([]); },
                    className: "pl-btn px-3 py-2 rounded mono text-xs self-start" }, "Nochmal von vorn"))
            : React.createElement(React.Fragment, null,

                /* Wer am Zug ist, und wie schwer die Aufgabe ist */
                React.createElement("div", { className: "flex items-center justify-between gap-2 px-0.5 pl-k-amzug" },
                    React.createElement("div", { className: "flex items-center gap-2" },
                        React.createElement("span", { style: {
                                width: 11, height: 11, borderRadius: "50%", display: "inline-block",
                                background: meineFarbe === "w" ? "#F4F1E8" : "#1F211D",
                                border: "1px solid " + (meineFarbe === "w" ? "#1F211D" : "#F4F1E8"),
                            } }),
                        /* Nach dem Lösen wäre "am Zug" falsch - dann steht
                           dort nur noch, welche Seite du geführt hast. */
                        React.createElement("span", { className: "text-sm font-medium" },
                            (meineFarbe === "w" ? "Weiß" : "Schwarz") + (lage === "geloest" ? "" : " am Zug"))),
                        /* Bei einer eigenen Stellung ist die Herkunft
                           wichtiger als die Wertung - und sie steht an
                           derselben Stelle, damit nichts breiter wird. */
                        React.createElement("div", { className: "flex items-center gap-2 shrink-0" },
                            React.createElement("span", { className: "mono pl-muted", style: { fontSize: 12.5 } },
                                aufgabe.eigen
                                    ? "Deine Partie · " + datumLesbar(aufgabe.datum)
                                    : "Wertung " + aufgabe.wertung),
                            React.createElement("button", {
                                onClick: () => { if (!tonAn) schachKlang("zug"); onTon(!tonAn); },
                                className: "pl-btn p-1.5 rounded flex items-center",
                                title: tonAn ? "Klänge ausschalten" : "Klänge einschalten",
                                "aria-label": tonAn ? "Klänge ausschalten" : "Klänge einschalten",
                            }, React.createElement(tonAn ? TonAn : TonAus, {
                                size: 13, style: { opacity: tonAn ? 1 : .55 } })))),

                React.createElement("div", { key: "brett-" + nr, className: "pl-brett-auf pl-k-brett" },
                React.createElement(BrettMitRand, {
                    fen: schau ? schau.fen : (spiel ? spiel.fen() : aufgabe.fen),
                    unten: meineFarbe,
                    /* Im Spielmodus zeigt der Balken, wer besser steht.
                       Bei einer Aufgabe wäre er ein Spoiler - er verriete
                       sofort, ob der gesuchte Zug etwas einbringt. */
                    cp: weissVorteil(schau ? new Chess(schau.fen) : spiel),
                    zeigeBalken: modus === "spiel",
                    brett: React.createElement(Brett, {
                    figuren: schau ? schau.figuren : figuren,
                    unten: meineFarbe,
                    gewaehlt: schau ? null : gewaehlt,
                    ziele: schau ? [] : ziele,
                    letzter: schau ? schau.letzter : letzter,
                    imSchach: schau ? schau.imSchach : schachFeldVon(spiel),
                    fehlerFeld: fehlerFeld,
                    ruhig: !schau && lage === "geloest" && !patzer,
                    ziehbar: darfZiehen,
                    onFeld: feldTippen,
                }) })),

                /* Die Zugliste. Erst wenn wirklich etwas gezogen wurde -
                   eine leere Zeile ueber dem Brett waere nur Rauschen. */
                verlauf.length > 1 && React.createElement("div", { className: "flex items-center gap-1.5 pl-k-zugliste" },
                    React.createElement("button", {
                        onClick: () => blaettern(jetzt - 1), disabled: jetzt <= 0,
                        className: "pl-btn px-1.5 py-1 rounded flex items-center shrink-0",
                        "aria-label": "einen Zug zurück",
                    }, React.createElement(ChevronLeft, { size: 13 })),
                    React.createElement("div", { className: "pl-zugliste flex-1 flex items-center gap-1 overflow-x-auto" },
                        zuege.map((v) => {
                            const hier = jetzt === v.nr;
                            return React.createElement("button", {
                                key: v.nr,
                                onClick: () => blaettern(v.nr),
                                className: "mono shrink-0 rounded",
                                style: {
                                    fontSize: 12.5, padding: "3px 6px", border: "none", cursor: "pointer",
                                    whiteSpace: "nowrap",
                                    background: hier ? "var(--ink)" : "transparent",
                                    color: hier ? "var(--paper)" : "var(--ink)",
                                    transition: "background .14s linear, color .14s linear",
                                },
                            },
                                v.marke && React.createElement("span", { style: { opacity: hier ? .65 : .45, marginRight: 3 } }, v.marke),
                                v.san);
                        })),
                    React.createElement("button", {
                        onClick: () => blaettern(jetzt + 1), disabled: jetzt >= letzterZug,
                        className: "pl-btn px-1.5 py-1 rounded flex items-center shrink-0",
                        "aria-label": "einen Zug vor",
                    }, React.createElement(ChevronRight, { size: 13 }))),

                React.createElement("div", { className: "flex items-center justify-between gap-2 pl-k-status", style: { minHeight: 26 } },
                    /* Die Rückmeldung als getönte Fläche statt als blasse
                       Zeile: Ob der Zug saß, soll man sehen, ohne zu lesen. */
                    React.createElement("span", { className: "mono", style: {
                            fontSize: 12, ...getoent(meldung.farbe, .14),
                            padding: meldung.farbe === "var(--muted)" ? "0" : "3px 9px",
                            borderRadius: 999,
                            transition: "background .2s ease",
                        } }, meldung.text),
                    themen.length > 0 && lage === "geloest" && React.createElement("div", { className: "flex gap-1 flex-wrap justify-end items-center" },
                        themen.map((t) => React.createElement("span", {
                            key: t, className: "mono", style: {
                                fontSize: 12, padding: "2px 7px", borderRadius: 999,
                                border: "1px solid var(--line)", color: "var(--muted)",
                            } }, t)),
                        /* Bei der eigenen Partie der Weg zurück zur Partie -
                           erst nach dem Lösen, vorher wäre es ein Spoiler. */
                        aufgabe.eigen && aufgabe.adresse && React.createElement("a", {
                            href: aufgabe.adresse, target: "_blank", rel: "noreferrer noopener",
                            className: "mono", style: {
                                fontSize: 12, padding: "2px 7px", borderRadius: 999,
                                border: "1px solid var(--line)", color: "var(--ink)",
                                textDecoration: "none", whiteSpace: "nowrap",
                            } }, "Partie ansehen"))),

                React.createElement("div", { className: "flex flex-col gap-2 pl-k-knoepfe" },
                    modus === "spiel"
                        ? React.createElement(React.Fragment, null,
                            /* Stufe auch mitten in der Partie umstellbar -
                               wer merkt, dass es zu schwer ist, soll nicht
                               erst von vorne anfangen müssen. */
                            React.createElement("div", { className: "flex items-center gap-2" },
                                React.createElement("span", { className: "mono pl-muted", style: { fontSize: 12 } }, "Stufe"),
                                React.createElement("div", { className: "flex gap-1 flex-1" },
                                    Object.keys(BOT_STUFEN).map((k) => React.createElement("button", {
                                        key: k, onClick: () => onStufe(k),
                                        className: "flex-1 py-1.5 rounded mono",
                                        style: {
                                            fontSize: 12, cursor: "pointer",
                                            border: "1px solid " + (stufe === k ? "var(--ink)" : "var(--line)"),
                                            background: stufe === k ? "var(--ink)" : "transparent",
                                            color: stufe === k ? "var(--paper)" : "var(--ink)",
                                        },
                                    }, BOT_STUFEN[k].name)))),
                            React.createElement("button", { onClick: laden,
                                className: "w-full py-2.5 rounded mono text-xs pl-btn" },
                                ende ? "Neue Aufgabe" : "Partie abbrechen, neue Aufgabe"))
                        : lage === "geloest"
                            ? React.createElement(React.Fragment, null,
                                kannWeiterspielen && React.createElement("button", { onClick: spielStarten,
                                    className: "w-full py-2.5 rounded mono text-xs pl-btn" },
                                    "Gegen den Computer weiterspielen"),
                                React.createElement("button", { onClick: laden, className: "w-full py-3 rounded mono text-xs",
                                    style: { background: "var(--ink)", color: "var(--card)", fontWeight: 600 } }, "Nächste Aufgabe"))
                            : React.createElement("div", { className: "flex gap-2" },
                                React.createElement("button", { onClick: loesungZeigen, disabled: gezeigt,
                                    className: "flex-1 py-2.5 rounded mono text-xs pl-btn" }, "Lösung zeigen"),
                                React.createElement("button", { onClick: laden,
                                    className: "flex-1 py-2.5 rounded mono text-xs pl-btn" }, "Überspringen"))))));
}
/* ════════════════ Assistent ════════════════ */
function AssiSheet({ state, blocksFor, heuteK, katKeys, mails, onAnlegen, onClose }) {
    const [verlauf, setVerlauf] = useState([]);
    const [frage, setFrage] = useState("");
    const [laeuft, setLaeuft] = useState(false);
    const [fehler, setFehler] = useState("");
    const [schluessel, setSchluessel] = useState(aiKey());
    const [schluesselOffen, setSchluesselOffen] = useState(!aiKey());
    const endeRef = useRef(null);
    const c = lift("#2B4B8F");

    useEffect(() => {
        if (endeRef.current)
            endeRef.current.scrollIntoView({ block: "end" });
    }, [verlauf, laeuft]);

    /* Eine Frage, dann so lange Werkzeuge ausführen, bis Claude fertig
       ist. Die Begrenzung verhindert, dass ein Missverständnis in eine
       Endlosschleife läuft - jede Runde kostet Geld. */
    const senden = async () => {
        const text = frage.trim();
        if (!text || laeuft)
            return;
        setFehler("");
        setFrage("");
        const sichtbar = [...verlauf, { rolle: "ich", text: text }];
        setVerlauf(sichtbar);
        setLaeuft(true);

        /* Der Kontext geht als erste Nachricht mit, nicht im System-Text:
           So bleibt der System-Teil über alle Anfragen gleich und kann
           zwischengespeichert werden. */
        const nachrichten = [];
        const kontext = assiKontext(state, blocksFor, heuteK, mails);
        for (const n of sichtbar.slice(-ASSI_VERLAUF_MAX)) {
            if (n.rolle === "ich")
                nachrichten.push({ role: "user", content: n.text });
            else if (n.rolle === "claude" && n.text)
                nachrichten.push({ role: "assistant", content: n.text });
        }
        nachrichten[0] = {
            role: "user",
            content: "Stand des Planers:\n\n" + kontext + "\n\n---\n\n" + nachrichten[0].content,
        };

        const werkzeuge = assiWerkzeuge(katKeys);
        const getan = [];
        try {
            for (let runde = 0; runde < ASSI_MAX_RUNDEN; runde++) {
                const data = await assiFragen(nachrichten, werkzeuge, ASSI_SYSTEM);
                const rufe = (data.content || []).filter((b) => b.type === "tool_use");
                if (!rufe.length) {
                    setVerlauf((v) => [...v, {
                        rolle: "claude",
                        text: assiText(data) || "(keine Antwort)",
                        getan: getan.slice(),
                    }]);
                    break;
                }
                /* Alle Aufrufe einer Runde ausführen und die Ergebnisse
                   gemeinsam zurückgeben - einzeln zurückzuschicken bringt
                   Claude dazu, künftig nicht mehr mehrere auf einmal zu
                   machen. */
                nachrichten.push({ role: "assistant", content: data.content });
                const ergebnisse = [];
                for (const ruf of rufe) {
                    let ergebnis;
                    try {
                        ergebnis = onAnlegen(ruf.name, ruf.input);
                        getan.push(ergebnis.beschreibung);
                    }
                    catch (e) {
                        ergebnis = { ok: false, beschreibung: "", meldung: String(e && e.message || e) };
                    }
                    ergebnisse.push({
                        type: "tool_result",
                        tool_use_id: ruf.id,
                        is_error: !ergebnis.ok,
                        content: ergebnis.ok ? "Erledigt: " + ergebnis.beschreibung : ergebnis.meldung,
                    });
                }
                nachrichten.push({ role: "user", content: ergebnisse });
                if (runde === ASSI_MAX_RUNDEN - 1) {
                    setVerlauf((v) => [...v, {
                        rolle: "claude",
                        text: "Das waren viele Schritte auf einmal — schau bitte nach, ob alles stimmt.",
                        getan: getan.slice(),
                    }]);
                }
            }
        }
        catch (e) {
            setFehler(String(e && e.message || e));
        }
        setLaeuft(false);
    };

    return (React.createElement("div", { onClick: onClose, className: "fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-6", style: { background: "var(--schleier)" } },
        React.createElement("div", { className: "pl-sheet pl-rise w-full md:max-w-lg rounded-t-lg md:rounded-lg flex flex-col", style: { maxHeight: "92vh" }, onClick: (e) => e.stopPropagation() },
            React.createElement("div", { className: "p-4 pb-2 flex items-center justify-between gap-2 shrink-0" },
                React.createElement("span", { className: "mono text-xs uppercase tracking-widest", style: { color: c } }, "Assistent"),
                React.createElement("div", { className: "flex items-center gap-2" },
                    verlauf.length > 0 && React.createElement("button", { onClick: () => { setVerlauf([]); setFehler(""); }, className: "mono text-xs pl-muted" }, "neu"),
                    React.createElement("button", { onClick: onClose, className: "pl-muted p-1", "aria-label": "Schließen" },
                        React.createElement(X, { size: 18 })))),

            schluesselOffen && (React.createElement("div", { className: "px-4 pb-3 flex flex-col gap-2 shrink-0" },
                React.createElement("p", { className: "mono text-xs pl-muted leading-relaxed" }, "Der Assistent braucht einen eigenen Schlüssel von platform.claude.com. Er bleibt nur auf diesem Gerät."),
                React.createElement("div", { className: "flex gap-2" },
                    React.createElement("input", { value: schluessel, onChange: (e) => setSchluessel(e.target.value), type: "password", placeholder: "sk-ant-…", className: "pl-input px-2 py-1.5 rounded text-sm flex-1" }),
                    React.createElement("button", { onClick: () => { aiSetKey(schluessel); setSchluesselOffen(false); }, className: "px-3 py-1.5 rounded mono text-xs", style: { background: "var(--ink)", color: "var(--card)" } }, "Sichern")))),

            React.createElement("div", { className: "px-4 flex-1 overflow-y-auto pl-scroll overscroll-contain flex flex-col gap-3" },
                verlauf.length === 0 && !schluesselOffen && (React.createElement("div", { className: "flex flex-col gap-2 py-2" },
                    React.createElement("p", { className: "mono text-xs pl-muted leading-relaxed" }, "Er sieht deine Termine der nächsten Woche, offene Aufgaben, Gewohnheiten, Prüfungen und die laufende Lernwoche — und kann Einträge anlegen."),
                    ["Was steht morgen an?",
                        "Leg mir morgen 2 Stunden Thermo am Vormittag rein",
                        "Wann habe diese Woche noch Zeit zum Lernen?"].map((v) => (React.createElement("button", { key: v, onClick: () => setFrage(v), className: "pl-card rounded p-2.5 text-left text-sm" }, v))))),

                verlauf.map((n, i) => (React.createElement("div", { key: i, className: "flex flex-col gap-1" },
                    n.rolle === "ich"
                        ? React.createElement("div", { className: "self-end rounded-lg px-3 py-2 text-sm", style: { background: "var(--ink)", color: "var(--card)", maxWidth: "85%" } }, n.text)
                        : React.createElement("div", { className: "text-sm leading-relaxed", style: { whiteSpace: "pre-wrap" } }, n.text),
                    (n.getan || []).length > 0 && (React.createElement("div", { className: "flex flex-col gap-0.5 mt-0.5" }, n.getan.map((g, j) => (React.createElement("span", { key: j, className: "mono text-xs flex items-center gap-1.5", style: { color: lift("#1E6E5A") } },
                        React.createElement(Check, { size: 11 }),
                        g)))))))),

                laeuft && (React.createElement("div", { className: "mono text-xs pl-muted py-1" }, "denkt nach…")),
                fehler && (React.createElement("p", { className: "mono text-xs leading-relaxed", style: { color: lift("#A03A5E") } }, fehler)),
                React.createElement("div", { ref: endeRef })),

            React.createElement("div", { className: "p-4 pt-3 flex gap-2 shrink-0" },
                React.createElement("input", { value: frage, onChange: (e) => setFrage(e.target.value), onKeyDown: (e) => { if (e.key === "Enter")
                        senden(); }, placeholder: "Frag etwas oder sag, was du geplant haben willst", className: "pl-input px-3 py-2 rounded text-sm flex-1", disabled: laeuft }),
                React.createElement("button", { onClick: senden, disabled: laeuft || !frage.trim(), className: "px-3 py-2 rounded mono text-xs shrink-0", style: { background: "var(--ink)", color: "var(--card)", opacity: laeuft || !frage.trim() ? 0.5 : 1 } }, "Senden")))));
}
/* ════════════════ Rezept von Claude ════════════════ */
function RecipeAiSheet({ onClose, onFertig }) {
    const [wunsch, setWunsch] = useState("");
    const [schluessel, setSchluessel] = useState(aiKey());
    const [schluesselOffen, setSchluesselOffen] = useState(!aiKey());
    const [laeuft, setLaeuft] = useState(false);
    const [fehler, setFehler] = useState("");
    const los = async () => {
        if (!wunsch.trim() || laeuft)
            return;
        /* Der Schlüssel wird sonst erst beim Verlassen des Feldes gesichert -
           wer ihn eintippt und gleich auf Erzeugen tippt, stünde ohne da */
        aiSetKey(schluessel);
        setFehler("");
        setLaeuft(true);
        try {
            const r = await rezeptVonKi(wunsch.trim());
            onFertig(r);
        }
        catch (e) {
            setFehler(e.message);
            setLaeuft(false);
        }
    };
    useEffect(() => {
        const prev = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => { document.body.style.overflow = prev; };
    }, []);
    return (React.createElement("div", { className: "fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-6", style: { background: "var(--schleier)" }, onClick: onClose },
        React.createElement("div", { className: "pl-sheet pl-scroll overscroll-contain w-full md:max-w-md rounded-t-lg md:rounded-lg p-4 flex flex-col gap-3 overflow-y-auto", style: { maxHeight: "88vh" }, onClick: (e) => e.stopPropagation() },
            React.createElement("div", { className: "flex items-start justify-between gap-2" },
                React.createElement("div", { className: "mono text-xs pl-muted" }, "Rezept von Claude"),
                React.createElement("button", { onClick: onClose, className: "pl-muted p-1", "aria-label": "Schließen" },
                    React.createElement(X, { size: 18 }))),
            React.createElement("textarea", { value: wunsch, onChange: (e) => setWunsch(e.target.value), placeholder: "Was möchtest du kochen? Zum Beispiel: etwas mit roten Linsen und Kokosmilch, für 2, unter 30 Minuten", rows: 3, className: "pl-input px-2 py-2 rounded text-sm", style: { resize: "vertical" }, autoFocus: true }),
            fehler && (React.createElement("p", { className: "mono text-xs", style: { color: lift("#A03A5E") } }, fehler)),
            React.createElement("div", { className: "flex items-center gap-2" },
                React.createElement("button", { onClick: los, disabled: laeuft || !wunsch.trim() || !schluessel, className: "px-4 py-2 rounded mono text-xs", style: { background: "var(--ink)", color: "var(--card)", opacity: laeuft || !wunsch.trim() || !schluessel ? 0.5 : 1 } }, laeuft ? "Claude kocht…" : "Rezept erzeugen"),
                React.createElement("button", { onClick: () => setSchluesselOffen((o) => !o), className: "pl-btn px-2.5 py-2 rounded mono text-xs ml-auto" }, schluessel ? "Schlüssel ändern" : "Schlüssel eintragen")),
            schluesselOffen && (React.createElement("div", { className: "border-t pl-hair pt-3 flex flex-col gap-2" },
                React.createElement("input", { type: "password", value: schluessel, onChange: (e) => setSchluessel(e.target.value), onBlur: () => aiSetKey(schluessel), placeholder: "sk-ant-…", className: "pl-input px-2 py-1.5 rounded mono text-xs", autoComplete: "off" }),
                React.createElement("p", { className: "mono text-xs pl-muted leading-relaxed" }, "Dein Schlüssel von console.anthropic.com. Er bleibt im Browser dieses Geräts und wandert nie ins Repository — das ist öffentlich. Gesendet wird nur dein Kochwunsch, nichts aus deinem Planer."),
                schluessel && (React.createElement("button", { onClick: () => { aiSetKey(""); setSchluessel(""); }, className: "pl-btn px-2.5 py-1 rounded mono text-xs self-start", style: { color: lift("#A03A5E"), borderColor: hexA(lift("#A03A5E"), .5) } }, "Schlüssel löschen")))),
            React.createElement("p", { className: "mono text-xs pl-muted leading-relaxed" }, "Das Rezept öffnet sich danach zum Nachbessern. Die Nährwerte rechnet der Planer selbst aus den Zutaten."))));
}
/* ════════════════ Rezept einfügen ════════════════
   Der Text wird im Gerät zerlegt - ohne Netz, ohne Schlüssel, ohne
   Kosten. Was dabei danebengeht, steht danach im Editor zum
   Geraderücken; deshalb zeigt das Fenster vorher, was erkannt wurde. */
function RecipePasteSheet({ onClose, onFertig }) {
    const [text, setText] = useState("");
    const erkannt = useMemo(() => (text.trim() ? rezeptAusText(text) : null), [text]);
    useEffect(() => {
        const prev = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => { document.body.style.overflow = prev; };
    }, []);
    const genug = erkannt && (erkannt.ingredients.length > 0 || erkannt.steps.length > 0);
    return (React.createElement("div", { className: "fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-6", style: { background: "var(--schleier)" }, onClick: onClose },
        React.createElement("div", { className: "pl-sheet pl-scroll overscroll-contain w-full md:max-w-md rounded-t-lg md:rounded-lg p-4 flex flex-col gap-3 overflow-y-auto", style: { maxHeight: "88vh" }, onClick: (e) => e.stopPropagation() },
            React.createElement("div", { className: "flex items-start justify-between gap-2" },
                React.createElement("div", { className: "mono text-xs pl-muted" }, "Rezept einfügen"),
                React.createElement("button", { onClick: onClose, className: "pl-muted p-1", "aria-label": "Schließen" },
                    React.createElement(X, { size: 18 }))),
            React.createElement("textarea", { value: text, onChange: (e) => setText(e.target.value), placeholder: "Rezept hier einfügen — Titel, Zutatenliste und Zubereitung. Die ganze Seite kopieren geht auch.", rows: 8, className: "pl-input px-2 py-2 rounded text-sm", style: { resize: "vertical" }, autoFocus: true }),
            erkannt && (React.createElement("div", { className: "border-t pl-hair pt-3 flex flex-col gap-1" },
                React.createElement("div", { className: "mono text-xs pl-muted uppercase tracking-widest" }, "Erkannt"),
                React.createElement("div", { className: "text-sm font-medium" }, erkannt.title),
                React.createElement("div", { className: "mono text-xs pl-muted" },
                    (RECIPE_CATS[erkannt.cat] || {}).label,
                    " · ",
                    erkannt.ingredients.length,
                    erkannt.ingredients.length === 1 ? " Zutat" : " Zutaten",
                    " · ",
                    erkannt.steps.length,
                    erkannt.steps.length === 1 ? " Schritt" : " Schritte",
                    " · ",
                    erkannt.portions,
                    " Portionen",
                    erkannt.timeMin ? " · " + durLabel(erkannt.timeMin) : ""),
                erkannt.ingredients.length > 0 && (React.createElement("div", { className: "mono text-xs pl-muted leading-relaxed pt-1" }, erkannt.ingredients.slice(0, 6).map((z) => [z.amount, z.amount ? z.unit : "", z.name].filter(Boolean).join(" ")).join("  ·  ")
                    + (erkannt.ingredients.length > 6 ? "  ·  …" : ""))))),
            text.trim() && !genug && (React.createElement("p", { className: "mono text-xs", style: { color: lift("#A03A5E") } }, "Daraus wird nichts erkannt. Braucht es eine Zutatenliste mit Mengen? Sonst lieber über „Neu\" von Hand anlegen.")),
            React.createElement("div", { className: "flex items-center gap-2" },
                React.createElement("button", { onClick: () => genug && onFertig(erkannt), disabled: !genug, className: "px-4 py-2 rounded mono text-xs", style: { background: "var(--ink)", color: "var(--card)", opacity: genug ? 1 : 0.5 } }, "Rezept eintragen")),
            React.createElement("p", { className: "mono text-xs pl-muted leading-relaxed" }, "Der Text bleibt im Gerät - nichts wird verschickt, nichts kostet etwas. Das Rezept öffnet sich danach zum Nachbessern; schau die Mengen kurz durch. Die Nährwerte rechnet der Planer selbst aus den Zutaten."))));
}
/* ════════════════ Abendplanung ════════════════
   Abends fünf Minuten für morgen: Was steht schon, was nehme ich mir vor,
   welche Gewohnheiten will ich halten. Am nächsten Morgen steht das dann
   im Tag statt eines leeren Blatts. */
function RoutinenBand({ routines, checks, weekStart, zielTag, heuteKey, today, onToggle, onEinplanen, bandRef }) {
    const [popped, setPopped] = useState(null);
    /* Was gerade am Finger hängt, während gezogen wird */
    const [zug, setZug] = useState(null);
    const zugRef = useRef(null);
    const geschoben = useRef(false);
    const randRef = useRef(null);
    /* Falls der Bereich mitten im Ziehen gewechselt wird, darf die
       Randhilfe nicht weiterlaufen und ins Leere scrollen. */
    useEffect(() => () => {
        if (randRef.current)
            clearInterval(randRef.current);
    }, []);
    const alle = routines || [];
    if (!alle.length)
        return null;
    const stand = routinenAufSoll(alle, checks, weekStart, today);
    const zielIstHeute = zielTag === heuteKey;
    /* ── Ziehen statt Tippen ──
       Eine Routine lässt sich aus dem Band ins Raster ziehen und steht
       dann als halbe Stunde da, wo losgelassen wurde. Antippen hakt
       weiterhin ab - beides am selben Knopf, unterschieden allein
       daran, ob der Finger sich bewegt hat.

       Mit Zeiger-Ereignissen, nicht mit der eingebauten Zugfunktion
       des Browsers: Die gibt es am Handy nicht, und dort wird das
       hier am meisten gebraucht. */
    const zugAn = (e, r) => {
        geschoben.current = false;
        if (!onEinplanen)
            return;
        zugRef.current = { r: r, x0: e.clientX, y0: e.clientY, bewegt: false };
        /* Den Zeiger festhalten, sonst reißt die Spur ab, sobald der
           Finger den Knopf verlässt - und das tut er sofort. */
        try {
            e.currentTarget.setPointerCapture(e.pointerId);
        }
        catch (_a) { }
    };
    /* Was gerade unter dem Finger liegt, neu nachsehen. Auch ohne
       Bewegung nötig: Wenn die Seite am Rand mitscrollt, wandert das
       Raster unter einem ruhenden Finger weg. */
    const zielAnsehen = () => {
        const z = zugRef.current;
        if (!z || !z.bewegt)
            return;
        setZug({ r: z.r, x: z.x, y: z.y, ziel: rasterTreffer(z.x, z.y) });
    };
    /* Am Handy liegt das Band unter dem Raster, und auf den Schirm passt
       nur ein Ausschnitt der Stunden. Ohne Hilfe käme man an den frühen
       Morgen nicht heran: Scrollt man hin, ist das Band aus dem Bild.
       Also scrollt die Seite mit, solange der Finger am Rand steht. */
    const randScrollen = (y) => {
        const hoch = y < 90;
        const runter = y > (typeof window !== "undefined" ? window.innerHeight : 0) - 90;
        if (!hoch && !runter) {
            if (randRef.current) {
                clearInterval(randRef.current);
                randRef.current = null;
            }
            return;
        }
        if (randRef.current)
            return;
        randRef.current = setInterval(() => {
            const z = zugRef.current;
            if (!z || !z.bewegt) {
                clearInterval(randRef.current);
                randRef.current = null;
                return;
            }
            window.scrollBy(0, hoch ? -16 : 16);
            zielAnsehen();
        }, 16);
    };
    const zugBewegt = (e) => {
        const z = zugRef.current;
        if (!z)
            return;
        /* Ein paar Pixel Spiel, damit ein zittriges Antippen nicht
           schon als Ziehen gilt */
        if (!z.bewegt) {
            if (Math.abs(e.clientX - z.x0) < 8 && Math.abs(e.clientY - z.y0) < 8)
                return;
            z.bewegt = true;
            buzz(8);
        }
        z.x = e.clientX;
        z.y = e.clientY;
        randScrollen(e.clientY);
        zielAnsehen();
    };
    const zugAus = () => {
        const z = zugRef.current;
        const schwebt = zug;
        zugRef.current = null;
        if (randRef.current) {
            clearInterval(randRef.current);
            randRef.current = null;
        }
        setZug(null);
        if (!z)
            return;
        /* Nach dem Loslassen kommt noch ein Klick. Der dürfte sonst
           zusätzlich abhaken, was niemand wollte, der gezogen hat. */
        geschoben.current = z.bewegt;
        if (!z.bewegt || !schwebt || !schwebt.ziel)
            return;
        onEinplanen(z.r, schwebt.ziel.tag, ablegeZeit(schwebt.ziel.minute, schwebt.ziel.von, schwebt.ziel.bis, ROUTINE_DAUER));
        buzz(16);
    };
    const tippen = (r) => {
        const anVorher = (checks[zielTag] || []).includes(r.id);
        onToggle(r.id, zielTag);
        if (!anVorher) {
            buzz(12);
            setPopped(r.id);
            setTimeout(() => setPopped(null), 340);
        }
    };
    return (React.createElement("div", { ref: bandRef, className: "pl-unten flex items-center flex-wrap gap-1.5 pt-3" },
        /* Am Handy fällt die Überschrift weg. Die Knöpfe sagen selbst,
           was sie sind, und ohne sie passt das Band dort in zwei Zeilen
           statt in drei - unter einem bildschirmhohen Raster zählt jede
           Zeile doppelt. */
        React.createElement("span", { className: "pl-nur-breit mono text-xs pl-muted uppercase tracking-widest shrink-0", style: { marginRight: 2 } }, "Routinen"),
        alle.map((r) => {
            var _a;
            const s = routineStand(r, checks, weekStart, today);
            const c = satt(katFarbe(r.cat));
            /* Am Zieltag schon abgehakt? Dann ist der Knopf auch ein
               Rückgängig - sonst wäre ein Fehltipp nicht zu heilen. */
            const amZiel = (checks[zielTag] || []).includes(r.id);
            const stufe = routinenFarbstufe(amZiel, s.erreicht, s.angefangen);
            const gefaerbt = stufe === "voll" || stufe === "satt";
            return (React.createElement("button", { key: r.id,
                onClick: () => {
                    if (geschoben.current) {
                        geschoben.current = false;
                        return;
                    }
                    tippen(r);
                },
                onPointerDown: (e) => zugAn(e, r),
                onPointerMove: zugBewegt,
                onPointerUp: zugAus,
                onPointerCancel: zugAus,
                title: r.title + " · " + s.hits + " von " + s.soll + " diese Woche"
                    + (s.serie > 1 ? " · " + s.serieWort : "")
                    + " · tippen hakt " + (zielIstHeute ? "heute" : datumKurz(zielTag)) + " ab"
                    + (onEinplanen ? " · ins Raster ziehen plant " + ROUTINE_DAUER + " min ein" : ""),
                "aria-label": r.title + ", " + s.hits + " von " + s.soll + " diese Woche"
                    + (s.serie > 1 ? ", " + s.serieWort : "")
                    + (amZiel ? ", abgehakt" : ""),
                className: `pl-tap px-2.5 py-1 rounded-full flex items-center gap-1.5 shrink-0 ${popped === r.id ? "pl-pop" : ""}`,
                style: {
                    /* Vier Stufen, siehe routinenFarbstufe. Abgehakt ist
                       satt gefüllt - das ist die Antwort auf das Tippen
                       und muss aus dem Augenwinkel zu sehen sein. Steht
                       das Wochensoll, bleibt es getönt: erledigt, aber
                       nicht heute. */
                    /* Offene Routinen liegen als helle Plättchen auf dem
                       Schnee, sonst fehlte ihnen die Kante. */
                    background: stufe === "voll" ? c : stufe === "satt" ? getoent(c, 0.16).background : "var(--card)",
                    color: stufe === "voll" ? "#FFF" : stufe === "satt" ? getoent(c, 0.16).color : "var(--ink)",
                    border: `1px solid ${stufe === "voll" ? c
                        : stufe === "satt" ? hexA(c, 0.5)
                            : stufe === "linie" ? "var(--line)" : hexA(c, 0.55)}`,
                    borderStyle: stufe === "offen" ? "dashed" : "solid",
                    /* Sonst scrollt der Browser die Seite, sobald man den
                       Finger auf einem Knopf bewegt - und das Ziehen käme
                       nie zustande. Antippen bleibt davon unberührt. */
                    touchAction: onEinplanen ? "none" : undefined,
                    /* Was gerade gezogen wird, tritt im Band zurück: Das
                       Auge soll beim Zettel am Finger sein. */
                    opacity: zug && zug.r && zug.r.id === r.id ? 0.4 : 1,
                } },
                gefaerbt && React.createElement(Check, { size: 12 }),
                /* Der Punkt trägt die Farbe, solange der Knopf sie nicht
                   selbst trägt - sonst wäre nicht zu sehen, wozu etwas
                   gehört, bevor es erledigt ist. */
                !gefaerbt && React.createElement("span", { className: "rounded-full shrink-0", style: { width: 7, height: 7, background: c } }),
                React.createElement("span", { className: "text-sm" }, r.title),
                React.createElement("span", { className: "mono text-xs", style: { color: gefaerbt ? "inherit" : "var(--muted)" } },
                    s.hits, "/", s.soll),
                s.serie > 1 && (React.createElement("span", { className: "mono text-xs flex items-center gap-0.5", style: { color: gefaerbt ? "inherit" : lift("#8A4E1C") } },
                    React.createElement(Flame, { size: 10 }),
                    s.serie,
                    s.einheit))));
        }),
        /* Die Summe steht rechts außen und beantwortet die Frage, für die
           man sonst alle Knöpfe einzeln lesen müsste. */
        React.createElement("span", { className: "mono text-xs ml-auto shrink-0", style: { color: stand.auf === stand.alle ? lift("#1E6E5A") : "var(--muted)" } },
            stand.auf, "/", stand.alle, " auf Soll"),
        /* Nur wenn nicht heute abgehakt wird. Im Normalfall sagt das Band
           dazu nichts - aber blättert man zurück, muss klar sein, welcher
           Tag ein Tippen bekommt. */
        !zielIstHeute && (React.createElement("span", { className: "mono text-xs pl-muted shrink-0", style: { flexBasis: "100%" } },
            "Tippen hakt ", datumKurz(zielTag), " ab")),
        /* Der Zettel am Finger. Er sagt die Uhrzeit an, auf der der Block
           landen würde - ohne ihn zieht man blind, weil der Finger genau
           die Stelle verdeckt, auf die es ankommt. Er nimmt selbst keine
           Zeiger an, sonst zeigte das Raster unter ihm nie durch. */
        zug && zug.r && (React.createElement("div", { className: "fixed z-50 px-2.5 py-1.5 rounded-full flex items-center gap-1.5 mono text-xs pointer-events-none", style: {
                left: zug.x, top: zug.y,
                transform: "translate(-50%, -190%)",
                background: zug.ziel ? "var(--ink)" : "var(--card)",
                color: zug.ziel ? "var(--card)" : "var(--muted)",
                border: "1px solid var(--ink)",
                boxShadow: "var(--schein-hoch)",
                whiteSpace: "nowrap",
            } },
            React.createElement("span", null, zug.r.title),
            zug.ziel
                ? React.createElement("span", { style: { opacity: 0.9 } },
                    datumKurz(zug.ziel.tag),
                    " ",
                    minsToLabel(ablegeZeit(zug.ziel.minute, zug.ziel.von, zug.ziel.bis, ROUTINE_DAUER)),
                    " · ",
                    ROUTINE_DAUER,
                    " min")
                : React.createElement("span", null, "ins Raster ziehen")))));
}
/* ════════════════ Bibelverse ════════════════ */
const BIBEL_FARBE = "#246A70"; /* dieselbe Farbe wie die Kategorie "Glauben" */
/* Der Vers, der beim ersten Öffnen des Tages aufgeht. Ein Tippen daneben
   schliesst ihn - er ist da schon gesichert und steht im Bibel-Tab. */
function VersSheet({ vers, onClose, onAlle }) {
    const c = lift(BIBEL_FARBE);
    return (React.createElement("div", { onClick: onClose, className: "fixed inset-0 z-50 flex items-center justify-center p-5", style: { background: "var(--schleier)" } },
        React.createElement("div", { className: "pl-sheet pl-rise pl-scroll rounded-lg w-full md:max-w-md px-6 py-6 flex flex-col gap-4 overflow-y-auto", style: { maxHeight: "86vh" }, onClick: (e) => e.stopPropagation() },
            React.createElement("div", { className: "flex flex-col gap-1" },
                React.createElement("span", { className: "mono text-xs uppercase tracking-widest", style: { color: c } }, "Vers des Tages"),
                React.createElement("span", { className: "mono text-xs pl-muted" }, datumLang(vers.datum))),
            React.createElement("p", { className: "text-lg leading-relaxed" }, vers.text),
            React.createElement("div", { className: "mono text-sm", style: { color: c } }, vers.stelle),
            React.createElement("div", { className: "flex items-center gap-2 pt-1" },
                React.createElement("button", { onClick: onClose, className: "flex-1 py-2.5 rounded mono text-xs", style: { background: "var(--ink)", color: "var(--card)", border: "1px solid var(--ink)" } }, "Amen"),
                React.createElement("button", { onClick: onAlle, className: "pl-btn px-3 py-2.5 rounded mono text-xs shrink-0" }, "Alle Verse")))));
}
/* Die Sammlung: oben der heutige Vers, darunter die gelesenen Tage.
   Die Liste kommt aus dem gesicherten Stand und wandert damit über den
   Drive-Abgleich auf die anderen Geräte mit. */
function BibelView({ heute, gelesen, onOeffnen }) {
    const c = lift(BIBEL_FARBE);
    /* Heute steht schon oben - in der Liste darunter wäre er doppelt */
    const frueher = (gelesen || [])
        .filter((g) => !heute || g.datum !== heute.datum)
        .slice()
        .sort((a, b) => (a.datum < b.datum ? 1 : -1));
    return (React.createElement("div", { className: "px-4 md:px-6 pb-6 flex flex-col gap-3 md:max-w-2xl md:mx-auto" },
        !heute && (React.createElement("div", { className: "pl-card rounded p-5 text-center" },
            React.createElement("p", { className: "text-sm pl-muted leading-relaxed" }, "Die Verse konnten nicht geladen werden. Die Datei „verse.js\" muss im selben Ordner wie „app.js\" liegen."))),
        heute && (React.createElement("button", { onClick: onOeffnen, className: "pl-card rounded p-5 text-left flex flex-col gap-2", style: { borderLeft: `3px solid ${satt(BIBEL_FARBE)}` } },
            React.createElement("span", { className: "mono text-xs uppercase tracking-widest", style: { color: c } }, "Vers des Tages"),
            React.createElement("span", { className: "text-base leading-relaxed" }, heute.text),
            React.createElement("span", { className: "mono text-xs", style: { color: c } }, heute.stelle))),
        frueher.length > 0 && (React.createElement("div", { className: "mono text-xs pl-muted uppercase tracking-widest pt-4" },
            "Gelesen · ",
            frueher.length + (heute ? 1 : 0),
            frueher.length + (heute ? 1 : 0) === 1 ? " Vers" : " Verse")),
        frueher.map((g) => (React.createElement("div", { key: g.datum, className: "pl-card rounded p-4 flex flex-col gap-1.5" },
            React.createElement("span", { className: "mono text-xs pl-muted" }, datumLang(g.datum)),
            React.createElement("span", { className: "text-sm leading-relaxed" }, g.text),
            React.createElement("span", { className: "mono text-xs", style: { color: c } },
                "Sprüche ",
                g.kap,
                ",",
                g.vers)))),
        heute && frueher.length === 0 && (React.createElement("p", { className: "mono text-xs pl-muted py-2 text-center leading-relaxed" }, "Ab morgen sammeln sich die Verse hier - jeden Tag einer, aus dem Buch der Sprüche."))));
}
/* ════════════════ Rezepte ════════════════ */
function RecipeList({ recipes, filter, query, onFilter, onQuery, onAdd, onOpen, onKi, onEinfuegen }) {
    const suche = query.trim().toLowerCase();
    const gefiltert = recipes.filter((r) => {
        if (filter !== "alle" && r.cat !== filter)
            return false;
        if (!suche)
            return true;
        /* Auch in den Zutaten suchen - "was kann ich mit Kichererbsen machen?" */
        const zutaten = (r.ingredients || []).map((z) => z.name).join(" ");
        return (r.title + " " + zutaten).toLowerCase().includes(suche);
    });
    /* Nur Kategorien anbieten, in denen wirklich etwas liegt */
    const belegt = RECIPE_CAT_KEYS.filter((k) => recipes.some((r) => r.cat === k));
    return (React.createElement("div", { className: "px-4 md:px-6 pb-6 flex flex-col gap-3 md:max-w-2xl md:mx-auto" },
        React.createElement("div", { className: "flex items-center gap-2 flex-wrap" },
            React.createElement("input", { value: query, onChange: (e) => onQuery(e.target.value), placeholder: "Suchen", "aria-label": "Rezept oder Zutat suchen", className: "pl-input px-3 py-2 rounded text-sm flex-1", style: { minWidth: 84 } }),
            React.createElement("button", { onClick: onAdd, className: "pl-btn px-3 py-2 rounded flex items-center gap-1.5 mono text-xs shrink-0" },
                React.createElement(Plus, { size: 13 }),
                "Neu"),
            onEinfuegen && React.createElement("button", { onClick: onEinfuegen, className: "pl-btn px-3 py-2 rounded mono text-xs shrink-0", title: "Rezept aus der Zwischenablage übernehmen" }, "Einfügen"),
            onKi && React.createElement("button", { onClick: onKi, className: "pl-btn px-3 py-2 rounded mono text-xs shrink-0", title: "Rezept von Claude erzeugen lassen" }, "Claude")),
        belegt.length > 0 && (React.createElement("div", { className: "flex flex-wrap gap-1.5" }, [["alle", "alle"], ...belegt.map((k) => [k, RECIPE_CATS[k].label])].map(([k, lbl]) => {
            const an = filter === k;
            const farbe = k === "alle" ? "var(--ink)" : satt(RECIPE_CATS[k].color);
            return (React.createElement("button", { key: k, onClick: () => onFilter(k), className: "px-2.5 py-1 rounded-full mono text-xs", style: {
                    background: an ? farbe : "transparent",
                    color: !an ? "var(--muted)" : k === "alle" ? "var(--card)" : "#FFF",
                    border: `1px solid ${an ? farbe : "var(--line)"}`,
                } }, lbl));
        }))),
        recipes.length === 0 && (React.createElement("div", { className: "pl-card rounded p-5 text-center" },
            React.createElement("p", { className: "text-sm pl-muted leading-relaxed" }, "Noch keine Rezepte. Über „Neu\" legst du das erste an — mit Zutaten, Schritten und Nährwerten je Portion."))),
        recipes.length > 0 && gefiltert.length === 0 && (React.createElement("p", { className: "mono text-xs pl-muted py-4 text-center" }, "Nichts gefunden.")),
        gefiltert.map((r) => {
            const k = RECIPE_CATS[r.cat] || RECIPE_CATS.hauptgericht;
            const c = lift(k.color);
            const zutaten = (r.ingredients || []).filter((z) => z.name.trim()).length;
            /* Eingetragene kcal, sonst die aus den Zutaten gerechneten */
            const eigenKcal = String(r.kcal || "").trim();
            const kcalZeile = eigenKcal || (rechneMakros(r).jePortion.kcal || "");
            return (React.createElement("button", { key: r.id, onClick: () => onOpen(r.id), className: "pl-card rounded p-3 text-left flex items-center gap-3" },
                React.createElement("span", { className: "w-1 self-stretch rounded-full shrink-0", style: { background: satt(k.color), minHeight: 34 } }),
                React.createElement("span", { className: "flex-1 min-w-0" },
                    React.createElement("span", { className: "text-sm font-medium block truncate" }, r.title || "Ohne Titel"),
                    React.createElement("span", { className: "mono text-xs pl-muted" },
                        k.label,
                        zutaten ? ` · ${zutaten} ${zutaten === 1 ? "Zutat" : "Zutaten"}` : "",
                        r.timeMin ? ` · ${durLabel(Number(r.timeMin))}` : "",
                        kcalZeile ? ` · ${kcalZeile} kcal` : "")),
                React.createElement(ChevronRight, { size: 16, style: { color: c, flexShrink: 0 } })));
        })));
}
/* Rezept lesen. Der Portions-Zähler rechnet nur die Anzeige um und
   verändert das Rezept nicht. */
function RecipeView({ recipe, onClose, onEdit }) {
    const basis = Math.max(1, Number(recipe.portions) || 1);
    const [ziel, setZiel] = useState(basis);
    const faktor = ziel / basis;
    /* Eingetragene Werte haben Vorrang, sonst aus den Zutaten gerechnet */
    const makros = useMemo(() => rechneMakros(recipe), [recipe]);
    const wert = (feld) => {
        const eigen = String(recipe[feld] || "").trim();
        if (eigen)
            return { zahl: Number(eigen), eigen: true };
        const z = makros.jePortion[feld];
        return z > 0 ? { zahl: z, eigen: false } : null;
    };
    const kcalWert = wert("kcal");
    /* Woher die Zahlen kommen. Eine Schätzung soll nicht wie eine Messung
       aussehen — und eine Mischung nicht wie reine Handarbeit. */
    const alleWerte = ["kcal", "kh", "protein", "fett"].map(wert).filter(Boolean);
    const gerechnet = alleWerte.filter((v) => !v.eigen).length;
    const herkunft = gerechnet === 0 ? ""
        : gerechnet === alleWerte.length ? " (aus Zutaten)"
            : " (teils aus Zutaten)";
    const k = RECIPE_CATS[recipe.cat] || RECIPE_CATS.hauptgericht;
    const c = lift(k.color);
    const zutaten = (recipe.ingredients || []).filter((z) => z.name.trim());
    const schritte = (recipe.steps || []).filter((s) => s.trim());
    useEffect(() => {
        const prev = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => { document.body.style.overflow = prev; };
    }, []);
    return (React.createElement("div", { className: "fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-6", style: { background: "var(--schleier)" }, onClick: onClose },
        React.createElement("div", { className: "pl-sheet pl-scroll overscroll-contain w-full md:max-w-md rounded-t-lg md:rounded-lg overflow-y-auto", style: { maxHeight: "88vh" }, onClick: (e) => e.stopPropagation() },
            React.createElement("div", { style: { background: blockTon(k.color).fertig }, className: "px-5 pt-4 pb-4" },
                React.createElement("div", { className: "flex items-start justify-between gap-3" },
                    React.createElement("div", { className: "min-w-0" },
                        React.createElement("div", { className: "mono text-xs uppercase tracking-widest", style: { color: lift(k.color) } }, k.label),
                        React.createElement("h2", { className: "text-2xl font-semibold leading-tight mt-0.5 break-words" }, recipe.title || "Ohne Titel")),
                    React.createElement("button", { onClick: onClose, className: "pl-muted shrink-0 p-1", "aria-label": "Schließen" },
                        React.createElement(X, { size: 20 }))),
                React.createElement("div", { className: "mono text-xs pl-muted mt-2" },
                    recipe.timeMin ? durLabel(Number(recipe.timeMin)) : "ohne Zeitangabe",
                    ["kcal", "kh", "protein", "fett"].map((f) => {
                        const v = wert(f);
                        if (!v)
                            return "";
                        const lbl = f === "kcal" ? "kcal" : f === "kh" ? "g KH" : f === "protein" ? "g Eiweiß" : "g Fett";
                        return ` · ${v.zahl} ${lbl}`;
                    }).join(""),
                    alleWerte.length ? " je Portion" : "",
                    herkunft)),
            React.createElement("div", { className: "p-4 flex flex-col gap-4" },
                React.createElement("div", null,
                    React.createElement("div", { className: "mono text-xs pl-muted mb-1" }, "Für wie viele Portionen?"),
                    React.createElement("div", { className: "flex items-center gap-3" },
                        React.createElement("div", { className: "flex items-center" },
                            React.createElement("button", { onClick: () => setZiel((z) => Math.max(1, z - 1)), className: "pl-btn px-2.5 py-2 rounded-l", "aria-label": "weniger Portionen" }, "−"),
                            React.createElement("span", { className: "mono text-lg border-t border-b flex items-center justify-center", style: { width: 76, padding: "6px 0", background: "var(--card)", borderColor: "var(--line)" } }, ziel),
                            React.createElement("button", { onClick: () => setZiel((z) => Math.min(50, z + 1)), className: "pl-btn px-2.5 py-2 rounded-r", "aria-label": "mehr Portionen" }, "+")),
                        ziel !== basis && (React.createElement("button", { onClick: () => setZiel(basis), className: "pl-btn px-2.5 py-1.5 rounded mono text-xs" }, "zurück auf " + basis)))),
                zutaten.length > 0 && (React.createElement("div", null,
                    React.createElement("div", { className: "mono text-xs pl-muted mb-1" }, "Zutaten"),
                    React.createElement("ul", { className: "divide-y" }, zutaten.map((z) => {
                        const menge = Number(String(z.amount).replace(",", "."));
                        return (React.createElement("li", { key: z.id, className: "flex items-baseline gap-2 py-1.5" },
                            React.createElement("span", { className: "mono text-sm shrink-0", style: { minWidth: 74, color: c } }, isFinite(menge) && menge > 0
                                ? mengeLabel(menge * faktor) + " " + (z.unit || "")
                                : ""),
                            React.createElement("span", { className: "text-sm flex-1 min-w-0" }, z.name)));
                    })))),
                schritte.length > 0 && (React.createElement("div", null,
                    React.createElement("div", { className: "mono text-xs pl-muted mb-1" }, "Zubereitung"),
                    React.createElement("ol", { className: "flex flex-col gap-2" }, schritte.map((s, i) => (React.createElement("li", { key: i, className: "flex gap-2.5" },
                        React.createElement("span", { className: "mono text-xs shrink-0 rounded-full flex items-center justify-center", style: { width: 20, height: 20, marginTop: 1, ...getoent(k.color, 0.14) } }, i + 1),
                        React.createElement("span", { className: "text-sm leading-snug flex-1 min-w-0 break-words" }, s))))))),
                kcalWert && ziel !== basis
                    ? React.createElement("p", { className: "mono text-xs pl-muted" }, `Gesamt bei ${ziel} ${ziel === 1 ? "Portion" : "Portionen"}: ${Math.round(kcalWert.zahl * ziel)} kcal`)
                    : null,
                makros.offen.length > 0 && !String(recipe.kcal || "").trim() && (React.createElement("p", { className: "mono text-xs", style: { color: lift("#8A4E1C") } }, `Nicht in der Nährwerttabelle: ${makros.offen.join(", ")} — die Werte sind ohne diese Zutaten gerechnet.`)),
                React.createElement("button", { onClick: onEdit, className: "pl-btn px-3 py-2.5 rounded mono text-xs" }, "Bearbeiten")))));
}
/* Rezept bearbeiten. Getippter Text bleibt bis zum Verlassen des Feldes
   im Sheet - würde jedes Zeichen gesichert, wäre der Rückgängig-Speicher
   nach einem Wort voll. Struktur-Änderungen (Zeile dazu oder weg) gehen
   sofort in den Zustand. */
function RecipeEditor({ recipe, onClose, onSave, onDelete }) {
    const [title, setTitle] = useState(recipe.title || "");
    const [kcal, setKcal] = useState(recipe.kcal || "");
    const [kh, setKh] = useState(recipe.kh || "");
    const [protein, setProtein] = useState(recipe.protein || "");
    const [fett, setFett] = useState(recipe.fett || "");
    const [zutaten, setZutaten] = useState(() => (recipe.ingredients || []).slice());
    const [schritte, setSchritte] = useState(() => (recipe.steps || []).slice());
    const [confirmDel, setConfirmDel] = useState(false);
    const portionen = Math.max(1, Number(recipe.portions) || 1);
    const zeit = Math.max(0, Number(recipe.timeMin) || 0);
    /* Aus den Zeilen im Sheet rechnen, nicht aus dem gesicherten Stand -
       so läuft die Summe beim Tippen mit */
    const makros = useMemo(() => rechneMakros({ ...recipe, ingredients: zutaten }), [recipe.portions, zutaten]);
    const sichereZutaten = (liste) => onSave({ ingredients: liste });
    const sichereSchritte = (liste) => onSave({ steps: liste });
    const setZutat = (i, feld, wert) => setZutaten((alt) => alt.map((z, j) => (j === i ? { ...z, [feld]: wert } : z)));
    const addZutat = () => setZutaten((alt) => { const neu = [...alt, { id: uid(), amount: "", unit: "g", name: "" }]; sichereZutaten(neu); return neu; });
    const delZutat = (i) => setZutaten((alt) => { const neu = alt.filter((_, j) => j !== i); sichereZutaten(neu); return neu; });
    const setSchritt = (i, wert) => setSchritte((alt) => alt.map((s, j) => (j === i ? wert : s)));
    const addSchritt = () => setSchritte((alt) => { const neu = [...alt, ""]; sichereSchritte(neu); return neu; });
    const delSchritt = (i) => setSchritte((alt) => { const neu = alt.filter((_, j) => j !== i); sichereSchritte(neu); return neu; });
    /* Beim Schließen alles festschreiben, damit nichts verloren geht */
    const commit = () => {
        onSave({ title: title.trim() || "Ohne Titel", kcal, kh, protein, fett, ingredients: zutaten, steps: schritte });
        onClose();
    };
    useEffect(() => {
        const prev = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => { document.body.style.overflow = prev; };
    }, []);
    return (React.createElement("div", { className: "fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-6", style: { background: "var(--schleier)" }, onClick: commit },
        React.createElement("div", { className: "pl-sheet pl-scroll overscroll-contain w-full md:max-w-md rounded-t-lg md:rounded-lg p-4 flex flex-col gap-3 overflow-y-auto", style: { maxHeight: "88vh" }, onClick: (e) => e.stopPropagation() },
            React.createElement("div", { className: "flex items-start justify-between gap-2" },
                React.createElement("div", { className: "mono text-xs pl-muted" }, "Rezept bearbeiten"),
                React.createElement("button", { onClick: commit, className: "pl-muted p-1", "aria-label": "Schließen" },
                    React.createElement(X, { size: 18 }))),
            React.createElement("input", { value: title, onChange: (e) => setTitle(e.target.value), onBlur: () => onSave({ title: title.trim() || "Ohne Titel" }), placeholder: "Name des Rezepts", className: "pl-input px-2 py-2 rounded text-base" }),
            React.createElement("div", null,
                React.createElement("div", { className: "mono text-xs pl-muted mb-1" }, "Kategorie"),
                React.createElement("div", { className: "flex flex-wrap gap-1.5" }, RECIPE_CAT_KEYS.map((k) => {
                    const an = recipe.cat === k;
                    return (React.createElement("button", { key: k, onClick: () => onSave({ cat: k }), className: "px-2.5 py-1 rounded-full mono text-xs", style: {
                            background: an ? satt(RECIPE_CATS[k].color) : "transparent",
                            color: an ? "#FFF" : "var(--muted)",
                            border: `1px solid ${an ? satt(RECIPE_CATS[k].color) : "var(--line)"}`,
                        } }, RECIPE_CATS[k].label));
                }))),
            React.createElement("div", { className: "flex flex-wrap items-end gap-4" },
                React.createElement("div", null,
                    React.createElement("div", { className: "mono text-xs pl-muted mb-1" }, "Portionen"),
                    React.createElement(Stepper, { value: String(portionen), onMinus: () => onSave((r) => ({ portions: Math.max(1, (Number(r.portions) || 1) - 1) })), onPlus: () => onSave((r) => ({ portions: Math.min(50, (Number(r.portions) || 1) + 1) })) })),
                React.createElement("div", { className: "flex-1 min-w-0" },
                    React.createElement("div", { className: "mono text-xs pl-muted mb-1" }, "Zeit"),
                    React.createElement(Stepper, { value: zeit ? durLabel(zeit) : "—", onMinus: () => onSave((r) => ({ timeMin: Math.max(0, (Number(r.timeMin) || 0) - 5) })), onPlus: () => onSave((r) => ({ timeMin: Math.min(600, (Number(r.timeMin) || 0) + 5) })) }))),
            React.createElement("div", null,
                React.createElement("div", { className: "mono text-xs pl-muted mb-1" }, "Je Portion — leer lassen, dann wird aus den Zutaten gerechnet"),
                React.createElement("div", { className: "flex flex-wrap items-center gap-2" },
                    [["kcal", kcal, setKcal, "kcal"], ["kh", kh, setKh, "g KH"], ["protein", protein, setProtein, "g Eiweiß"], ["fett", fett, setFett, "g Fett"]].map(([feld, wert, setzen, lbl]) => (React.createElement("span", { key: feld, className: "flex items-center gap-1" },
                        React.createElement("input", { value: wert, onChange: (e) => setzen(e.target.value.replace(/[^\d]/g, "")), onBlur: () => onSave({ [feld]: wert }), inputMode: "numeric", placeholder: String(makros.jePortion[feld]), className: "pl-input px-2 py-1.5 rounded mono text-sm", style: { width: 62 } }),
                        React.createElement("span", { className: "mono text-xs pl-muted" }, lbl))))),
                /* Was die Tabelle aus den Zutaten macht - offen dazu, was sie
                   nicht zuordnen konnte */
                makros.erkannt > 0 && (React.createElement("div", { className: "mono text-xs pl-muted mt-1.5 leading-relaxed" },
                    `aus den Zutaten: ${makros.jePortion.kcal} kcal · ${makros.jePortion.kh} g KH · ${makros.jePortion.protein} g Eiweiß · ${makros.jePortion.fett} g Fett`,
                    makros.offen.length > 0 && React.createElement("span", { style: { color: lift("#8A4E1C") } }, ` — ohne ${makros.offen.join(", ")}`))),
                makros.erkannt === 0 && (recipe.ingredients || []).some((z) => z.name && z.name.trim()) && (React.createElement("div", { className: "mono text-xs mt-1.5", style: { color: lift("#8A4E1C") } }, "Keine der Zutaten ist in der Nährwerttabelle — bitte selbst eintragen."))),
            React.createElement("div", null,
                React.createElement("div", { className: "mono text-xs pl-muted mb-1" }, "Zutaten für " + portionen + (portionen === 1 ? " Portion" : " Portionen")),
                React.createElement("div", { className: "flex flex-col gap-1.5" }, zutaten.map((z, i) => (React.createElement("div", { key: z.id || i, className: "flex items-center gap-1.5" },
                    React.createElement("input", { value: z.amount, onChange: (e) => setZutat(i, "amount", e.target.value.replace(/[^\d.,]/g, "")), onBlur: () => sichereZutaten(zutaten), inputMode: "decimal", placeholder: "Menge", className: "pl-input px-2 py-1.5 rounded mono text-sm", style: { width: 68 } }),
                    React.createElement("select", { value: z.unit || "g", onChange: (e) => { const w = e.target.value; setZutaten((alt) => { const neu = alt.map((x, j) => (j === i ? { ...x, unit: w } : x)); sichereZutaten(neu); return neu; }); }, className: "pl-input px-1 py-1.5 rounded mono text-sm", style: { width: 72 } }, UNITS.map((u) => React.createElement("option", { key: u, value: u }, u))),
                    React.createElement("input", { value: z.name, onChange: (e) => setZutat(i, "name", e.target.value), onBlur: () => sichereZutaten(zutaten), placeholder: "Zutat", className: "pl-input px-2 py-1.5 rounded text-sm flex-1" }),
                    React.createElement("button", { onClick: () => delZutat(i), className: "pl-muted p-1 shrink-0", "aria-label": "Zutat entfernen" },
                        React.createElement(X, { size: 14 })))))),
                React.createElement("button", { onClick: addZutat, className: "pl-btn px-2.5 py-1.5 rounded mono text-xs mt-1.5 flex items-center gap-1.5" },
                    React.createElement(Plus, { size: 12 }),
                    "Zutat")),
            React.createElement("div", null,
                React.createElement("div", { className: "mono text-xs pl-muted mb-1" }, "Zubereitung"),
                React.createElement("div", { className: "flex flex-col gap-1.5" }, schritte.map((s, i) => (React.createElement("div", { key: i, className: "flex items-start gap-1.5" },
                    React.createElement("span", { className: "mono text-xs pl-muted shrink-0", style: { paddingTop: 8, width: 16 } }, i + 1),
                    React.createElement("textarea", { value: s, onChange: (e) => setSchritt(i, e.target.value), onBlur: () => sichereSchritte(schritte), placeholder: "Was ist zu tun?", rows: 2, className: "pl-input px-2 py-1.5 rounded text-sm flex-1", style: { resize: "vertical" } }),
                    React.createElement("button", { onClick: () => delSchritt(i), className: "pl-muted p-1 shrink-0", "aria-label": "Schritt entfernen", style: { marginTop: 4 } },
                        React.createElement(X, { size: 14 })))))),
                React.createElement("button", { onClick: addSchritt, className: "pl-btn px-2.5 py-1.5 rounded mono text-xs mt-1.5 flex items-center gap-1.5" },
                    React.createElement(Plus, { size: 12 }),
                    "Schritt")),
            React.createElement("div", { className: "flex items-center gap-2 pt-1" },
                React.createElement("button", { onClick: () => (confirmDel ? onDelete() : setConfirmDel(true)), className: "pl-btn px-3 py-2 rounded flex items-center gap-1.5 mono text-xs", style: confirmDel
                        ? { background: satt("#A03A5E"), color: "#FFF", borderColor: satt("#A03A5E") }
                        : { color: lift("#A03A5E"), borderColor: hexA(lift("#A03A5E"), .5) } },
                    React.createElement(Trash2, { size: 13 }),
                    confirmDel ? "sicher?" : "Löschen"),
                React.createElement("button", { onClick: commit, className: "px-4 py-2 rounded mono text-xs ml-auto", style: { background: "var(--ink)", color: "var(--card)" } }, "Fertig")))));
}
/* Termine, die sich zeitlich überschneiden, nebeneinander legen. Vorher
   lagen sie exakt übereinander und der hintere war schlicht unsichtbar -
   mit eingebundenem Stundenplan passiert das ständig. */
function spaltenLegen(blocks) {
    const sortiert = blocks.slice().sort((a, b) => (a.start - b.start) || (b.dur - a.dur));
    const gelegt = [];
    let gruppe = [];
    const gruppeSchliessen = () => {
        const breite = gruppe.reduce((m, g) => Math.max(m, g.spalte + 1), 1);
        for (const g of gruppe)
            g.spalten = breite;
        gruppe = [];
    };
    for (const b of sortiert) {
        /* Fängt der Termin an, wenn alle laufenden vorbei sind, beginnt
           eine neue Gruppe - die vorige darf ihre Breite festlegen */
        if (gruppe.length && gruppe.every((g) => g.ende <= b.start))
            gruppeSchliessen();
        const belegt = gruppe.filter((g) => g.ende > b.start).map((g) => g.spalte);
        let spalte = 0;
        while (belegt.indexOf(spalte) > -1)
            spalte++;
        const eintrag = { block: b, spalte: spalte, spalten: 1, ende: b.start + b.dur };
        gruppe.push(eintrag);
        gelegt.push(eintrag);
    }
    if (gruppe.length)
        gruppeSchliessen();
    return gelegt;
}
/* Sichtfenster des Rasters: 7 bis 22 Uhr, erweitert um alles, was davor
   oder danach liegt. Leere Randstunden kosten nur Scrollweg. */
/* Welche Tage der Woche das Raster zeigt.

   Das Fenster bleibt IN der angezeigten Woche. Vorher lief es vom
   gewählten Tag einfach weiter: Am Freitag stand der Tagesstreifen auf
   Mo-So und das Raster darunter auf Fr-Di - zwei verschiedene Wochen
   gleichzeitig, und die Pfeile schoben die eine, nicht die andere.
   Reicht das Fenster über den Sonntag hinaus, rutscht es zurück, bis
   es hineinpasst; der gewählte Tag bleibt dabei immer darin. */
/* Wie viele Tage nebeneinander Platz haben. Am Handy drei: Bei 375
   Pixeln Breite blieben für eine von fünf Spalten 62 Pixel - zwei
   überschneidende Termine also 27, und jeder Titel endete nach vier
   Buchstaben. Drei Tage geben gut 100 Pixel je Spalte. */
function spaltenFuerBreite(breite) {
    const w = Number(breite) || 0;
    return w >= 900 ? 7 : w >= 600 ? 5 : 3;
}
function tagesFenster(days, cols, selectedDay) {
    if (cols >= days.length)
        return days;
    const idx = Math.max(0, days.findIndex((d) => dayKey(d) === selectedDay));
    const start = Math.min(idx, Math.max(0, days.length - cols));
    return days.slice(start, start + cols);
}

/* ════════════════ Bergkamm ════════════════
   Jeder Tag ist ein Berg. Das ist die alte Lastanzeige in einer Form,
   die man ohne Hinsehen versteht: Wo es hoch ist, ist es voll, und wo
   es flach ist, passt noch etwas hin. Heute steht ein roter Punkt am
   Hang und steigt mit jedem erledigten Termin ein Stück höher. */
const TAGE_LANG = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"];
const MONATE = ["Jänner", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
const MONATE_KURZ = ["Jän.", "Feb.", "März", "April", "Mai", "Juni", "Juli", "Aug.", "Sep.", "Okt.", "Nov.", "Dez."];
const ZAHLWORT = ["null", "eins", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun", "zehn", "elf", "zwölf"];
const zahlwort = (n) => ZAHLWORT[n] || String(n);
const wochentagIdx = (d) => (d.getDay() + 6) % 7;
/* "11.–17. Jänner" - der Monat nur zweimal, wenn es zwei sind */
function wochenSpanne(montag) {
    const s = addDays(montag, 6);
    return montag.getMonth() === s.getMonth()
        ? `${montag.getDate()}.–${s.getDate()}. ${MONATE[s.getMonth()]}`
        : `${montag.getDate()}. ${MONATE_KURZ[montag.getMonth()]} – ${s.getDate()}. ${MONATE_KURZ[s.getMonth()]}`;
}
/* 435 -> "7:15 Std.", 45 -> "45 Min." */
function stundenText(min) {
    const h = Math.floor(min / 60), m = Math.round(min % 60);
    return h === 0 ? m + " Min." : h + (m ? ":" + pad(m) : "") + " Std.";
}
const zeitKurz = (min) => Math.floor(min / 60) + ":" + pad(min % 60);

/* Was an einem Tag wirklich gegangen wird.

   Ganztägiges hat keine Höhe, Ausgefallenes und Verschobenes wird nicht
   gegangen. Überschneiden sich zwei Termine, zählt die Zeit einmal: Der
   Tag wird davon nicht länger.

   jetztMin ist die Uhrzeit in Minuten; für vergangene Tage 1440, für
   kommende -1. */
const LEERER_TAG = { minuten: 0, anteil: 0, stationen: 0, ausgelassen: 0, offen: 0, ungehakt: 0, laufend: null };
function tagesLauf(blocks, jetztMin) {
    const mitZeit = blocks.filter((b) => !b.allDay && b.dur > 0);
    const weg = mitZeit.filter((b) => b.status !== "skipped" && b.status !== "moved")
        .sort((a, b) => a.start - b.start);
    let minuten = 0, bis = -1, summe = 0, geschafft = 0, offen = 0, ungehakt = 0, laufend = null;
    for (const b of weg) {
        const ende = b.start + b.dur;
        minuten += Math.max(0, ende - Math.max(bis, b.start));
        bis = Math.max(bis, ende);
        summe += b.dur;
        /* Termine aus Google lassen sich hier nicht abhaken - vorbei
           heißt bei ihnen gegangen, sonst käme man an Unitagen nie oben
           an. */
        if (b.status === "done" || (b.external && ende <= jetztMin))
            geschafft += b.dur;
        else if (ende <= jetztMin)
            ungehakt++;
        else {
            offen++;
            if (b.start <= jetztMin)
                laufend = b;
        }
    }
    return {
        minuten: minuten, anteil: summe ? geschafft / summe : 0, stationen: weg.length,
        ausgelassen: mitZeit.length - weg.length, offen: offen, ungehakt: ungehakt, laufend: laufend,
    };
}
/* Der vollste Tag der Woche ist der höchste Berg, die übrigen stehen im
   Verhältnis dazu. Unter vier Stunden wird nicht weiter gestreckt: Sonst
   wäre in einer ruhigen Woche ein einzelner Kaffee schon der Gipfel. */
const BERG_HOCH = 30;
function bergHoehe(minuten, hoechste) {
    if (!minuten)
        return 3;
    const teil = Math.min(1, minuten / Math.max(240, hoechste || 0));
    return Math.round((5 + (BERG_HOCH - 5) * Math.pow(teil, 1.2)) * 10) / 10;
}
/* Der eine Satz über dem Kamm. In der Woche sagt er, wo noch Luft ist,
   sonst, was heute noch kommt. Länger als SATZ_MAX passt er am Handy
   nicht in eine Zeile. */
const SATZ_MAX = 27;
function bergSatz({ laeufe, days, visibleDays, todayKey, selectedDay }) {
    const keys = days.map(dayKey);
    const l = (k) => (laeufe && laeufe[k]) || LEERER_TAG;
    const name = (k, kurz) => (kurz ? DAY_NAMES : TAGE_LANG)[keys.indexOf(k)] || "";
    if (visibleDays.length >= 7) {
        if (keys[6] < todayKey) {
            const z = keys.reduce((s, k) => {
                const t = l(k);
                return { alle: s.alle + t.stationen + t.ausgelassen, da: s.da + t.stationen - t.ungehakt };
            }, { alle: 0, da: 0 });
            return z.alle ? `${z.da} von ${z.alle} geschafft.` : "Eine flache Woche.";
        }
        const kommend = keys.filter((k) => k > todayKey);
        if (kommend.length) {
            const hoechste = Math.max.apply(null, keys.map((k) => l(k).minuten));
            if (!hoechste)
                return "Noch alles flach.";
            const flach = kommend.filter((k) => l(k).minuten <= hoechste * 0.6)
                .sort((a, b) => l(a).minuten - l(b).minuten || (a < b ? -1 : 1))
                .slice(0, 2).sort();
            if (!flach.length)
                return "Steil bis " + name(kommend[kommend.length - 1]) + ".";
            const satz = "Flach: " + flach.map((k) => name(k)).join(" und ") + ".";
            return satz.length <= SATZ_MAX ? satz : "Flach: " + flach.map((k) => name(k, true)).join(" und ") + ".";
        }
    }
    const k = visibleDays.some((d) => dayKey(d) === todayKey) ? todayKey : selectedDay;
    const t = l(k);
    if (k !== todayKey) {
        if (!t.minuten)
            return name(k) + (k < todayKey ? " war flach." : " ist noch flach.");
        return name(k) + ": " + stundenText(t.minuten);
    }
    if (t.laufend) {
        const satz = "Im Anstieg: " + (t.laufend.title || "Termin") + ".";
        return satz.length <= SATZ_MAX ? satz : "Im Anstieg bis " + zeitKurz(t.laufend.start + t.laufend.dur) + ".";
    }
    if (t.offen)
        return t.offen === 1 ? "Noch ein Anstieg heute." : `Noch ${zahlwort(t.offen)} Anstiege heute.`;
    if (t.ungehakt)
        return `Noch ${zahlwort(t.ungehakt)} abhaken.`;
    return t.stationen ? "Gipfel erreicht." : "Heute ist alles flach.";
}
/* Geht sich das aus? Sagt, was im Weg steht, bis wann, und ab wann es
   stattdessen ginge (danach). */
function gehtSichAus(blocks, start, dur, ohneId) {
    const belegt = blocks.filter((b) => !b.allDay && b.id !== ohneId && b.status !== "skipped" && b.status !== "moved");
    const imWeg = (t) => belegt.filter((b) => t < b.start + b.dur && t + dur > b.start)
        .sort((a, b) => (b.start + b.dur) - (a.start + a.dur))[0] || null;
    const wer = imWeg(start);
    if (!wer)
        return { frei: true, wer: null, bis: null, danach: null };
    const bis = wer.start + wer.dur;
    let t = bis;
    for (let naechster = wer; naechster; naechster = imWeg(t))
        t = Math.max(t, Math.ceil((naechster.start + naechster.dur) / SLOT) * SLOT);
    return { frei: false, wer: wer, bis: bis, danach: t + dur <= DAY_END * 60 ? t : null };
}

/* Sieben Berge, für jeden Wochentag einer - der Montag sieht immer aus
   wie der Montag. Angaben in Hundertsteln der Spalte und der Höhe:
   Gipfel, dann je zwei Schultern links und rechts. Der Fuß liegt immer
   in den unteren Ecken, dadurch schließen sie nahtlos aneinander an. */
const BERG_FORMEN = [
    [48, 24, 40, 31, 48, 67, 44, 73, 36],
    [53, 25, 48, 32, 56, 68, 52, 74, 44],
    [46, 21, 46, 28, 52, 62, 40, 69, 47],
    [55, 27, 37, 35, 45, 71, 47, 78, 39],
    [44, 18, 50, 25, 56, 60, 38, 66, 29],
    [52, 26, 45, 34, 52, 69, 56, 77, 48],
    [49, 22, 41, 30, 50, 66, 46, 74, 53],
];
const bergForm = (i) => BERG_FORMEN[((i % 7) + 7) % 7];
/* Wo der Punkt am Hang steht: 0 am Einstieg, 1 am Gipfel. Die Marken
   dazwischen folgen der Länge des Weges, nicht der Höhe - auf dem Absatz
   zwischen den Schultern geht es eben kurz flach dahin. */
function bergPunkt(i, anteil) {
    const f = bergForm(i);
    const weg = [[6, 86], [f[1], f[2]], [f[3], f[4]], [f[0], 0]], marken = [0, 0.5, 0.63, 1];
    const t = Math.max(0, Math.min(1, anteil || 0));
    let n = 0;
    while (n < 2 && t > marken[n + 1])
        n++;
    const s = (t - marken[n]) / (marken[n + 1] - marken[n]);
    return [weg[n][0] + (weg[n + 1][0] - weg[n][0]) * s, weg[n][1] + (weg[n + 1][1] - weg[n][1]) * s];
}
/* Ein Berg, gezeichnet in ein Kästchen von 100 mal 100 und dann auf
   Breite und Höhe gezogen. Es sind nur gerade Kanten, die vertragen das;
   und weil allein die Höhe des Kästchens zählt, wächst der Berg mit
   einem gewöhnlichen Übergang. */
function Berg({ form, hoehe, vorn, children }) {
    const f = bergForm(form);
    return (React.createElement("span", { className: vorn ? "pl-berg" : undefined, style: { height: hoehe }, "aria-hidden": "true" },
        React.createElement("svg", { viewBox: "0 0 100 100", preserveAspectRatio: "none" },
            React.createElement("path", {
                d: `M0 100L${f[1]} ${f[2]}L${f[3]} ${f[4]}L${f[0]} 0L${f[5]} ${f[6]}L${f[7]} ${f[8]}L100 100V104H0Z`,
                fill: vorn ? "var(--card)" : "currentColor",
            }),
            /* Schattenseite */
            vorn && React.createElement("path", {
                d: `M${f[0]} 0L${f[5]} ${f[6]}L${f[7]} ${f[8]}L100 100L${f[0] + 24} 110L${f[0] + 13} 72L${f[0] + 2} 50Z`,
                fill: "var(--fels)",
            })),
        children));
}
/* Die hintere Kette: reine Landschaft, immer dieselbe. Ein Stück von 392
   Pixeln, oft genug wiederholt, dass es auch über einen sehr breiten
   Schirm reicht. */
const KETTE_BREIT = 392;
function ketteZeichnen(taeler, gipfel, hoch, mal) {
    let p = `M-8 ${hoch}V${taeler[0]}`;
    for (let w = 0; w < mal; w++)
        for (let i = 0; i < 7; i++)
            p += `L${w * KETTE_BREIT + i * 56 - 6} ${taeler[i]}L${w * KETTE_BREIT + i * 56 + 24 + (i % 3) * 3} ${gipfel[i]}`;
    return p + `V${hoch}Z`;
}
const KETTE_FERN = ketteZeichnen([27, 20, 30, 18, 27, 15, 24], [10, 5, 15, 3, 11, 1, 12], 36, 9);
const KETTE_NAH = ketteZeichnen([17, 15, 18, 14, 17, 13, 16], [8, 4, 11, 9, 2, 10, 6], 22, 9);
function Kette({ pfad, hoch, farbe }) {
    return (React.createElement("svg", { width: KETTE_BREIT * 9, height: hoch, viewBox: `0 0 ${KETTE_BREIT * 9} ${hoch}`, "aria-hidden": "true" },
        React.createElement("path", { d: pfad, fill: farbe || "currentColor" })));
}
/* Übergang vom Himmel zum Schnee in den Bereichen ohne Raster */
function Horizont() {
    return (React.createElement("div", { className: "pl-himmel pl-horizont", style: { paddingTop: 0 }, "aria-hidden": "true" },
        React.createElement(Kette, { pfad: KETTE_FERN, hoch: 36 }),
        React.createElement(Kette, { pfad: KETTE_NAH, hoch: 22, farbe: "var(--paper)" })));
}
/* Die Kopfzeile des Rasters: Berge und Tagesnamen.

   Zeigt das Raster nicht die ganze Woche, stehen dahinter die sieben
   Tage als hintere Kette - antippen holt einen Tag nach vorne. Das war
   vorher ein eigener Streifen mit Balken; jetzt ist es dieselbe
   Auskunft im selben Bild. */
function Kammkopf({ woche, visibleDays, tpl, eng, todayKey, selectedDay, onSelectDay, laeufe }) {
    const l = (d) => (laeufe && laeufe[dayKey(d)]) || LEERER_TAG;
    const hoechste = Math.max.apply(null, woche.map((d) => l(d).minuten));
    const kette = visibleDays.length < 7;
    const vorne = visibleDays.map(dayKey);
    const heuteVorn = vorne.indexOf(todayKey) > -1;
    const kurz = (d) => DAY_NAMES[wochentagIdx(d)] + " " + d.getDate();
    const lang = (d) => TAGE_LANG[wochentagIdx(d)] + ", " + d.getDate() + ". " + MONATE[d.getMonth()]
        + (l(d).minuten ? ", " + stundenText(l(d).minuten) + " geplant" : ", nichts geplant");
    const punkt = (d, fern) => {
        const i = wochentagIdx(d), t = l(d);
        const ort = t.minuten ? bergPunkt(fern ? i + 3 : i, t.anteil) : [bergForm(fern ? i + 3 : i)[0], 0];
        return React.createElement("span", {
            className: "pl-wanderer" + (eng || fern ? " klein" : "") + (fern ? " fern" : ""),
            style: { left: ort[0] + "%", top: ort[1] + "%" },
        });
    };
    return (React.createElement("div", { className: "pl-tagkopf", style: { "--weg": kette ? "32px" : "8px" } },
        kette
            ? React.createElement("div", { className: "pl-fernberge", "aria-hidden": "true" }, woche.map((d) => {
                const k = dayKey(d);
                return (React.createElement(Berg, { key: k, form: wochentagIdx(d) + 3, hoehe: bergHoehe(l(d).minuten, hoechste) * 0.8 },
                    k === todayKey && !heuteVorn && punkt(d, true)));
            }))
            : React.createElement("div", { className: "pl-fernkamm" }, React.createElement(Kette, { pfad: KETTE_FERN, hoch: 36 })),
        kette && React.createElement("div", { className: "pl-kette" }, woche.map((d) => {
            const k = dayKey(d);
            return (React.createElement("button", {
                key: k, onClick: () => onSelectDay && onSelectDay(k),
                className: "pl-kettentag mono" + (vorne.indexOf(k) > -1 ? " vorn" : ""),
                "aria-pressed": k === selectedDay, "aria-label": lang(d),
            }, kurz(d)));
        })),
        React.createElement("div", { className: "pl-gipfelzeile", style: { gridTemplateColumns: tpl } },
            React.createElement("span", null),
            visibleDays.map((d) => {
                const k = dayKey(d), heute = k === todayKey;
                return (React.createElement("button", {
                    key: k, className: "pl-gipfel", onClick: onSelectDay ? () => onSelectDay(k) : undefined,
                    "aria-label": lang(d), "aria-pressed": k === selectedDay,
                },
                    React.createElement(Berg, { form: wochentagIdx(d), hoehe: bergHoehe(l(d).minuten, hoechste), vorn: true },
                        heute && punkt(d, false)),
                    /* Unterstrichen nur, wenn nicht ohnehin heute gewählt
                       ist - sonst stünde immer irgendwo ein Strich */
                    React.createElement("span", { className: "pl-tagname mono" + (heute ? " heute" : "")
                            + (k === selectedDay && !heute && !kette ? " gewaehlt" : "") + (eng ? " eng" : "") }, kurz(d))));
            }))));
}
/* Die Wegmarke an der Zeitachse. Rot-weiß-rot, wie am Baum am Wegrand:
   Hier geht es gerade lang. */
function Wegmarke({ breit = 26 }) {
    return (React.createElement("svg", { width: breit, height: breit * 17 / 26, viewBox: "0 0 26 17", "aria-hidden": "true", style: { display: "block" } },
        React.createElement("rect", { width: 26, height: 17, rx: 1, fill: "#FFFFFF" }),
        React.createElement("path", { d: "M0 0H26V5.6H0ZM0 11.4H26V17H0Z", fill: "var(--akzent)" })));
}
/* Oben gewesen: das Fähnchen an erledigten Terminen */
function Faehnchen({ klein }) {
    return (React.createElement("svg", { width: klein ? 10.4 : 13, height: klein ? 12.8 : 16, viewBox: "0 0 13 16", "aria-hidden": "true", style: { display: "block" } },
        React.createElement("path", { d: "M2 15.2V1.2", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round" }),
        React.createElement("path", { d: "M2.8 1.4L12.4 4.8L2.8 8.4Z", fill: "currentColor" })));
}
/* ── Kopf der Woche ─────────────────────────────────────────
   Welche Woche, was ist los, welche Ansicht. Ein Aufbau für alle
   Schirme; wo was steht, entscheidet das Stylesheet. */
function Wochenkopf({ weekStart, satz, cols, zoom, schmal, beschaeftigt, onWoche, onHeute, onCols, onZoom, onTermin, onHolen, onSichern, children }) {
    const hier = dayKey(weekStart) === dayKey(mondayOf(new Date()));
    return (React.createElement("header", { className: "pl-himmel pl-kopf", style: { paddingTop: 0 } },
        React.createElement("div", { className: "pl-kopf-nav" },
            React.createElement("button", { onClick: () => onWoche(-7), className: "pl-wolke", "aria-label": "Woche zur\u00FCck" },
                React.createElement(ChevronLeft, { size: 21 })),
            React.createElement("span", { className: "pl-spanne mono" },
                React.createElement("b", null, "KW " + isoWeek(weekStart)),
                React.createElement("span", { className: "truncate" }, wochenSpanne(weekStart))),
            React.createElement("button", { onClick: () => onWoche(7), className: "pl-wolke", "aria-label": "Woche vor" },
                React.createElement(ChevronRight, { size: 21 })),
            /* Der Weg zurück in die laufende Woche. Früher war das der
               Heute-Tab; ohne ihn müsste man sich Pfeil für Pfeil
               zurückklicken. Steht nur da, wenn man wirklich woanders ist. */
            !hier && React.createElement("button", { onClick: onHeute, className: "pl-wolke" }, "Heute")),
        React.createElement("button", { onClick: onTermin, className: "pl-plus", "aria-label": "Termin eintragen", title: "Termin eintragen" },
            React.createElement(Plus, { size: 21 }),
            React.createElement("span", { className: "pl-nur-breit" }, "Termin")),
        React.createElement("div", { className: "pl-satz", title: satz }, satz),
        React.createElement("div", { className: "pl-wahl", role: "group", "aria-label": "Ansicht" },
            [[1, "Tag"], schmal ? [3, "3 Tage"] : [5, "5 Tage"], [7, "Woche"]].map(([k, lbl]) => React.createElement("button", {
                key: k, onClick: () => onCols(k), "aria-pressed": cols === k,
            }, React.createElement("span", null, lbl)))),
        /* Was man seltener braucht, steht leise daneben */
        React.createElement("div", { className: "pl-kopf-werk" },
            React.createElement("button", {
                onClick: onZoom, className: "pl-wolke",
                "aria-label": "Höhe des Rasters umschalten, jetzt " + (zoom === "klein" ? "eng" : zoom === "gross" ? "groß" : "normal"),
                title: "Höhe des Rasters umschalten",
            },
                React.createElement(Hoehe, { size: 18 }),
                React.createElement("span", { className: "pl-nur-breit" }, zoom === "klein" ? "eng" : zoom === "gross" ? "groß" : "normal")),
            React.createElement("button", { onClick: onHolen, disabled: beschaeftigt, className: "pl-wolke", "aria-label": "Termine aus dem Google-Kalender holen", title: "Termine aus dem Google-Kalender holen" },
                React.createElement(Calendar, { size: 18 }),
                React.createElement("span", { className: "pl-nur-breit" }, "Kalender")),
            React.createElement("button", { onClick: onSichern, disabled: beschaeftigt, className: "pl-wolke", "aria-label": "Diese Woche in den Google-Kalender schreiben", title: "Diese Woche in den Google-Kalender schreiben" },
                React.createElement(UploadCloud, { size: 19 }),
                React.createElement("span", { className: "pl-nur-breit" }, "sichern"))),
        children));
}

function sichtFenster(visibleDays, blocksFor) {
    let von = 7, bis = 22;
    for (const d of visibleDays) {
        for (const b of blocksFor(dayKey(d))) {
            if (b.allDay)
                continue;
            von = Math.min(von, Math.floor(b.start / 60));
            bis = Math.max(bis, Math.ceil((b.start + b.dur) / 60));
        }
    }
    von = Math.max(0, von);
    return [von, Math.min(24, Math.max(bis, von + 6))];
}
/* ── Maßstab nach Platz ─────────────────────────────────────
   Unter 0,55 px je Minute (33 px je Stunde) sehen eine Viertel- und
   eine halbe Stunde gleich aus - genau daran scheiterte der früher
   gequetschte "ganzer Tag auf einen Blick". Darum ist das die
   Untergrenze: passt der Tag darunter nicht mehr, scrollt er lieber.
   Nach oben hin wird aus einer leeren Stunde irgendwann Landschaft,
   deshalb auch eine Obergrenze. */
const PPM_MIN = 0.55;
const PPM_MAX = 1.8;
function passenderMassstab(platz, totalMin) {
    if (!platz || !totalMin)
        return 0.9;
    /* Abgerundet: bei einem halben Pixel Überhang erschiene sonst doch
       wieder ein Balken für nichts. */
    const passt = Math.floor((platz / totalMin) * 100) / 100;
    return Math.max(PPM_MIN, Math.min(PPM_MAX, passt));
}
/* ── Suche über alles ───────────────────────────────────────
   Sieben Tabs sind zu viele, um sich zu merken, wo etwas liegt. Gesucht
   wird in allem, was Text trägt - und zusätzlich im ganzen Buch der
   Sprüche, nicht nur in den schon gelesenen Versen. Alles läuft im
   Gerät; die Datenmengen hier sind klein genug, dass sich ein Index
   nicht lohnt. */
const SUCHE_MAX = 60;
const datumKurz = (d) => (String(d || "").length === 10 ? d.slice(8, 10) + "." + d.slice(5, 7) + "." : "");
function sucheAlles(state, frage) {
    const q = String(frage || "").trim().toLowerCase();
    if (q.length < 2)
        return [];
    const treffer = [];
    const passt = (...felder) => felder.some((f) => String(f || "").toLowerCase().indexOf(q) > -1);
    const dazu = (art, titel, zusatz, ziel) => {
        if (treffer.length < SUCHE_MAX)
            treffer.push({ id: art + ":" + treffer.length, art: art, titel: titel, zusatz: zusatz, ziel: ziel });
    };
    /* Termine */
    for (const b of state.blocks || []) {
        if (!passt(b.title))
            continue;
        const kat = CATS[b.cat];
        dazu("Termin", b.title || "Ohne Titel", [datumKurz(b.day), b.allDay ? "ganztägig" : minsToLabel(b.start), kat && kat.label].filter(Boolean).join(" · "), { view: "woche", tag: b.day, block: b.id });
    }
    /* To-dos */
    for (const t of state.todos || []) {
        if (!passt(t.title))
            continue;
        const kat = CATS[t.cat];
        dazu("To-do", t.title, [t.done ? "erledigt" : "offen", kat && kat.label].filter(Boolean).join(" · "), { view: "woche", panel: "todos" });
    }
    /* Projekte */
    for (const p of state.projects || []) {
        if (!passt(p.title))
            continue;
        const kat = CATS[p.cat];
        dazu("Projekt", p.title, (kat && kat.label) || "", { view: "auswerten" });
    }
    /* Rezepte - auch in den Zutaten, das ist der halbe Zweck davon */
    for (const r of state.recipes || []) {
        const zutaten = (r.ingredients || []).map((z) => z.name).join(" ");
        if (!passt(r.title, zutaten))
            continue;
        const kat = RECIPE_CATS[r.cat];
        dazu("Rezept", r.title || "Ohne Titel", [kat && kat.label, (r.ingredients || []).length + " Zutaten"].filter(Boolean).join(" · "), { view: "rezepte", rezept: r.id });
    }
    /* Lernplan: Wochentitel und einzelne Aufgaben */
    const wochen = (state.study && state.study.weeks) || [];
    wochen.forEach((w, i) => {
        if (passt(w.title))
            dazu("Lernen", w.title, "Woche " + (w.n !== undefined ? w.n : i), { view: "lernen", woche: i });
        for (const a of w.must || []) {
            if (!passt(a.t))
                continue;
            dazu("Lernen", a.t, ["Woche " + (w.n !== undefined ? w.n : i), a.m ? durLabel(a.m) : ""].filter(Boolean).join(" · "), { view: "lernen", woche: i });
        }
    });
    /* Training: Einheiten und einzelne Übungen */
    for (const ty of (state.training && state.training.types) || []) {
        if (passt(ty.name))
            dazu("Training", ty.name, "Einheit", { view: "training" });
        for (const ue of ty.exercises || []) {
            if (!passt(ue.name, ue.note))
                continue;
            dazu("Training", ue.name, ty.name, { view: "training" });
        }
    }
    /* Schon gelesene Tagesverse */
    for (const g of (state.bibel && state.bibel.gelesen) || []) {
        if (!passt(g.text))
            continue;
        dazu("Vers", g.text, datumKurz(g.datum) + " · Sprüche " + g.kap + "," + g.vers, { view: "bibel" });
    }
    /* Das ganze Buch der Sprüche. Erst ab drei Zeichen, sonst schwemmt
       es bei "der" alles andere weg. */
    if (q.length >= 3) {
        let gefunden = 0;
        for (const v of SPRUECHE) {
            if (gefunden >= 8)
                break;
            if (String(v[2]).toLowerCase().indexOf(q) === -1)
                continue;
            gefunden++;
            dazu("Sprüche", v[2], "Sprüche " + v[0] + "," + v[1], { view: "bibel" });
        }
    }
    return treffer;
}
/* ════════════════ Suche ════════════════ */
function SearchSheet({ state, onClose, onZiel }) {
    const [frage, setFrage] = useState("");
    const treffer = useMemo(() => sucheAlles(state, frage), [state, frage]);
    useEffect(() => {
        const prev = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => { document.body.style.overflow = prev; };
    }, []);
    /* Nach Art gruppieren, Reihenfolge wie sie gefunden wurde */
    const gruppen = [];
    for (const t of treffer) {
        let g = gruppen.find((x) => x.art === t.art);
        if (!g) {
            g = { art: t.art, liste: [] };
            gruppen.push(g);
        }
        g.liste.push(t);
    }
    const zuKurz = frage.trim().length > 0 && frage.trim().length < 2;
    return (React.createElement("div", { className: "fixed inset-0 z-50 flex items-start justify-center p-0 md:p-6", style: { background: "var(--schleier)" }, onClick: onClose },
        React.createElement("div", { className: "pl-sheet pl-scroll overscroll-contain w-full md:max-w-lg rounded-b-lg md:rounded-lg p-4 flex flex-col gap-3 overflow-y-auto", style: { maxHeight: "92vh" }, onClick: (e) => e.stopPropagation() },
            React.createElement("div", { className: "flex items-center gap-2" },
                React.createElement("input", { value: frage, onChange: (e) => setFrage(e.target.value), placeholder: "Suchen — Termine, To-dos, Rezepte, Verse …", className: "pl-input px-3 py-2 rounded text-sm flex-1", autoFocus: true }),
                React.createElement("button", { onClick: onClose, className: "pl-muted p-1 shrink-0", "aria-label": "Schließen" },
                    React.createElement(X, { size: 18 }))),
            zuKurz && (React.createElement("p", { className: "mono text-xs pl-muted" }, "Mindestens zwei Zeichen.")),
            frage.trim().length >= 2 && treffer.length === 0 && (React.createElement("p", { className: "mono text-xs pl-muted py-4 text-center" }, "Nichts gefunden.")),
            gruppen.map((g) => (React.createElement("div", { key: g.art, className: "flex flex-col gap-1" },
                React.createElement("div", { className: "mono text-xs pl-muted uppercase tracking-widest pt-1" },
                    g.art,
                    " · ",
                    g.liste.length),
                g.liste.map((t) => (React.createElement("button", { key: t.id, onClick: () => onZiel(t.ziel), className: "pl-card rounded p-2.5 text-left flex flex-col gap-0.5" },
                    React.createElement("span", { className: "text-sm leading-snug" }, t.titel),
                    t.zusatz && (React.createElement("span", { className: "mono text-xs pl-muted" }, t.zusatz)))))))),
            treffer.length >= SUCHE_MAX && (React.createElement("p", { className: "mono text-xs pl-muted text-center" }, "Nur die ersten " + SUCHE_MAX + " Treffer — such genauer.")))));
}
/* ════════════════ Raster ════════════════ */
/* ── Routinen ins Raster ziehen ──────────────────────────────
   Wie lang eine gezogene Routine wird. Eine halbe Stunde ist die
   Größe, in der die meisten Gewohnheiten tatsächlich stattfinden -
   und sie lässt sich danach am Block selbst ändern. */
const ROUTINE_DAUER = 30;
/* Wohin ein Finger zeigt, in Tag und Minute.

   Die nötigen Werte hängen als data-Attribute an der Tagesspalte.
   Dadurch muss das Routinenband nichts über den inneren Aufbau des
   Rasters wissen: Es gibt einen Punkt auf dem Bildschirm ab und
   bekommt einen Tag und eine Uhrzeit zurück - auch dann, wenn das
   Raster gerade eine andere Stundenspanne zeigt. */
function rasterTreffer(x, y, doc) {
    const d = doc || (typeof document !== "undefined" ? document : null);
    const el = d && d.elementFromPoint ? d.elementFromPoint(x, y) : null;
    const spalte = el && el.closest ? el.closest("[data-rastertag]") : null;
    if (!spalte)
        return null;
    const von = Number(spalte.getAttribute("data-von"));
    const bis = Number(spalte.getAttribute("data-bis"));
    const ppm = Number(spalte.getAttribute("data-ppm"));
    if (!ppm || !isFinite(von) || !isFinite(bis))
        return null;
    const r = spalte.getBoundingClientRect();
    return {
        tag: spalte.getAttribute("data-rastertag"),
        minute: von * 60 + (y - r.top) / ppm,
        von: von, bis: bis,
    };
}
/* Die Minute, auf der ein abgelegter Block anfängt: auf die Rasterweite
   gerundet und so weit verschoben, dass er ganz in den gezeigten Tag
   passt. Am unteren Rand rutscht er also nach oben, statt abgeschnitten
   zu werden oder in die Nacht zu rutschen. */
function ablegeZeit(roheMinute, von, bis, dauer) {
    const gerundet = Math.round(roheMinute / SLOT) * SLOT;
    const spaetestens = bis * 60 - (dauer || ROUTINE_DAUER);
    return Math.max(von * 60, Math.min(spaetestens, gerundet));
}
/* true, solange die Medienabfrage zutrifft */
function useMedia(abfrage) {
    const [trifft, setTrifft] = useState(false);
    useLayoutEffect(() => {
        if (typeof window === "undefined" || !window.matchMedia)
            return;
        const mq = window.matchMedia(abfrage);
        const an = () => setTrifft(mq.matches);
        an();
        if (mq.addEventListener) {
            mq.addEventListener("change", an);
            return () => mq.removeEventListener("change", an);
        }
        mq.addListener(an);
        return () => mq.removeListener(an);
    }, [abfrage]);
    return trifft;
}
function Grid({ visibleDays, woche, laeufe, todayKey, now, blocksFor, onSlot, onBlock, onMove, gridRef, ppm: ppmRoh, maxH, selectedDay, onSelectDay, offenId, fuellen, anpassen, untenRef, untenStand }) {
    const fenster = sichtFenster(visibleDays, blocksFor);
    const von = fenster[0];
    const bis = fenster[1];
    const totalMin = (bis - von) * 60;
    const hours = Array.from({ length: bis - von + 1 }, (_, i) => von + i);
    const nowMin = now.getHours() * 60 + now.getMinutes();
    const showNow = nowMin >= von * 60 && nowMin <= bis * 60;
    const eigenerRef = useRef(null);
    const scrollRef = gridRef || eigenerRef;
    const n = visibleDays.length;
    /* Schmaler Schirm: dort gelten andere Regeln als am großen - kein
       eigenes Scrollfenster, flachere Kopfzeile. */
    const schmal = useMedia("(max-width: 1023px)");
    /* Eng wird es nur, wenn beides zusammenkommt: viele Spalten auf einem
       Schirm in Handybreite. Fünfzig Pixel je Tag heißt kleinere Schrift,
       und die Uhrzeit steht dann nur noch links am Rand. */
    const eng = useMedia("(max-width: 671px)") && n >= 5;
    const schiene = eng ? 30 : 42;
    const tpl = `${schiene}px repeat(${n},minmax(0,1fr))`;
    /* ── Wie hoch darf das Raster sein? ────────────────────────
       Gemessen, nicht geschätzt - aber nur dort, wo unter dem Raster
       nichts mehr kommt (fuellen). In der Tagesansicht stehen darunter
       noch Gewohnheiten und To-dos; die dürfen nicht aus dem Bild
       geschoben werden.

       Gerechnet wird mit dem Abstand im DOKUMENT, nicht im Fenster -
       sonst wüchse das Raster beim Scrollen weiter, machte die Seite
       länger und jagte sich selbst hinterher. */
    const [platz, setPlatz] = useState(maxH);
    /* Vor dem Zeichnen messen, nicht danach: der Maßstab hängt jetzt an
       dieser Zahl, und ein Nachmessen im nächsten Bild hieße, dass der
       Tag beim Öffnen einmal zusammenschnappt. */
    useLayoutEffect(() => {
        if (!fuellen || typeof window === "undefined")
            return;
        const messen = () => {
            if (!scrollRef.current)
                return;
            /* Nur wo To-dos und Projekte NEBEN dem Raster stehen. Darunter
               liegen sie, und ein bildschirmhohes Raster schöbe sie weg. */
            if (window.innerWidth < 1024) {
                setPlatz(maxH);
                return;
            }
            const oben = scrollRef.current.getBoundingClientRect().top + (window.scrollY || 0);
            /* Was unter dem Raster noch steht, gehört nicht dem Raster.
               Gemessen statt geschätzt: Das Routinenband ist je nach Zahl
               der Routinen eine Zeile hoch oder zwei, und ein geschätzter
               Wert hätte das Raster genau dann überstehen lassen, wenn
               eine Routine dazukommt. */
            const unten = untenRef && untenRef.current
                ? Math.round(untenRef.current.getBoundingClientRect().height)
                : 0;
            /* Was unten stehen bleibt: die schwebende Leiste plus Luft */
            setPlatz(Math.max(260, Math.round(window.innerHeight - oben - 104 - unten)));
        };
        messen();
        /* Danach noch zwei Bilder nachmessen: im ersten steht das Raster
           noch nicht an seinem Platz, wenn sich darüber gerade etwas
           geändert hat. */
        let zweiter = 0;
        const erster = window.requestAnimationFrame(() => {
            messen();
            zweiter = window.requestAnimationFrame(messen);
        });
        /* Und das Band darunter im Auge behalten, statt auf den richtigen
           Zeitpunkt zu hoffen: Seine Höhe steht erst, wenn die Knöpfe
           umgebrochen sind, und sie ändert sich wieder, sobald eine
           Routine dazukommt oder das Fenster schmaler wird. Ohne das
           blieb die Seite gelegentlich um die Höhe des Bandes zu lang. */
        let beobachter = null;
        if (untenRef && untenRef.current && typeof ResizeObserver !== "undefined") {
            beobachter = new ResizeObserver(messen);
            beobachter.observe(untenRef.current);
        }
        window.addEventListener("resize", messen);
        return () => {
            window.cancelAnimationFrame(erster);
            window.cancelAnimationFrame(zweiter);
            if (beobachter)
                beobachter.disconnect();
            window.removeEventListener("resize", messen);
        };
    }, [scrollRef, visibleDays, maxH, fuellen, von, bis, untenRef, untenStand]);
    /* ── Der Maßstab folgt dem Platz ───────────────────────────
       Statt einen festen Maßstab zu scrollen, wird der Tag so hoch
       gezeichnet, wie Platz ist: dann gibt es nichts zu scrollen. Nur
       wenn selbst der kleinste lesbare Maßstab nicht mehr hineinpasst,
       scrollt es noch - und wer absichtlich "groß" gewählt hat, bekommt
       groß, auch wenn das heißt, dass er schiebt. */
    const passend = !!(anpassen && fuellen && !schmal);
    /* Zwei Pixel bleiben frei: die letzte Stundenlinie liegt genau auf
       der Unterkante und zählt mit ihrer Haarlinie als Inhalt. Ohne die
       Luft erschiene ein Balken für genau ein Pixel. */
    const ppm = passend ? passenderMassstab(platz - 2, totalMin) : ppmRoh;
    /* Ein Pixel mehr als der Zeitraum: die Linie der letzten Stunde
       liegt genau auf der Unterkante und hängt ohne dieses Pixel
       hinaus - was ein Raster, das sonst genau passt, doch wieder
       scrollen ließe. */
    const height = totalMin * ppm + 1;
    const labelEvery = ppm < 0.42 ? 2 : 1;
    /* Halbe Stunden nur andeuten, wenn dafür Platz ist */
    const halbe = ppm >= 0.7;
    /* Scrollt es doch, muss es von selbst dorthin springen, wo der Tag
       gerade steht - sonst schaut man morgens auf leere Stunden und muss
       erst suchen. Ein Drittel Vorlauf nach oben, damit das eben
       Gewesene noch zu sehen ist. */
    useEffect(() => {
        const el = scrollRef.current;
        if (!el)
            return;
        const zielMin = (showNow ? nowMin : von * 60 + 120) - von * 60;
        el.scrollTop = Math.max(0, zielMin * ppm - el.clientHeight / 3);
        /* nowMin bleibt bewusst draußen: sonst risse es die Ansicht jede
           Minute zurück, während man scrollt */
    }, [ppm, von, bis, scrollRef]);
    /* ── Weiche Kante statt Balken ─────────────────────────────
       Sie liegt nur an der Seite, an der wirklich noch etwas kommt, und
       sagt damit genau das, was ein Daumen auch sagt - ohne Breite zu
       nehmen. WO man im Tag ist, steht ohnehin links in der
       Stundenleiste, viel genauer als jeder Balken. */
    const [rand, setRand] = useState({ oben: false, unten: false });
    const randPruefen = useCallback(() => {
        const el = scrollRef.current;
        if (!el)
            return;
        const o = el.scrollTop > 4;
        const u = el.scrollTop + el.clientHeight < el.scrollHeight - 4;
        setRand((alt) => (alt.oben === o && alt.unten === u ? alt : { oben: o, unten: u }));
    }, [scrollRef]);
    useEffect(() => {
        randPruefen();
    }, [randPruefen, platz, ppm, von, bis, visibleDays]);
    /* Ziehen zum Verschieben: erst ab 4px Bewegung, sonst gilt es als Tippen */
    const dragRef = useRef(null);
    const areaRef = useRef(null);
    const [drag, setDrag] = useState(null);
    /* Breite einer Tagesspalte. Gebraucht wird sie nur, um zu sehen, ob
       ein Titel in seinem Kästchen noch quer Platz hat. */
    const [spaltePx, setSpaltePx] = useState(0);
    useLayoutEffect(() => {
        const el = areaRef.current;
        if (!el)
            return;
        const messen = () => setSpaltePx(Math.floor((el.clientWidth - schiene) / n));
        messen();
        if (typeof ResizeObserver === "undefined")
            return;
        const ro = new ResizeObserver(messen);
        ro.observe(el);
        return () => ro.disconnect();
    }, [schiene, n]);
    const beginDrag = (e, b) => {
        if (b.external || b.allDay || !onMove)
            return;
        dragRef.current = {
            id: b.id, day: b.day, start: b.start, dur: b.dur,
            x0: e.clientX, y0: e.clientY, moved: false,
        };
    };
    const onAreaMove = (e) => {
        const d = dragRef.current;
        if (!d)
            return;
        const dx = e.clientX - d.x0, dy = e.clientY - d.y0;
        if (!d.moved && Math.abs(dx) < 4 && Math.abs(dy) < 4)
            return;
        d.moved = true;
        const rect = areaRef.current && areaRef.current.getBoundingClientRect();
        if (!rect)
            return;
        const colW = (rect.width - schiene) / n;
        const colShift = colW > 0 ? Math.round(dx / colW) : 0;
        const idx = visibleDays.findIndex((x) => dayKey(x) === d.day);
        const target = Math.max(0, Math.min(n - 1, idx + colShift));
        const minuteShift = Math.round(dy / ppm / SLOT) * SLOT;
        const start = Math.max(von * 60, Math.min(bis * 60 - d.dur, d.start + minuteShift));
        setDrag({ id: d.id, day: dayKey(visibleDays[target]), start: start, dur: d.dur });
    };
    const endDrag = () => {
        const d = dragRef.current;
        dragRef.current = null;
        const preview = drag;
        setDrag(null);
        if (!d || !d.moved || !preview)
            return;
        if (preview.day !== d.day || preview.start !== d.start) {
            onMove(d.id, preview.day, preview.start);
            buzz(10);
        }
    };
    const handleClick = (e, day) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const raw = von * 60 + (e.clientY - rect.top) / ppm;
        const snapped = Math.round(raw / SLOT) * SLOT;
        onSlot(day, Math.max(von * 60, Math.min(bis * 60 - 30, snapped)));
    };
    /* Ganztägige Termine gehören nicht ins Zeitraster. Mehrtägiges wird zu
       EINEM Balken über alle betroffenen Spalten zusammengefasst — als
       einzelne Kästchen pro Tag stünde der Titel nur im ersten und wäre
       dort auf Spaltenbreite abgeschnitten. */
    const ganztags = useMemo(() => {
        const proTermin = {};
        visibleDays.forEach((d, i) => {
            for (const b of blocksFor(dayKey(d))) {
                if (!b.allDay)
                    continue;
                /* Externe haben je Tag eine eigene id, aber dieselbe Google-Kennung */
                const schluessel = b.gcalRawId || b.id;
                if (!proTermin[schluessel])
                    proTermin[schluessel] = { block: b, von: i, bis: i };
                else
                    proTermin[schluessel].bis = i;
            }
        });
        /* Früh beginnende und lange Balken zuerst — ergibt ruhigere Zeilen */
        const liste = Object.keys(proTermin).map((k) => proTermin[k])
            .sort((a, b) => a.von - b.von || (b.bis - b.von) - (a.bis - a.von));
        const zeilenEnde = [];
        for (const e of liste) {
            let z = 0;
            while (zeilenEnde[z] !== undefined && zeilenEnde[z] >= e.von)
                z++;
            zeilenEnde[z] = e.bis;
            e.zeile = z;
        }
        return { liste: liste, zeilen: zeilenEnde.length };
    }, [visibleDays, blocksFor]);
    const allDayRows = ganztags.zeilen;
    /* "Jetzt" gibt es nur, wenn heute überhaupt im Bild ist */
    const heuteIdx = visibleDays.findIndex((d) => dayKey(d) === todayKey);
    const jetztY = showNow && heuteIdx > -1 ? (nowMin - von * 60) * ppm : null;
    return (React.createElement("div", null,
        React.createElement(Kammkopf, {
            woche: woche || visibleDays, visibleDays: visibleDays, tpl: tpl, eng: eng, todayKey: todayKey,
            selectedDay: selectedDay, onSelectDay: onSelectDay, laeufe: laeufe,
        }),
        React.createElement("div", { className: "pl-rasterkarte" },
        allDayRows > 0 && (React.createElement("div", { className: "grid border-b pl-hair", style: { gridTemplateColumns: tpl, paddingBottom: 2 } },
            /* Leere Zellen nur für die Tagestrennlinien — die Balken liegen darüber */
            visibleDays.map((d, i) => (React.createElement("div", { key: "spalte-" + dayKey(d), className: "border-l pl-hair", style: { gridColumn: i + 2, gridRow: `1 / span ${allDayRows}` } }))),
            ganztags.liste.map((e) => {
                const b = e.block;
                const ton = blockTon(blockColor(b));
                const tage = spanTage(b);
                /* Beginnt bzw. endet der Termin innerhalb der sichtbaren Tage?
                   Sonst läuft der Balken an dieser Kante glatt weiter. */
                const beginntHier = !b.spanFolge;
                const endetHier = tage < 2 || spanEnde(b) === dayKey(visibleDays[e.bis]);
                const fertig = b.status === "done";
                const r = (an) => (an ? "5px" : "0");
                const breite = e.bis - e.von + 1;
                return (React.createElement("button", { key: b.id, onClick: () => onBlock(b),
                    className: "pl-block text-left truncate",
                    title: tage > 1 ? `${b.title} · ${tage} Tage` : `${b.title || "Ohne Titel"} · ganztägig`,
                    style: {
                        gridColumn: `${e.von + 2} / span ${breite}`,
                        gridRow: e.zeile + 1,
                        background: fertig ? ton.fertig : ton.flaeche,
                        borderRadius: `${r(beginntHier)} ${r(endetHier)} ${r(endetHier)} ${r(beginntHier)}`,
                        /* An offenen Enden bis an den Spaltenrand, damit man
                           sieht, dass es weitergeht */
                        marginLeft: beginntHier ? 2 : 0, marginRight: endetHier ? 2 : 0,
                        marginTop: 1, marginBottom: 1, alignSelf: "start",
                        padding: eng ? "1px 4px" : "2px 7px", fontSize: eng ? 11.5 : 13, lineHeight: "17px",
                        fontWeight: 600, minHeight: 19, color: fertig ? ton.fertigSchrift : ton.schrift,
                    } },
                    /* Läuft er von links herein, zeigt ein Pfeil das an */
                    (beginntHier ? "" : "‹ ") + (b.title || "Ohne Titel") + (endetHier ? "" : " ›")));
            }))),
        React.createElement("div", { className: "relative" },
        React.createElement("div", { className: "pl-kante pl-kante-oben" + (rand.oben ? " an" : ""), "aria-hidden": "true" }),
        React.createElement("div", { className: "pl-kante pl-kante-unten" + (rand.unten ? " an" : ""), "aria-hidden": "true" }),
        /* Am Handy bekommt das Raster gar kein eigenes Fenster mehr: Der
           Tag steht in voller Höhe da und die Seite scrollt. Ein
           Kästchen von 585 Pixeln, das in einer Seite scrollt, die
           selbst scrollt, war genau das Eingequetschte daran - zwei
           Ebenen, von denen keine den Tag ganz zeigte. */
        React.createElement("div", { ref: scrollRef, className: "pl-tagscroll overflow-y-auto", onScroll: randPruefen, style: { maxHeight: fuellen && schmal ? "none" : fuellen ? platz : maxH } },
            React.createElement("div", { className: "grid", ref: areaRef, style: { gridTemplateColumns: tpl, touchAction: "pan-y" }, onPointerMove: onAreaMove, onPointerUp: endDrag, onPointerLeave: endDrag },
                React.createElement(HourRail, { hours: hours, ppm: ppm, every: labelEvery, compact: eng, von: von, bis: bis, hoehe: height, jetzt: jetztY }),
                visibleDays.map((d, spaltenNr) => {
                    const k = dayKey(d);
                    let blocks = blocksFor(k).filter((b) => !b.allDay);
                    if (drag) {
                        blocks = blocks.filter((b) => b.id !== drag.id);
                        if (drag.day === k) {
                            const orig = visibleDays
                                .map((dd) => blocksFor(dayKey(dd)).find((x) => x.id === drag.id))
                                .find(Boolean);
                            if (orig)
                                blocks = [...blocks, { ...orig, day: k, start: drag.start }];
                        }
                    }
                    /* Die data-Werte sind der Griff, an dem das Routinenband
                       beim Ziehen den Tag und die Uhrzeit abliest - siehe
                       rasterTreffer. */
                    return (React.createElement("div", { key: k, className: "relative border-l pl-hair", "data-rastertag": k, "data-von": von, "data-bis": bis, "data-ppm": ppm, style: { height, background: k === todayKey ? hexA("#4C86BD", surf(.06, .1)) : "transparent" } },
                        React.createElement("div", { className: "pl-slot absolute inset-0 cursor-copy", onClick: (e) => handleClick(e, k) }),
                        hours.map((h) => (React.createElement(React.Fragment, { key: h },
                            React.createElement("div", { className: "absolute left-0 right-0 border-t pl-hair pointer-events-none", style: { top: (h - von) * 60 * ppm } }),
                            /* Halbe Stunde nur andeuten - sie hilft beim Schätzen,
                               soll aber nicht wie eine volle Stunde wirken */
                            halbe && h < bis && (React.createElement("div", { className: "absolute left-0 right-0 pointer-events-none", style: { top: (h - von) * 60 * ppm + 30 * ppm, borderTop: "1px dotted var(--line-soft)", opacity: 0.55 } }))))),
                        /* Von der Wegmarke bis zum heutigen Tag läuft die
                           Jetzt-Linie nur als Andeutung, hinter den Terminen */
                        jetztY !== null && spaltenNr < heuteIdx && React.createElement("div", { className: "absolute left-0 right-0 pointer-events-none", style: { top: jetztY - 0.5, height: 1, background: "var(--akzent)", opacity: 0.4 } }),
                        spaltenLegen(blocks).map((e) => {
                            const b = e.block;
                            const c = blockColor(b);
                            const ton = blockTon(c);
                            const fertig = b.status === "done";
                            /* Ausgefallen oder verschoben: Da ist nichts mehr,
                               nur noch der Umriss davon */
                            const leer = b.status === "skipped" || b.status === "moved";
                            const vorbei = k < todayKey || (k === todayKey && b.start + b.dur <= nowMin);
                            /* Was aus Google kommt, lässt sich nicht abhaken -
                               vorbei tritt es genauso zurück, nur ohne Fahne */
                            const blass = fertig || (b.external && vorbei);
                            const farbe = leer ? "var(--muted)" : blass ? ton.fertigSchrift : ton.schrift;
                            /* Die Höhe folgt der Dauer, ohne Untergrenze, die sie
                               beschönigt. Die 3 px sind nur da, damit ein Block
                               nicht ganz verschwindet. */
                            const h = Math.max(b.dur * ppm - 1, 3);
                            const anteil = 100 / e.spalten;
                            const dragged = drag && drag.id === b.id && drag.day === k ? drag : null;
                            /* Titel vor Uhrzeit vor Raum: Alle Zeilen sind gleich
                               hoch, und das Textfeld ist ein ganzes Vielfaches
                               davon. So bricht der Titel um, solange Platz ist,
                               und was nicht mehr hineinpasst, fällt als ganze
                               Zeile weg, statt halb abgeschnitten zu sein. */
                            const klein = eng || (schmal && e.spalten > 1);
                            /* Liegen mehrere Termine nebeneinander, ist quer
                               oft nicht einmal Platz für ein Wort. Dann läuft
                               der Titel hochkant, statt in „Lern-bloc-k" zu
                               zerfallen. */
                            const innen = spaltePx * anteil / 100 - (eng ? 3 : 5);
                            const zuSchmal = spaltePx > 0 && e.spalten > 1 && innen < 42;
                            const hochkant = zuSchmal && h >= 40;
                            /* Für zwei Zeilen reicht es gerade so - dann etwas
                               enger gesetzt, statt am oberen Rand zu kleben */
                            const knapp = !klein && h >= 30 && h < 38;
                            const zeile = klein ? 13 : knapp ? 14.5 : 16;
                            const luft = knapp ? (h - zeile * 2) / 2 : h >= zeile * 2 + 6 ? (klein ? 4 : 5) : 0;
                            const zeilen = knapp ? 2 : Math.max(1, Math.floor((h - luft * 2 + (luft ? 2 : 0)) / zeile));
                            const flach = zeilen === 1;
                            const lh = flach ? Math.min(zeile, Math.max(8, h)) : zeile;
                            const fs = Math.min(klein ? 11.5 : knapp ? 13 : 14, flach ? Math.max(8.5, h * 0.76) : 99);
                            /* Fahne unten rechts, wenn dort eine Zeile frei
                               bleibt, bei einzeiligen Terminen neben dem Titel */
                            const fahne = fertig && h >= 14 && !(flach && klein) && !(hochkant && h < 60);
                            const platzFuerText = fahne && zeilen >= 3 ? zeilen - 1 : zeilen;
                            return (React.createElement("button", { key: b.id, onPointerDown: (e) => beginDrag(e, b), onClick: (e) => {
                                    e.stopPropagation();
                                    if (dragRef.current && dragRef.current.moved)
                                        return;
                                    onBlock(b);
                                }, className: "pl-block absolute text-left",
                                "aria-label": `${b.title || "Ohne Titel"}, ${zeitKurz(b.start)} bis ${zeitKurz(b.start + b.dur)}`
                                    + (fertig ? ", erledigt" : b.status === "skipped" ? ", ausgefallen" : b.status === "moved" ? ", verschoben" : ""),
                                style: {
                                    top: (b.start - von * 60) * ppm,
                                    height: h,
                                    /* Nebeneinander statt übereinander, wenn sich
                                       Termine zeitlich überschneiden */
                                    left: `calc(${e.spalte * anteil}% + ${eng ? 1 : 2}px)`,
                                    width: `calc(${anteil}% - ${eng ? 3 : 5}px)`,
                                    cursor: b.external || b.allDay ? "default" : "grab",
                                    zIndex: dragged ? 20 : b.id === offenId ? 9 : undefined,
                                    background: leer ? "transparent" : blass ? ton.fertig : ton.flaeche,
                                    border: leer ? `1.5px dashed ${hexA(lift(c), .55)}` : "none",
                                    /* Solange sein Blatt offen ist, trägt der Termin
                                       einen Ring - sonst weiß man nicht, welcher
                                       von dreien es war */
                                    boxShadow: dragged ? "0 8px 20px -5px rgba(11,26,42,.5)"
                                        : b.id === offenId ? "0 0 0 2px var(--card), 0 0 0 4px var(--ink)"
                                            : blass && !leer ? "inset 0 0 0 1px " + ton.fertigRand : undefined,
                                    padding: hochkant ? "5px 0 0" : `${knapp ? luft : luft ? luft - 1 : 0}px ${klein || zuSchmal ? 1 : 5}px 0 ${eng || zuSchmal ? 3 : klein ? 4 : 7}px`,
                                    display: "flex", alignItems: flach && !hochkant ? "center" : "flex-start", gap: 4,
                                    justifyContent: hochkant ? "center" : undefined,
                                    color: farbe, overflow: "hidden",
                                } },
                                hochkant ? React.createElement("span", { style: {
                                        writingMode: "vertical-rl", overflow: "hidden", fontWeight: 600,
                                        fontSize: Math.min(12.5, innen - 1), lineHeight: "14px",
                                        height: h - 9 - (fahne ? 15 : 0),
                                        maxWidth: Math.max(1, Math.floor(innen / 14)) * 14,
                                        /* Zwei Zeilen nur, wo zwei hinpassen */
                                        whiteSpace: innen < 28 ? "nowrap" : "normal", textOverflow: "ellipsis",
                                        hyphens: "auto", WebkitHyphens: "auto", overflowWrap: "anywhere",
                                        textDecoration: b.status === "skipped" ? "line-through" : "none",
                                    } }, b.title || "—") : React.createElement("span", { style: {
                                        display: "block", flex: 1, minWidth: 0,
                                        height: platzFuerText * lh, overflow: "hidden",
                                        textDecoration: b.status === "skipped" ? "line-through" : "none",
                                    } },
                                    React.createElement("span", { style: {
                                            display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: platzFuerText,
                                            overflow: "hidden", overflowWrap: "anywhere", hyphens: flach ? "manual" : "auto", WebkitHyphens: flach ? "manual" : "auto",
                                            fontSize: fs, lineHeight: lh + "px", fontWeight: 600,
                                        } },
                                        b.cont ? "▸ " : "",
                                        b.title || "—",
                                        b.goesOn ? " ▸" : ""),
                                    /* In den schmalen Spalten steht die Zeit nur links am Rand */
                                    !flach && !klein && !zuSchmal && React.createElement("span", { className: "mono truncate", style: { display: "block", fontSize: knapp ? 12 : 13, lineHeight: zeile + "px", fontWeight: 500 } },
                                        zeitKurz(b.start) + "–" + zeitKurz(b.start + b.dur)),
                                    !flach && !klein && !zuSchmal && b.ort && React.createElement("span", { className: "truncate", style: { display: "block", fontSize: 13, lineHeight: zeile + "px", fontWeight: 500 } }, b.ort)),
                                fahne && React.createElement("span", { style: hochkant
                                        ? { position: "absolute", left: "50%", marginLeft: -4, bottom: 4 }
                                        : flach ? { flexShrink: 0 }
                                        : { position: "absolute", right: klein ? 4 : 7, bottom: klein ? 4 : 6 } },
                                    React.createElement(Faehnchen, { klein: klein || flach || hochkant }))));
                        }),
                        k === todayKey && jetztY !== null && (React.createElement("div", { className: "absolute left-0 right-0 pointer-events-none z-10", style: { top: jetztY - 1, height: 2, background: "var(--akzent)" } }))));
                })))))));
}
/* Die Stundenleiste links. Die Zahl sitzt ÜBER ihrer Linie, nicht
   mittig auf ihr: so gehört sie sichtbar zu der Stunde, die unter ihr
   anfängt - genauso hält es jeder gewohnte Kalender. Die erste Zahl
   bliebe dabei halb außerhalb und bekommt deshalb keinen Versatz.

   Auf Höhe der Jetzt-Linie sitzt die Wegmarke; Zahlen, die sie
   verdecken würde, bleiben so lange weg. */
function HourRail({ hours, ppm, every = 1, compact = false, von = DAY_START, bis = DAY_END, hoehe, jetzt = null }) {
    const oben = (h) => Math.max(1, (h - von) * 60 * ppm - 15);
    return (React.createElement("div", { className: "relative", style: { height: hoehe || (bis - von) * 60 * ppm } },
        hours.map((h, i) => (i % every === 0 && !(jetzt !== null && Math.abs(oben(h) + 7 - jetzt) < 16) ? (React.createElement("div", { key: h, className: "absolute mono pl-muted", style: {
                right: compact ? 5 : 9, top: oben(h),
                fontSize: compact ? 12 : 13.5, lineHeight: "14px", fontWeight: 600,
            } }, h)) : null)),
        jetzt !== null && React.createElement("div", { className: "absolute pointer-events-none", style: { right: compact ? 3 : 7, top: jetzt - (compact ? 7.2 : 8.5), zIndex: 11 } },
            React.createElement(Wegmarke, { breit: compact ? 22 : 26 }))));
}
/* Wie weit eine Lernwoche zurückliegt, in Worten. Eigene Rechnung,
   damit sich der Satz prüfen lässt, ohne den Tab zu zeichnen. */
function lernWochenLage(wk, heuteKey) {
    const tage = tagAbstand(wk.to, heuteKey);
    if (tage <= 0)
        return "";
    if (tage < 7)
        return "vorbei seit " + tage + (tage === 1 ? " Tag" : " Tagen");
    const wochen = Math.floor(tage / 7);
    return "vorbei seit " + wochen + (wochen === 1 ? " Woche" : " Wochen");
}
function StudyRow({ task, kind, done, edit, weekIdx, onEditTask, onDeleteTask, onToggleTask, onPlanTask, minuten = {} }) {
    /* Schon gelernte Zeit aus den erledigten Blöcken */
    const geschafft = Math.max(0, Number(minuten[task.id]) || 0);
    const voll = geschafft >= task.m;
    /* Erledigt ist die Aufgabe, wenn sie von Hand abgehakt wurde oder die
       geplante Zeit zusammengekommen ist */
    const on = !!done[task.id] || voll;
    const offen = Math.max(0, task.m - geschafft);
    const anteil = task.m ? Math.min(100, (geschafft / task.m) * 100) : 0;
    const c = satt(kind === "must" ? "#2B4B8F" : "#6F7A72");
    if (edit) {
        return (React.createElement("div", { className: "flex items-start gap-2 py-1.5" },
            React.createElement("div", { className: "flex-1 min-w-0 flex flex-col gap-1" },
                React.createElement("input", { value: task.t, placeholder: "Aufgabe", onChange: (e) => onEditTask(weekIdx, kind, task.id, { t: e.target.value }), className: "pl-input px-2 py-1 rounded text-sm" }),
                React.createElement("div", { className: "flex items-center gap-1 flex-wrap" },
                    React.createElement("button", { onClick: () => onEditTask(weekIdx, kind, task.id, { m: Math.max(15, task.m - 15) }), className: "pl-btn px-2 py-1 rounded-l mono text-xs" }, "\u2212"),
                    React.createElement("span", { className: "mono text-xs px-2 py-1 border-t border-b", style: { borderColor: "var(--line)", minWidth: 58, textAlign: "center" } }, durLabel(task.m)),
                    React.createElement("button", { onClick: () => onEditTask(weekIdx, kind, task.id, { m: Math.min(360, task.m + 15) }), className: "pl-btn px-2 py-1 rounded-r mono text-xs" }, "+"),
                    React.createElement("select", { value: task.s, onChange: (e) => onEditTask(weekIdx, kind, task.id, { s: e.target.value }), className: "pl-input px-1 py-1 rounded mono text-xs", style: { width: "auto" } }, Object.keys(SUBJECTS).map((k) => (React.createElement("option", { key: k, value: k }, SUBJECTS[k].short)))),
                    React.createElement("button", { onClick: () => onDeleteTask(weekIdx, kind, task.id), className: "pl-btn px-2 py-1 rounded ml-auto", style: { color: lift("#A03A5E") }, "aria-label": "L\u00F6schen" },
                        React.createElement(Trash2, { size: 12 }))))));
    }
    return (React.createElement("div", { className: "flex items-start gap-2 py-1.5" },
        React.createElement("button", { onClick: () => { if (!on)
                buzz(12); onToggleTask(task.id); }, className: `w-5 h-5 rounded-sm shrink-0 flex items-center justify-center mt-0.5 ${on ? "pl-pop" : ""}`, style: { background: on ? c : "transparent", border: `1.5px solid ${on ? c : "var(--line)"}` }, "aria-label": "Erledigt" }, on && React.createElement(Check, { size: 13, color: "#FFF" })),
        React.createElement("div", { className: "flex-1 min-w-0" },
            React.createElement("div", { className: "text-sm leading-snug", style: { textDecoration: on ? "line-through" : "none", opacity: on ? 0.55 : 1 } }, task.t || "(ohne Titel)"),
            React.createElement("div", { className: "mono text-xs pl-muted" },
                SUBJECTS[task.s] ? SUBJECTS[task.s].short : task.s,
                " \u00B7 ",
                /* Angefangenes sichtbar machen: "1h von 5h \u00B7 noch 4h" */
                geschafft > 0 && !on
                    ? `${durLabel(geschafft)} von ${durLabel(task.m)} \u00B7 noch ${durLabel(offen)}`
                    : durLabel(task.m)),
            /* Schmaler Balken, solange etwas offen ist */
            geschafft > 0 && !on && (React.createElement("div", { className: "h-1 rounded-full mt-1 overflow-hidden", style: { background: hexA(c, 0.15) } },
                React.createElement("div", { className: "h-1 rounded-full pl-bar", style: { width: `${anteil}%`, background: c } })))),
        !on && task.t && (React.createElement("button", { onClick: () => onPlanTask(task), className: "pl-btn mono text-xs px-2 py-1 rounded shrink-0" },
            geschafft > 0 ? "weiter" : "einplanen"))));
}
/* ── Lernen: Prüfungstrainer und Lernplan ───────────────────
   Der Trainer ist eine eigene Seite in einem Rahmen (iframe). So kommen
   sich die beiden Stylesheets nicht in die Quere. Damit man das nicht
   merkt, sitzen seine Tabs hier im Himmel, gleich neben dem Lernplan, und
   er malt darunter mit denselben Farben weiter (pruefungstrainer/index.html).

   Er meldet mit dem Ereignis "trainer" an seinem Rahmen, welcher Tab gerade
   dran ist, ob eine Fragerunde läuft und ob sein Fenster offen ist
   (pruefungstrainer/app.js, melde). */
const LERN_TABS = [
    ["heute", "Heute", LernHeute],
    ["themen", "Themen", LernThemen],
    ["ueben", "Üben", LernUeben],
    ["plan", "Lernplan", Wegweiser],
];
function LernTabs({ aktiv, onWahl }) {
    return (React.createElement("nav", { className: "pl-himmel pl-lerntabs", "aria-label": "Lernen" }, LERN_TABS.map(([k, lbl, Icon]) => (React.createElement("button", { key: k, onClick: () => onWahl(k), "aria-current": aktiv === k ? "page" : undefined },
        React.createElement(Icon, { size: 24 }),
        React.createElement("span", null, lbl))))));
}
const TRAINER_SEITE = "pruefungstrainer/index.html";
/* Einmal geöffnet bleibt der Rahmen im Hintergrund stehen: Eine angefangene
   Fragerunde ist noch da, wenn man zurückkommt. */
function LernBereich({ sichtbar, teil, onTeil, plan }) {
    const [offen, setOffen] = useState(false);
    const [oben, setOben] = useState(100);
    const [ort, setOrt] = useState({ tab: 0, runde: false, blatt: false, da: false });
    const huelle = useRef(null);
    const rahmen = useRef(null);
    const zeigt = sichtbar && teil === "trainer";
    const laeuft = offen || zeigt;
    /* In einer Fragerunde lenken die Tabs nur ab, und ein falscher Tipp
       würde sie beenden. */
    const runde = zeigt && ort.runde;
    useEffect(() => {
        if (zeigt)
            setOffen(true);
    }, [zeigt]);
    useEffect(() => {
        const el = rahmen.current;
        if (!laeuft || !el)
            return;
        const gemeldet = (e) => setOrt({ ...e.detail, da: true });
        el.addEventListener("trainer", gemeldet);
        return () => el.removeEventListener("trainer", gemeldet);
    }, [laeuft]);
    /* Er füllt genau den Platz zwischen Tabs und unterer Leiste. Gemessen
       statt fest eingetragen, weil die obere Zeile je nach Schrift und
       Meldung unterschiedlich hoch ist. */
    useLayoutEffect(() => {
        if (!zeigt)
            return;
        const messen = () => huelle.current
            && setOben(Math.round(huelle.current.getBoundingClientRect().top + window.scrollY));
        messen();
        window.addEventListener("resize", messen);
        return () => window.removeEventListener("resize", messen);
    }, [zeigt, runde]);
    /* Ein Tipp auf den abgedunkelten Himmel schließt das Fenster, so wie
       einer daneben im Trainer */
    const blatt = zeigt && ort.blatt;
    useEffect(() => {
        if (!blatt)
            return;
        const d = document.documentElement;
        const zu = (e) => {
            if (!e.target.closest(".pl-himmel,.pl-leiste") || !rahmen.current)
                return;
            const fenster = rahmen.current.contentDocument.querySelector("dialog[open]");
            if (fenster)
                fenster.close();
        };
        d.classList.add("pl-trainerblatt");
        d.addEventListener("click", zu);
        return () => {
            d.classList.remove("pl-trainerblatt");
            d.removeEventListener("click", zu);
        };
    }, [blatt]);
    const wahl = (k) => {
        if (k === "plan")
            return onTeil("plan");
        onTeil("trainer");
        if (!rahmen.current)
            return;
        try {
            const w = rahmen.current.contentWindow;
            if (!ort.da)
                rahmen.current.src = TRAINER_SEITE + "#" + k; /* noch nicht geladen */
            else if ((w.location.hash.slice(1) || "heute") === k)
                w.scrollTo({ top: 0, behavior: "smooth" });
            else
                w.location.hash = k;
        }
        catch (e) {
            rahmen.current.src = TRAINER_SEITE + "#" + k;
        }
    };
    return (React.createElement("div", { style: sichtbar ? undefined : { display: "none" } },
        !runde && React.createElement(LernTabs, { aktiv: teil === "plan" ? "plan" : LERN_TABS[ort.tab][0], onWahl: wahl }),
        React.createElement("div", {
            ref: huelle, className: "pl-trainer",
            style: { "--oben": oben + "px", display: teil === "trainer" ? "block" : "none" },
        }, laeuft && React.createElement("iframe", { ref: rahmen, src: TRAINER_SEITE, title: "Prüfungstrainer" })),
        sichtbar && teil === "plan" && (React.createElement(React.Fragment, null,
            React.createElement(Horizont, null),
            React.createElement("div", { className: "pl-unterrand" },
                React.createElement("div", { className: "px-4 md:px-6 pb-6 md:max-w-2xl md:mx-auto" }, plan()))))));
}
function LearnView({ weeks, exams: examsRaw, done, onToggleTask, onPlanTask, weekIdx, setWeekIdx, today, onWeekField, onAddTask, onEditTask, onDeleteTask, onExamField, onAddExam, onDeleteExam, onDeleteVorbei, onReset, lernProjekte = [], projectStats, onPlanProject, minuten = {} }) {
    const [openSubject, setOpenSubject] = useState(null);
    const [showInfo, setShowInfo] = useState(false);
    const [edit, setEdit] = useState(false);
    const [confirmReset, setConfirmReset] = useState(false);
    const [vorbeiOffen, setVorbeiOffen] = useState(false);
    const wk = weeks[weekIdx];
    if (!wk)
        return React.createElement("p", { className: "mono text-xs pl-muted" }, "Kein Lernplan vorhanden.");
    const alleExams = [...(examsRaw || [])].sort((a, b) => (a.date < b.date ? -1 : 1));
    /* Vorbei ist vorbei. Vorher standen vergangene Prüfungen obenan - sie
       sind ja die ältesten - und die erste trug das Etikett "nächste
       Prüfung", während sie in Minustagen herunterzählte. */
    const heuteK = dayKey(today);
    const exams = alleExams.filter((e) => e.date >= heuteK);
    const vorbei = alleExams.filter((e) => e.date < heuteK).reverse();
    /* Alle Fächer mit Beschreibung, Reihenfolge nach Prüfungsdatum */
    const fachListe = useMemo(() => {
        const reihen = {};
        exams.forEach((e, i) => {
            const k = Object.keys(SUBJECTS).find((id) => SUBJECTS[id].title === e.title || e.title.indexOf(SUBJECTS[id].title) === 0
                || SUBJECTS[id].title.indexOf(e.title) === 0);
            if (k && reihen[k] === undefined)
                reihen[k] = i;
        });
        return Object.keys(SUBJECTS)
            .filter((id) => SUBJECTS[id].note)
            .sort((a, b) => { var _a, _b; return ((_a = reihen[a]) !== null && _a !== void 0 ? _a : 99) - ((_b = reihen[b]) !== null && _b !== void 0 ? _b : 99); });
    }, [exams]);
    /* Geschaffte Zeit je Aufgabe: von Hand abgehakt zählt voll, sonst die
       Minuten aus den erledigten Blöcken — gedeckelt auf das Soll, damit
       eine übererfüllte Aufgabe den Balken nicht über 100 % treibt. */
    const geschafft = (t) => (done[t.id] ? t.m : Math.min(t.m, minuten[t.id] || 0));
    const erledigt = (t) => !!done[t.id] || (minuten[t.id] || 0) >= t.m;
    const mustDone = wk.must.filter(erledigt).length;
    const mustMin = wk.must.reduce((s, t) => s + t.m, 0);
    const doneMin = wk.must.reduce((s, t) => s + geschafft(t), 0);
    const pct = mustMin ? (doneMin / mustMin) * 100 : 0;
    return (React.createElement("div", { className: "flex flex-col gap-3" },
        /* Projekte, die du hier mitverfolgen willst \u2014 angehakt im Projekte-Panel */
        lernProjekte.length > 0 && (React.createElement("div", { className: "pl-card rounded p-3 flex flex-col gap-2.5" },
            React.createElement("div", { className: "mono text-xs pl-muted" }, "Projekte \u00B7 diese Woche"),
            lernProjekte.map((p) => {
                var _p;
                const st = (projectStats && projectStats[p.id]) || { planned: 0, done: 0 };
                const pc = satt(katFarbe(p.cat));
                const fertig = Math.min(100, p.target ? (st.done / p.target) * 100 : 0);
                const geplant = Math.min(100, p.target ? (st.planned / p.target) * 100 : 0);
                return (React.createElement("div", { key: p.id },
                    React.createElement("div", { className: "flex items-baseline gap-2 mb-1" },
                        React.createElement("span", { className: "w-1.5 h-1.5 rounded-full shrink-0", style: { background: pc } }),
                        React.createElement("span", { className: "text-sm truncate flex-1" }, p.title),
                        React.createElement("span", { className: "mono text-xs pl-muted" }, durLabel(st.done) + " / " + durLabel(p.target))),
                    React.createElement("div", { className: "h-2.5 rounded-full relative overflow-hidden", style: { background: hexA(pc, 0.12) } },
                        React.createElement("div", { className: "absolute inset-y-0 left-0 rounded-full pl-bar", style: { width: `${geplant}%`, background: hexA(pc, 0.4) } }),
                        React.createElement("div", { className: "absolute inset-y-0 left-0 rounded-full pl-bar", style: { width: `${fertig}%`, background: pc } })),
                    onPlanProject && React.createElement("button", { onClick: () => onPlanProject({ title: p.title, cat: p.cat, est: 90, projectId: p.id }), className: "pl-btn mono text-xs px-1.5 py-0.5 rounded mt-1.5" }, "einplanen")));
            }))),
        React.createElement("div", { className: "pl-card rounded p-4 flex flex-col gap-3" },
            exams.length === 0 && (React.createElement("p", { className: "mono text-xs pl-muted leading-relaxed" }, alleExams.length === 0
                ? "Keine Pr\u00FCfung eingetragen."
                : "Keine Pr\u00FCfung mehr vor dir. " + (vorbei.length === 1 ? "Eine liegt" : vorbei.length + " liegen") + " hinter dir.")),
            exams.map((ex, idx) => {
                const d = new Date(ex.date + "T00:00:00");
                const left = Math.ceil((d - new Date(dayKey(today) + "T00:00:00")) / 86400000);
                const naechste = idx === 0;
                return (React.createElement("div", { key: ex.id, className: idx > 0 ? "border-t pl-hair pt-3" : "" },
                    React.createElement("div", { className: "flex items-end justify-between gap-3" },
                        React.createElement("div", { className: "min-w-0 flex-1" },
                            React.createElement("div", { className: "mono text-xs pl-muted" }, naechste ? "nächste Prüfung" : "danach"),
                            edit ? (React.createElement("div", { className: "flex flex-col gap-1 mt-1" },
                                React.createElement("input", { value: ex.title, onChange: (e) => onExamField(ex.id, "title", e.target.value), className: "pl-input px-2 py-1 rounded text-sm", placeholder: "Fach" }),
                                React.createElement("div", { className: "flex gap-2" },
                                    React.createElement("input", { type: "date", value: ex.date, onChange: (e) => onExamField(ex.id, "date", e.target.value), className: "pl-input px-2 py-1 rounded mono text-xs flex-1" }),
                                    React.createElement("button", { onClick: () => onDeleteExam(ex.id), className: "pl-btn px-2 rounded", style: { color: lift("#A03A5E"), borderColor: hexA(lift("#A03A5E"), .5) }, "aria-label": "Pr\u00FCfung l\u00F6schen" },
                                        React.createElement(Trash2, { size: 13 }))))) : (React.createElement(React.Fragment, null,
                                React.createElement("div", { className: naechste ? "text-lg font-semibold leading-tight" : "text-sm font-medium leading-tight" }, ex.title),
                                React.createElement("div", { className: "mono text-xs pl-muted mt-0.5" }, d.toLocaleDateString("de-AT", { weekday: "short", day: "numeric", month: "long" }))))),
                        React.createElement("div", { className: "text-right shrink-0" },
                            React.createElement("div", { className: naechste ? "mono text-4xl font-semibold leading-none" : "mono text-2xl font-medium leading-none", style: { color: lift(left <= 14 ? "#A03A5E" : left <= 30 ? "#8A4E1C" : "#2B4B8F") } }, left),
                            React.createElement("div", { className: "mono text-xs pl-muted" }, "Tage")))));
            }),
            edit && (React.createElement("button", { onClick: onAddExam, className: "pl-btn px-3 py-1.5 rounded mono text-xs self-start" }, "+ Pr\u00FCfung")),
            /* Vergangenes zusammengeklappt - da, falls man nachsehen will,
               aber nicht im Weg. */
            vorbei.length > 0 && (React.createElement("div", { className: "border-t pl-hair pt-3 flex flex-col gap-2" },
                React.createElement("div", { className: "flex items-center justify-between gap-2" },
                    React.createElement("button", { onClick: () => setVorbeiOffen(!vorbeiOffen), className: "mono text-xs pl-muted text-left" },
                        (vorbeiOffen ? "\u25BE" : "\u25B8") + " vorbei (" + vorbei.length + ")"),
                    React.createElement("button", { onClick: () => { onDeleteVorbei(); setVorbeiOffen(false); }, className: "pl-btn px-2.5 py-1 rounded mono text-xs", style: { color: lift("#A03A5E"), borderColor: hexA(lift("#A03A5E"), .5) } }, "alle entfernen")),
                vorbeiOffen && vorbei.map((ex) => {
                    const d = new Date(ex.date + "T00:00:00");
                    const her = Math.round((new Date(heuteK + "T00:00:00") - d) / 86400000);
                    return (React.createElement("div", { key: ex.id, className: "flex items-center gap-2 pl-rise" },
                        React.createElement("span", { className: "text-sm truncate flex-1", style: { opacity: 0.65 } }, ex.title),
                        React.createElement("span", { className: "mono text-xs pl-muted shrink-0" },
                            d.toLocaleDateString("de-AT", { day: "numeric", month: "short" }),
                            " \u00B7 vor ",
                            her,
                            her === 1 ? " Tag" : " Tagen"),
                        React.createElement("button", { onClick: () => onDeleteExam(ex.id), className: "pl-muted shrink-0", "aria-label": "Pr\u00FCfung l\u00F6schen" },
                            React.createElement(Trash2, { size: 13 }))));
                })))),
        React.createElement("div", { className: "flex items-center gap-2" },
            React.createElement("button", { onClick: () => setEdit(!edit), className: "pl-btn px-3 py-1.5 rounded mono text-xs", style: edit ? { background: "var(--ink)", color: "var(--card)", borderColor: "var(--ink)" } : {} }, edit ? "Fertig" : "Plan bearbeiten"),
            edit && (React.createElement("button", { onClick: () => { if (confirmReset) {
                    onReset();
                    setConfirmReset(false);
                    setEdit(false);
                }
                else
                    setConfirmReset(true); }, className: "pl-btn px-3 py-1.5 rounded mono text-xs ml-auto", style: confirmReset
                    ? { background: satt("#A03A5E"), color: "#FFF", borderColor: satt("#A03A5E") }
                    : { color: lift("#A03A5E"), borderColor: hexA(lift("#A03A5E"), .5) } }, confirmReset ? "wirklich? alles zurück" : "Ursprungsplan"))),
        React.createElement("div", { className: "flex items-center gap-2" },
            React.createElement("button", { onClick: () => setWeekIdx(Math.max(0, weekIdx - 1)), className: "pl-btn p-2 rounded", "aria-label": "Woche zur\u00FCck" },
                React.createElement(ChevronLeft, { size: 16 })),
            React.createElement("div", { className: "flex-1 text-center" },
                React.createElement("div", { className: "mono text-xs pl-muted" },
                    "Lernwoche ",
                    wk.n,
                    " \u00B7 ",
                    wk.from.slice(8),
                    ".",
                    wk.from.slice(5, 7),
                    ". \u2013 ",
                    wk.to.slice(8),
                    ".",
                    wk.to.slice(5, 7),
                    "."),
                /* Der Plan endete im Oktober, der Tab zeigte die letzte
                   Woche aber weiter so, als wäre sie die laufende. Ein
                   abgelaufener Plan muss das sagen - sonst liest man
                   ein Pflichtprogramm von vorgestern als heutiges. */
                wk.to < heuteK && (React.createElement("div", { className: "mono text-xs", style: { color: lift("#8A4E1C") } }, lernWochenLage(wk, heuteK))),
                edit ? (React.createElement("input", { value: wk.title, onChange: (e) => onWeekField(weekIdx, "title", e.target.value), className: "pl-input px-2 py-1 rounded text-sm mt-1", placeholder: "Titel der Woche" })) : (React.createElement("div", { className: "text-base font-medium leading-tight" }, wk.title))),
            React.createElement("button", { onClick: () => setWeekIdx(Math.min(weeks.length - 1, weekIdx + 1)), className: "pl-btn p-2 rounded", "aria-label": "Woche vor" },
                React.createElement(ChevronRight, { size: 16 }))),
        edit && (React.createElement("div", { className: "pl-card rounded p-3 flex items-center gap-2" },
            React.createElement("span", { className: "mono text-xs pl-muted" }, "Zeitraum"),
            React.createElement("input", { type: "date", value: wk.from, onChange: (e) => onWeekField(weekIdx, "from", e.target.value), className: "pl-input px-2 py-1 rounded mono text-xs" }),
            React.createElement("input", { type: "date", value: wk.to, onChange: (e) => onWeekField(weekIdx, "to", e.target.value), className: "pl-input px-2 py-1 rounded mono text-xs" }))),
        !edit && (React.createElement("div", { className: "pl-card rounded p-3" },
            React.createElement("div", { className: "flex items-baseline justify-between mb-2" },
                React.createElement("span", { className: "mono text-xs pl-muted" }, "Pflichtprogramm"),
                React.createElement("span", { className: "mono text-sm" },
                    mustDone,
                    "/",
                    wk.must.length,
                    " \u00B7 ",
                    durLabel(doneMin),
                    " von ",
                    durLabel(mustMin))),
            React.createElement("div", { className: "h-2 rounded-full overflow-hidden", style: { background: hexA("#2B4B8F", 0.15) } },
                React.createElement("div", { className: "h-2 rounded-full pl-bar", style: { width: `${pct}%`, background: satt("#2B4B8F") } })))),
        React.createElement("div", { className: "pl-card rounded p-3" },
            React.createElement("div", { className: "mono text-xs mb-1", style: { color: lift("#2B4B8F") } }, "Muss \u2014 auch in einer schlechten Woche"),
            React.createElement("div", { className: "divide-y", style: { borderColor: "var(--line-soft)" } }, wk.must.map((t) => React.createElement(StudyRow, { key: t.id, task: t, kind: "must", done: done, edit: edit, weekIdx: weekIdx, onEditTask: onEditTask, onDeleteTask: onDeleteTask, onToggleTask: onToggleTask, onPlanTask: onPlanTask, minuten: minuten }))),
            edit && (React.createElement("button", { onClick: () => onAddTask(weekIdx, "must"), className: "pl-btn mt-2 px-2 py-1 rounded mono text-xs flex items-center gap-1" },
                React.createElement(Plus, { size: 12 }),
                " Aufgabe"))),
        (wk.extra.length > 0 || edit) && (React.createElement("div", { className: "pl-card rounded p-3" },
            React.createElement("div", { className: "mono text-xs pl-muted mb-1" }, "Wenn Zeit \u2014 Aufbau auf 8\u201310 h"),
            React.createElement("div", { className: "divide-y", style: { borderColor: "var(--line-soft)" } }, wk.extra.map((t) => React.createElement(StudyRow, { key: t.id, task: t, kind: "extra", done: done, edit: edit, weekIdx: weekIdx, onEditTask: onEditTask, onDeleteTask: onDeleteTask, onToggleTask: onToggleTask, onPlanTask: onPlanTask, minuten: minuten }))),
            edit && (React.createElement("button", { onClick: () => onAddTask(weekIdx, "extra"), className: "pl-btn mt-2 px-2 py-1 rounded mono text-xs flex items-center gap-1" },
                React.createElement(Plus, { size: 12 }),
                " Aufgabe")))),
        !edit && (React.createElement("div", { className: "pl-card rounded p-3" },
            React.createElement("div", { className: "mono text-xs pl-muted mb-2" }, "F\u00E4cher"),
            React.createElement("div", { className: "flex flex-col" }, fachListe.map((id) => {
                const sub = SUBJECTS[id];
                const open = openSubject === id;
                return (React.createElement("div", { key: id, className: "border-b pl-hair last:border-0" },
                    React.createElement("button", { onClick: () => setOpenSubject(open ? null : id), className: "w-full flex items-center gap-2 py-2 text-left" },
                        React.createElement("span", { className: "w-1.5 h-1.5 rounded-full shrink-0", style: { background: lift(katFarbe("uni")) } }),
                        React.createElement("span", { className: "text-sm flex-1" }, sub.title),
                        React.createElement(ChevronRight, { size: 14, className: "pl-muted", style: { transform: open ? "rotate(90deg)" : "none", transition: "transform .18s" } })),
                    open && React.createElement("p", { className: "pl-rise text-sm pl-muted leading-relaxed pb-3 pl-3.5" }, sub.note)));
            })))),
        !edit && (React.createElement("button", { onClick: () => setShowInfo(!showInfo), className: "pl-btn px-3 py-2 rounded mono text-xs" }, showInfo ? "Regeln ausblenden" : "Lernregeln & FH-Fristen")),
        showInfo && !edit && (React.createElement("div", { className: "pl-card pl-rise rounded p-3 flex flex-col gap-3" },
            React.createElement("div", null,
                React.createElement("div", { className: "mono text-xs pl-muted mb-1.5" }, "Sechs Regeln"),
                React.createElement("ol", { className: "flex flex-col gap-1.5" }, STUDY_RULES.map((r, i) => (React.createElement("li", { key: i, className: "text-sm flex gap-2" },
                    React.createElement("span", { className: "mono text-xs pl-muted shrink-0" }, i + 1),
                    r))))),
            React.createElement("div", { className: "border-t pl-hair pt-3" },
                React.createElement("div", { className: "mono text-xs mb-1.5", style: { color: lift("#A03A5E") } }, "FH-Pr\u00FCfungsordnung"),
                React.createElement("ul", { className: "flex flex-col gap-1.5" }, STUDY_NOTES.map((r, i) => (React.createElement("li", { key: i, className: "text-sm flex gap-2" },
                    React.createElement("span", { className: "pl-muted shrink-0" }, "\u00B7"),
                    r)))))))));
}
/* ════════════════ Panels ════════════════ */
function TabBtn({ active, onClick, icon: Icon, label }) {
    return (React.createElement("button", { onClick: onClick, className: "pl-btn flex-1 px-2 py-2 rounded flex items-center justify-center gap-1.5 mono text-xs", style: { background: active ? "var(--ink)" : "var(--card)", color: active ? "var(--card)" : "var(--ink)", borderColor: active ? "var(--ink)" : "var(--line)" } },
        React.createElement(Icon, { size: 13 }),
        " ",
        label));
}
/* Ein kleiner Gipfel in der Farbe der Kategorie */
function Gipfelchen({ farbe, breit = 40, fahne }) {
    return (React.createElement("svg", { width: breit, height: fahne === undefined ? breit * 0.6 : breit * 0.925, viewBox: fahne === undefined ? "-18 -22.5 36 23" : "-20 -36 40 37", "aria-hidden": "true", style: { flexShrink: 0, display: "block" } },
        React.createElement("g", { style: fahne === undefined ? undefined : { transform: fahne ? "scale(1.12)" : "scale(.92)", transition: "transform .22s var(--weich)" } },
            React.createElement("path", { d: "M-17 0L-7.5 -13L-4.5 -10.5L1.5 -22L8 -11L10.5 -13.5L17 0Z", fill: satt(farbe) }),
            React.createElement("path", { d: "M1.5 -22L8 -11L10.5 -13.5L17 0H4L6 -7L1 -12Z", fill: "#000000", opacity: 0.17 }),
            fahne && React.createElement("path", { d: "M1.5 -22V-31.5", stroke: "var(--ink)", strokeWidth: 1.3, strokeLinecap: "round" }),
            fahne && React.createElement("path", { d: "M1.5 -31.5L9 -28.8L1.5 -26Z", fill: "var(--akzent)" }))));
}
/* Kategorie wählen. Auf dem gewählten Gipfel steckt die rote Fahne -
   dieselbe Farbe, die auch am Kamm sagt: hier. */
function CatPicker({ value, onChange }) {
    /* Mehr als sechs passen nicht in eine Reihe - dann lieber zwei gleich
       volle als eine volle und ein Nachzügler */
    const n = CAT_KEYS.length, jeReihe = Math.ceil(n / Math.ceil(n / 6));
    return (React.createElement("div", { className: "pl-gipfelwahl", role: "group", "aria-label": "Kategorie", style: { gridTemplateColumns: `repeat(${jeReihe},minmax(0,1fr))` } }, CAT_KEYS.map((k) => (React.createElement("button", { key: k, type: "button", onClick: () => onChange(k), "aria-pressed": value === k },
        React.createElement(Gipfelchen, { farbe: CATS[k].color, fahne: value === k }),
        React.createElement("span", null, CATS[k].label))))));
}
"use strict";
function TodoPanel({ todos, plan, onAdd, onToggle, onRemove, onPlan, onOpenBlock, pending, onImportTodoist }) {
    const [title, setTitle] = useState("");
    const [cat, setCat] = useState("fokus");
    const [est, setEst] = useState(60);
    const [tdOpen, setTdOpen] = useState(false);
    const [tdDraft, setTdDraft] = useState("");
    const [zeigeFertig, setZeigeFertig] = useState(false);
    const hasToken = !!tdToken();
    const submit = () => {
        if (!title.trim())
            return;
        onAdd(title.trim(), cat, est);
        setTitle("");
    };
    const offen = todos.filter((t) => !t.done);
    const fertig = todos.filter((t) => t.done);
    const Termin = ({ t }) => {
        const b = plan && plan[t.id];
        if (!b) {
            return (React.createElement("button", { onClick: () => onPlan({ title: t.title, cat: t.cat, est: t.est, todoId: t.id }), className: "mono text-xs px-1.5 py-0.5 rounded", style: {
                    border: `1px solid ${pending && pending.todoId === t.id ? satt(katFarbe(t.cat)) : "var(--line)"}`,
                    color: pending && pending.todoId === t.id ? "#FFF" : "var(--muted)",
                    background: pending && pending.todoId === t.id ? satt(katFarbe(t.cat)) : "transparent",
                } }, "einplanen"));
        }
        const d = new Date(b.day + "T00:00:00");
        return (React.createElement("button", { onClick: () => onOpenBlock(b.id), className: "mono text-xs px-1.5 py-0.5 rounded flex items-center gap-1", style: { border: `1px solid ${hexA(lift(katFarbe(t.cat)), .5)}`, color: lift(katFarbe(t.cat)) }, title: "Termin \u00F6ffnen" },
            React.createElement(Calendar, { size: 10 }),
            DAY_NAMES[(d.getDay() + 6) % 7],
            " ",
            minsToLabel(b.start)));
    };
    return (React.createElement("div", { className: "pl-card rounded p-3 flex flex-col gap-3" },
        React.createElement("div", { className: "flex flex-col gap-2" },
            React.createElement("input", { value: title, onChange: (e) => setTitle(e.target.value), onKeyDown: (e) => e.key === "Enter" && submit(), placeholder: "Was steht an?", className: "pl-input px-2 py-1.5 rounded text-sm" }),
            React.createElement(CatPicker, { value: cat, onChange: setCat }),
            React.createElement("div", { className: "flex items-center gap-2" },
                React.createElement("div", { className: "flex items-center gap-1" }, [30, 60, 90, 120].map((m) => (React.createElement("button", { key: m, onClick: () => setEst(m), className: "pl-btn px-2 py-1 rounded mono text-xs", style: est === m ? { background: "var(--ink)", color: "var(--card)", borderColor: "var(--ink)" } : {} }, m)))),
                React.createElement("button", { onClick: submit, className: "pl-btn ml-auto px-2.5 py-1 rounded flex items-center gap-1 mono text-xs" },
                    React.createElement(Plus, { size: 13 }),
                    " Anlegen"))),
        React.createElement("div", { className: "border-t pl-hair pt-2 flex items-center gap-2" },
            React.createElement("span", { className: "mono text-xs pl-muted flex-1" }, "Todoist"),
            hasToken ? (React.createElement(React.Fragment, null,
                React.createElement("button", { onClick: onImportTodoist, className: "pl-btn px-2 py-1 rounded mono text-xs" }, "Aufgaben holen"),
                React.createElement("button", { onClick: () => { tdSetToken(""); setTdOpen(false); setTdDraft(""); }, className: "mono text-xs pl-muted px-1" }, "trennen"))) : (React.createElement("button", { onClick: () => setTdOpen(!tdOpen), className: "pl-btn px-2 py-1 rounded mono text-xs" }, "verbinden"))),
        tdOpen && !hasToken && (React.createElement("div", { className: "pl-rise flex flex-col gap-2" },
            React.createElement("p", { className: "mono text-xs pl-muted leading-relaxed" }, "Token in Todoist unter Einstellungen \u2192 Integrationen \u2192 Entwickler kopieren. Es bleibt nur auf diesem Ger\u00E4t gespeichert."),
            React.createElement("div", { className: "flex gap-2" },
                React.createElement("input", { value: tdDraft, onChange: (e) => setTdDraft(e.target.value), placeholder: "API-Token einf\u00FCgen", className: "pl-input px-2 py-1.5 rounded text-sm flex-1" }),
                React.createElement("button", { onClick: () => { if (tdDraft.trim()) {
                        tdSetToken(tdDraft);
                        setTdOpen(false);
                        onImportTodoist();
                    } }, className: "px-3 py-1.5 rounded mono text-xs", style: { background: "var(--ink)", color: "var(--card)" } }, "Sichern")))),
        React.createElement("div", { className: "border-t pl-hair pt-2 flex flex-col gap-1.5" },
            offen.length === 0 && fertig.length === 0 && (React.createElement("p", { className: "mono text-xs pl-muted py-2" }, "Noch keine Aufgaben. Leg eine an \u2014 danach kannst du sie in eine freie Zeit legen.")),
            offen.map((t) => {
                var _a;
                return (React.createElement("div", { key: t.id, className: "flex items-center gap-2 group" },
                    React.createElement("button", { onClick: () => onToggle(t.id), className: "w-4 h-4 rounded-sm shrink-0", style: { border: `1.5px solid ${lift(((_a = CATS[t.cat]) === null || _a === void 0 ? void 0 : _a.color) || "#6F7A72")}` }, "aria-label": "Erledigt" }),
                    React.createElement("span", { className: "text-sm truncate flex-1" }, t.title),
                    t.todoistId && React.createElement("span", { className: "mono text-xs pl-muted", title: "aus Todoist" }, "\u2197"),
                    React.createElement("span", { className: "mono text-xs pl-muted" }, t.est ? durLabel(t.est) : "—"),
                    React.createElement(Termin, { t: t }),
                    React.createElement("button", { onClick: () => onRemove(t.id), className: "pl-muted opacity-0 group-hover:opacity-100", "aria-label": "L\u00F6schen" },
                        React.createElement(Trash2, { size: 13 }))));
            }),
            fertig.length > 0 && (React.createElement("div", { className: "mt-1 pt-2 border-t pl-hair flex flex-col gap-1" },
                React.createElement("button", { onClick: () => setZeigeFertig(!zeigeFertig), className: "mono text-xs pl-muted text-left" },
                    zeigeFertig ? "▾" : "▸",
                    " erledigt (",
                    fertig.length,
                    ")"),
                zeigeFertig && fertig.map((t) => (React.createElement("div", { key: t.id, className: "flex items-center gap-2 group pl-rise" },
                    React.createElement("button", { onClick: () => onToggle(t.id), className: "w-4 h-4 rounded-sm shrink-0 flex items-center justify-center", style: { background: "var(--muted)" }, "aria-label": "Wieder \u00F6ffnen" },
                        React.createElement(Check, { size: 11, color: "var(--card)" })),
                    React.createElement("span", { className: "text-sm truncate flex-1 line-through pl-muted" }, t.title),
                    React.createElement("button", { onClick: () => onRemove(t.id), className: "pl-muted opacity-0 group-hover:opacity-100", "aria-label": "L\u00F6schen" },
                        React.createElement(Trash2, { size: 13 }))))))))));
}

function RoutinePanel({ routines, checks, days, weekStart, today, onAdd, onRemove, onToggle, onTarget, onPlan, onFeld }) {
    const [title, setTitle] = useState("");
    const [cat, setCat] = useState("training");
    const [popped, setPopped] = useState(null);
    const hit = (routineId, key) => {
        const wasOn = (checks[key] || []).includes(routineId);
        onToggle(routineId, key);
        if (!wasOn) {
            buzz(12);
            setPopped(routineId + key);
            setTimeout(() => setPopped(null), 340);
        }
    };
    return (React.createElement("div", { className: "pl-card rounded p-3 flex flex-col gap-3" },
        React.createElement("div", { className: "mono text-xs pl-muted uppercase tracking-widest" }, "Routinen"),
        React.createElement("div", { className: "flex gap-2" },
            React.createElement("input", { value: title, onChange: (e) => setTitle(e.target.value), onKeyDown: (e) => { if (e.key === "Enter" && title.trim()) {
                    onAdd(title.trim(), cat);
                    setTitle("");
                } }, placeholder: "Neue Routine", className: "pl-input px-2 py-1.5 rounded text-sm flex-1" }),
            React.createElement("button", { onClick: () => { if (title.trim()) {
                    onAdd(title.trim(), cat);
                    setTitle("");
                } }, className: "pl-btn px-2 rounded", "aria-label": "Routine anlegen" },
                React.createElement(Plus, { size: 14 }))),
        React.createElement(CatPicker, { value: cat, onChange: setCat }),
        React.createElement("div", { className: "border-t pl-hair pt-2 flex flex-col gap-3" },
            routines.length === 0 && (React.createElement("p", { className: "mono text-xs pl-muted" }, "Keine Routinen. Leg oben eine an.")),
            routines.map((r) => {
                var _a, _b;
                const target = (_a = r.weekTarget) !== null && _a !== void 0 ? _a : 2;
                const hits = weekHits(r, checks, weekStart);
                const ds = dayStreak(r.id, checks, serienAnker(weekStart, today));
                const ws = weekStreak(r, checks, weekStart, today);
                const c = satt(katFarbe(r.cat));
                const reached = hits >= target;
                return (React.createElement("div", { key: r.id, className: "group" },
                    React.createElement("div", { className: "flex items-center gap-1.5 mb-1" },
                        React.createElement("span", { className: "w-1.5 h-1.5 rounded-full shrink-0", style: { background: c } }),
                        React.createElement("span", { className: "text-sm truncate flex-1" }, r.title),
                        React.createElement("span", { className: "mono text-xs", style: reached ? { color: lift(c) } : { color: "var(--muted)" } },
                            hits,
                            "/",
                            target),
                        React.createElement("div", { className: "flex items-center opacity-0 group-hover:opacity-100" },
                            React.createElement("button", { onClick: () => onTarget(r.id, Math.max(1, target - 1)), className: "mono text-xs px-1 pl-muted", "aria-label": "Soll senken" }, "\u2212"),
                            React.createElement("button", { onClick: () => onTarget(r.id, Math.min(7, target + 1)), className: "mono text-xs px-1 pl-muted", "aria-label": "Soll erh\u00F6hen" }, "+"),
                            React.createElement("button", { onClick: () => onPlan(r), className: "mono text-xs px-1 pl-muted" }, "einplanen"),
                            React.createElement("button", { onClick: () => onRemove(r.id), className: "pl-muted px-1", "aria-label": "L\u00F6schen" },
                                React.createElement(Trash2, { size: 12 })))),
                    React.createElement("div", { className: "flex items-center gap-1 mb-1" }, days.map((d) => {
                        const k = dayKey(d);
                        const on = (checks[k] || []).includes(r.id);
                        return (React.createElement("button", { key: k, onClick: () => hit(r.id, k), className: `rounded-sm flex-1 flex items-center justify-center ${popped === r.id + k ? "pl-pop" : ""}`, style: {
                                height: 22,
                                background: on ? c : "transparent",
                                border: `1px solid ${on ? c : "var(--line)"}`,
                            }, "aria-label": `${r.title} abhaken` }, on && React.createElement(Check, { size: 12, color: "#FFF" })));
                    })),
                    React.createElement("div", { className: "flex items-center gap-3 mono text-xs pl-muted" },
                        React.createElement("span", { className: "flex items-center gap-1", style: ws.weeks > 0 ? { color: lift(c) } : {} },
                            React.createElement(Flame, { size: 11 }),
                            " ",
                            ws.weeks,
                            " ",
                            ws.weeks === 1 ? "Woche" : "Wochen"),
                        React.createElement("span", null,
                            ds,
                            " ",
                            ds === 1 ? "Tag" : "Tage",
                            " am St\u00FCck"),
                        ws.jokerUsed && React.createElement("span", null, "Joker")),
                    /* Aus einer Routine eine t\u00E4gliche Gewohnheit machen - mit
                       Uhrzeit meldet sie sich von selbst, statt auf gutes
                       Ged\u00E4chtnis zu hoffen. */
                    React.createElement("div", { className: "flex items-center gap-2 mt-1.5" },
                        React.createElement("button", { onClick: () => onFeld(r.id, { taeglich: !istGewohnheit(r) }), className: "px-2 py-1 rounded-full mono text-xs", style: istGewohnheit(r)
                                ? { background: c, color: "#FFF", border: `1px solid ${c}` }
                                : { background: "transparent", color: "var(--muted)", border: "1px solid var(--line)" } }, "t\u00E4glich"),
                        istGewohnheit(r) && (React.createElement(React.Fragment, null,
                            React.createElement("input", { type: "time", value: r.zeit || "", onChange: (e) => onFeld(r.id, { zeit: e.target.value }), className: "pl-input px-2 py-1 rounded mono text-xs", "aria-label": "Uhrzeit der Erinnerung" }),
                            r.zeit
                                ? React.createElement("button", { onClick: () => onFeld(r.id, { zeit: "" }), className: "mono text-xs pl-muted px-1" }, "ohne Uhrzeit")
                                : React.createElement("span", { className: "mono text-xs pl-muted" }, "erinnert nicht"))))));
            }))));
}
function TemplatePanel({ template, onApply, onSaveWeek, onRemove, onToggleAuto }) {
    const byDay = DAY_NAMES.map((_, i) => template.filter((t) => t.weekday === i).sort((a, b) => a.start - b.start));
    return (React.createElement("div", { className: "pl-card rounded p-3 flex flex-col gap-3" },
        React.createElement("p", { className: "mono text-xs pl-muted leading-relaxed" }, "Dein Wochenger\u00FCst. Eintr\u00E4ge mit Haken erscheinen automatisch in jeder neuen Woche."),
        React.createElement("div", { className: "flex gap-2" },
            React.createElement("button", { onClick: onSaveWeek, className: "pl-btn flex-1 px-2 py-1.5 rounded mono text-xs" }, "Diese Woche sichern"),
            React.createElement("button", { onClick: onApply, className: "flex-1 px-2 py-1.5 rounded mono text-xs", style: { background: "var(--ink)", color: "var(--card)" } }, "Jetzt anwenden")),
        template.length === 0 ? (React.createElement("p", { className: "mono text-xs pl-muted border-t pl-hair pt-2" }, "Noch keine Vorlage. Plane eine Woche so, wie sie normalerweise aussehen soll, und tippe auf \u201EDiese Woche sichern\".")) : (React.createElement("div", { className: "border-t pl-hair pt-2 flex flex-col gap-2" }, byDay.map((entries, i) => entries.length === 0 ? null : (React.createElement("div", { key: i },
            React.createElement("div", { className: "mono text-xs pl-muted mb-1" }, DAY_NAMES[i]),
            React.createElement("div", { className: "flex flex-col gap-1" }, entries.map((t) => {
                var _a, _b;
                return (React.createElement("div", { key: t.id, className: "flex items-center gap-2 group" },
                    React.createElement("button", { onClick: () => onToggleAuto(t.id), className: "w-4 h-4 rounded-sm shrink-0 flex items-center justify-center", style: {
                            background: t.auto ? satt(katFarbe(t.cat)) : "transparent",
                            border: `1px solid ${t.auto ? satt(katFarbe(t.cat)) : "var(--line)"}`,
                        }, "aria-label": "Automatisch \u00FCbernehmen" }, t.auto && React.createElement(Check, { size: 11, color: "#FFF" })),
                    React.createElement("span", { className: "mono text-xs pl-muted shrink-0" }, minsToLabel(t.start)),
                    React.createElement("span", { className: "text-sm truncate flex-1" }, t.title),
                    React.createElement("span", { className: "mono text-xs pl-muted" }, durLabel(t.dur)),
                    React.createElement("button", { onClick: () => onRemove(t.id), className: "pl-muted opacity-0 group-hover:opacity-100", "aria-label": "Aus Vorlage entfernen" },
                        React.createElement(Trash2, { size: 12 }))));
            })))))))));
}
function ProjectPanel({ projects, stats, onAdd, onRemove, onTarget, onPlan, onToggleLearn }) {
    const [title, setTitle] = useState("");
    const [cat, setCat] = useState("arbeit");
    const [target, setTarget] = useState(240);
    const submit = () => {
        if (!title.trim())
            return;
        onAdd(title.trim(), cat, target);
        setTitle("");
    };
    return (React.createElement("div", { className: "pl-card rounded p-3 flex flex-col gap-3" },
        React.createElement("div", { className: "mono text-xs pl-muted uppercase tracking-widest" }, "Projekte"),
        React.createElement("p", { className: "mono text-xs pl-muted leading-relaxed" }, "F\u00FCr Vorhaben, die nie \u201Efertig\" sind. Setz ein Wochenziel \u2014 dann siehst du, was liegen bleibt."),
        React.createElement("div", { className: "flex flex-col gap-2" },
            React.createElement("input", { value: title, onChange: (e) => setTitle(e.target.value), onKeyDown: (e) => e.key === "Enter" && submit(), placeholder: "z. B. Tutoring aufbauen", className: "pl-input px-2 py-1.5 rounded text-sm" }),
            React.createElement(CatPicker, { value: cat, onChange: setCat }),
            React.createElement("div", { className: "flex items-center gap-2" },
                React.createElement("span", { className: "mono text-xs pl-muted" }, "Ziel/Woche"),
                React.createElement("div", { className: "flex items-center" },
                    React.createElement("button", { onClick: () => setTarget(Math.max(60, target - 60)), className: "pl-btn px-2 py-1 rounded-l" }, "\u2212"),
                    React.createElement("span", { className: "mono text-xs px-2 py-1 border-t border-b", style: { borderColor: "var(--line)", background: "var(--card)" } }, durLabel(target)),
                    React.createElement("button", { onClick: () => setTarget(Math.min(40 * 60, target + 60)), className: "pl-btn px-2 py-1 rounded-r" }, "+")),
                React.createElement("button", { onClick: submit, className: "pl-btn ml-auto px-2.5 py-1 rounded flex items-center gap-1 mono text-xs" },
                    React.createElement(Plus, { size: 13 }),
                    " Anlegen"))),
        React.createElement("div", { className: "border-t pl-hair pt-3 flex flex-col gap-3" },
            projects.length === 0 && (React.createElement("p", { className: "mono text-xs pl-muted" }, "Noch keine Projekte. Gute Kandidaten: Sachen, die du \u00FCber Wochen verfolgst und bei denen eine einzelne Aufgabe nicht reicht.")),
            projects.map((p) => {
                var _a;
                const st = stats[p.id] || { planned: 0, done: 0 };
                const c = satt(katFarbe(p.cat));
                const donePct = Math.min(100, (st.done / p.target) * 100);
                const planPct = Math.min(100, (st.planned / p.target) * 100);
                const rest = Math.max(0, p.target - st.planned);
                return (React.createElement("div", { key: p.id, className: "group" },
                    React.createElement("div", { className: "flex items-baseline gap-2 mb-1" },
                        React.createElement("span", { className: "w-1.5 h-1.5 rounded-full shrink-0", style: { background: c } }),
                        React.createElement("span", { className: "text-sm truncate flex-1" }, p.title),
                        React.createElement("span", { className: "mono text-xs pl-muted" },
                            durLabel(st.done),
                            " / ",
                            durLabel(p.target))),
                    React.createElement("div", { className: "h-2.5 rounded-full relative overflow-hidden mb-1", style: { background: hexA(c, 0.12) } },
                        React.createElement("div", { className: "absolute inset-y-0 left-0 rounded-full pl-bar", style: { width: `${planPct}%`, background: hexA(c, 0.4) } }),
                        React.createElement("div", { className: "absolute inset-y-0 left-0 rounded-full pl-bar", style: { width: `${donePct}%`, background: c } })),
                    React.createElement("div", { className: "flex items-center gap-2" },
                        React.createElement("span", { className: "mono text-xs pl-muted flex-1" }, rest > 0 ? `${durLabel(rest)} noch nicht verplant` : "Ziel verplant"),
                        React.createElement("div", { className: "flex items-center" },
                            React.createElement("button", { onClick: () => onTarget(p.id, Math.max(60, p.target - 60)), className: "mono text-xs px-1.5 pl-muted", "aria-label": "Ziel senken" }, "\u2212"),
                            React.createElement("button", { onClick: () => onTarget(p.id, p.target + 60), className: "mono text-xs px-1.5 pl-muted", "aria-label": "Ziel erh\u00F6hen" }, "+")),
                        /* Im Lernen-Tab mitzeigen \u2014 f\u00FCr Vorhaben, an denen du
                           beim Lernen dranbleiben willst */
                        onToggleLearn && React.createElement("button", { onClick: () => onToggleLearn(p.id), className: "pl-btn mono text-xs px-1.5 py-0.5 rounded", title: p.imLernen ? "wird im Lernen-Tab gezeigt" : "auch im Lernen-Tab zeigen", style: p.imLernen ? { color: lift("#2B4B8F"), borderColor: hexA(lift("#2B4B8F"), .5) } : {} }, "Lernen"),
                        React.createElement("button", { onClick: () => onPlan({ title: p.title, cat: p.cat, est: 90, projectId: p.id }), className: "pl-btn mono text-xs px-1.5 py-0.5 rounded" }, "einplanen"),
                        React.createElement("button", { onClick: () => onRemove(p.id), className: "pl-muted opacity-0 group-hover:opacity-100", "aria-label": "Projekt l\u00F6schen" },
                            React.createElement(Trash2, { size: 12 })))));
            }))));
}
/* Wann etwas ist: "heute 14:35", "morgen 08:50", "Montag 09:50" */
function wannWort(ms, jetzt) {
    const d = new Date(ms), tag = dayKey(d);
    const um = " " + Hinweise.uhr(ms);
    if (tag === dayKey(jetzt))
        return "heute" + um;
    if (tag === dayKey(addDays(jetzt, 1)))
        return "morgen" + um;
    if (tag < dayKey(addDays(jetzt, 7)))
        return WOCHENTAGE_LANG[d.getDay()] + um;
    return d.getDate() + ". " + MONATE_LANG[d.getMonth()] + um;
}
/* Und wie lange etwas her ist */
function seitWort(ms, jetzt) {
    const tage = tageBis(dayKey(new Date(ms)), dayKey(jetzt)) - 1;
    return tage < 1 ? "heute " + Hinweise.uhr(ms) : tage === 1 ? "gestern " + Hinweise.uhr(ms) : "vor " + tage + " Tagen";
}
/* Eine Zeile Befund: Haken, Kreuz oder nur ein Hinweis (gut === null) */
function Befund({ gut, children, knopf, onKnopf, adresse }) {
    const farbe = gut === null ? "var(--muted)" : lift(gut ? "#1E6E5A" : "#8A4E1C");
    return (React.createElement("div", { className: "flex items-start gap-2 text-xs leading-relaxed", style: { color: farbe } },
        React.createElement("span", { className: "shrink-0", style: { paddingTop: 3 } }, React.createElement(gut === null ? Timer : gut ? Check : AlertCircle, { size: 13 })),
        React.createElement("div", { className: "flex-1 flex flex-col gap-1.5 items-start" },
            React.createElement("span", null, children),
            knopf && React.createElement(adresse ? "a" : "button", {
                href: adresse, onClick: onKnopf, className: "pl-btn px-2.5 py-1.5 rounded text-xs",
                style: adresse ? { color: "var(--ink)", textDecoration: "none" } : {},
            }, knopf))));
}
/* Was Android der App in den Weg legt, und wie man es wegräumt */
const WECKER_BREMSEN = [
    ["hinweise", "Android zeigt von dieser App keine Hinweise an.", "Hinweise erlauben"],
    ["genau", "Genaue Wecker sind nicht erlaubt. Erinnerungen kommen dann ein paar Minuten zu spät.", "Genaue Wecker erlauben"],
    ["akku", "Das Akku-Sparen darf die App schlafen legen. Dann bleiben Erinnerungen aus.", "Ausnahme erlauben"],
];
/* Eine echte Probe: Der Wecker geht denselben Weg wie jede Erinnerung.
   Klingelt er bei gesperrtem Handy, klingeln die anderen auch. */
async function weckerProbe(schritt) {
    const los = Date.now();
    weckerNeu().probe(10);
    schritt(null, "Sperr jetzt das Handy. In zehn Sekunden klingelt es.");
    do {
        await new Promise((weiter) => setTimeout(weiter, 1000));
        const z = weckerZustand();
        if (z && z.probe >= los)
            return schritt(true, "Hat geklingelt, nach " + Math.round((z.probe - los) / 1000) + " Sekunden.");
    } while (Date.now() - los < 45000);
    return schritt(false, "Der Wecker ist nicht angekommen. Erlaub der App in den Handy-Einstellungen den Autostart und stell den Akku auf „Keine Beschränkung“.");
}
function NotifyPanel({ an, notify, recht, fragt, stand, gelesen, jetzt, onAnschalten, onAus, onVorlauf, onKalender, onGeprueft }) {
    const [probe, setProbe] = useState(null);
    const [autostart, setAutostart] = useState(() => {
        try {
            return !localStorage.getItem("planer:autostart");
        }
        catch (e) {
            return false;
        }
    });
    const nativ = weckerNativ(), neu = weckerNeu();
    const zustand = neu ? weckerZustand() : null;
    const ausprobieren = async () => {
        const zeilen = [];
        const schritt = (gut, text) => {
            /* Ein vorläufiger Hinweis macht dem Ergebnis Platz */
            if (zeilen.length && zeilen[zeilen.length - 1].gut === null)
                zeilen.pop();
            zeilen.push({ gut: gut, text: text });
            setProbe({ laeuft: true, zeilen: zeilen.slice() });
        };
        setProbe({ laeuft: true, zeilen: [] });
        try {
            if (neu)
                await weckerProbe(schritt);
            else if (nativ) {
                nativ.testen();
                schritt(true, "So sieht eine Erinnerung aus.");
            }
            else if (pushMoeglich())
                await dienstProbe(schritt);
            else {
                const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
                const t = Date.now();
                await Hinweise.zeige(reg, { id: "probe", art: "fokus", beginn: t, titel: "Klappt!", text: "So sieht eine Erinnerung aus." }, t);
                schritt(true, "So sieht eine Erinnerung aus.");
            }
        }
        catch (e) {
            schritt(false, "Hat nicht geklappt: " + (e && e.message));
        }
        setProbe({ laeuft: false, zeilen: zeilen });
        onGeprueft();
    };
    /* Gestellt wurde vielleicht schon vor Stunden */
    const kommend = Hinweise.kommende(stand.kommend || [], Date.now());
    const klein = "text-xs pl-muted leading-relaxed";
    return (React.createElement("div", { className: "pl-card rounded p-3 flex flex-col gap-3" },
        React.createElement("div", { className: "mono text-xs pl-muted uppercase tracking-widest" }, "Erinnerungen"),
        !an && (React.createElement("div", { className: klein }, (nativ || pushMoeglich())
            ? "Meldet sich kurz vor einem Termin und bei Gewohnheiten mit Uhrzeit, auch wenn der Planer zu ist."
            : "Meldet sich kurz vor einem Termin, solange der Planer offen ist.")),
        recht === "unsupported" && React.createElement(Befund, { gut: false }, "Dieser Browser kann keine Hinweise anzeigen."),
        recht === "denied" && (React.createElement(Befund, { gut: false }, "Hinweise sind für diese Seite gesperrt. Freigeben lässt sich das nur im Browser, beim Schloss-Symbol neben der Adresse.")),
        (recht === "granted" || recht === "default") && (React.createElement("button", { onClick: an ? onAus : onAnschalten, "aria-pressed": an, className: "pl-btn px-3 py-2 rounded flex items-center gap-2 mono text-xs self-start", style: an ? { color: lift("#1E6E5A"), borderColor: hexA(lift("#1E6E5A"), .5) } : {} },
            React.createElement(an ? Check : AlertCircle, { size: 13 }),
            an ? "Erinnerungen sind an" : "Erinnerungen einschalten")),
        fragt && (React.createElement(Befund, { gut: null, knopf: neu && "Einstellungen öffnen", onKnopf: () => neu.einstellung("hinweise") }, "Android fragt um Erlaubnis. Kommt kein Fenster, geht es in den Handy-Einstellungen: Apps → Planer → Benachrichtigungen.")),
        an && (React.createElement(React.Fragment, null,
            /* Das Wichtigste zuerst: Was kommt als Nächstes? Steht hier etwas
               Falsches oder nichts, sieht man es, bevor man etwas verpasst. */
            React.createElement("div", { className: "rounded px-3 py-2.5", style: { background: "var(--feld)" } }, kommend.length
                ? React.createElement(React.Fragment, null,
                    React.createElement("div", { className: "text-xs pl-muted" }, "Als Nächstes klingelt es " + wannWort(kommend[0].weckzeit, jetzt)),
                    React.createElement("div", { className: "text-sm", style: { fontWeight: 600 } }, kommend[0].titel),
                    kommend.length > 1 && React.createElement("div", { className: "text-xs pl-muted" }, "danach " + (kommend.length === 2 ? "eine weitere" : (kommend.length - 1) + " weitere")
                        + " bis " + wannWort(kommend[kommend.length - 1].weckzeit, jetzt).replace(/ [\d:]+$/, "")))
                : React.createElement("div", { className: "text-xs pl-muted" }, stand.kommend
                    ? "In den nächsten zwei Wochen steht nichts mit Uhrzeit an." : "Wird gerade gestellt …")),
            stand.fehler && React.createElement(Befund, { gut: false }, stand.fehler),
            zustand && WECKER_BREMSEN.filter(([was]) => zustand[was] === false).map(([was, text, knopf]) => (React.createElement(Befund, { key: was, gut: false, knopf: knopf, onKnopf: () => neu.einstellung(was) }, text))),
            zustand && zustand.xiaomi && autostart && (React.createElement(Befund, { gut: null, knopf: "Autostart öffnen", onKnopf: () => {
                    neu.einstellung("autostart");
                    try {
                        localStorage.setItem("planer:autostart", "1");
                    }
                    catch (e) { }
                    setAutostart(false);
                } }, "Auf Xiaomi-Handys braucht die App dazu den Autostart. Sonst sind alle Erinnerungen weg, sobald du sie wegwischst.")),
            React.createElement("div", null,
                React.createElement("div", { className: "text-xs pl-muted mb-1" }, "Wie lange vorher?"),
                React.createElement("div", { className: "flex flex-wrap gap-1.5" }, [0, 5, 10, 15, 30, 60].map((m) => {
                    const gewaehlt = (Number(notify.vorlauf) || 0) === m;
                    return (React.createElement("button", { key: m, onClick: () => onVorlauf(m), "aria-pressed": gewaehlt, className: "px-2.5 py-1 rounded-full mono text-xs", style: {
                            background: gewaehlt ? "var(--ink)" : "transparent",
                            color: gewaehlt ? "var(--paper)" : "var(--muted)",
                            border: `1px solid ${gewaehlt ? "var(--ink)" : "var(--line)"}`,
                        } }, m === 0 ? "punktgenau" : m + " min"));
                }))),
            /* Termine aus dem Google-Kalender erinnern mit, wenn
               gewünscht. Abschaltbar, weil ein voller Stundenplan
               sonst den ganzen Tag klingelt. */
            React.createElement("button", { onClick: () => onKalender(notify.kalender === false), "aria-pressed": notify.kalender !== false, className: "flex items-start gap-2 text-left" },
                React.createElement("span", { className: "w-4 h-4 rounded-sm shrink-0 flex items-center justify-center", style: {
                        marginTop: 2,
                        background: notify.kalender === false ? "transparent" : lift("#1E6E5A"),
                        border: `1.5px solid ${notify.kalender === false ? "var(--line)" : lift("#1E6E5A")}`,
                    } }, notify.kalender === false ? null : React.createElement(Check, { size: 11, color: "#FFF" })),
                React.createElement("span", { className: klein }, "auch Termine aus dem Google-Kalender",
                    notify.kalender !== false && gcConfigured() && (React.createElement("span", { className: "block" }, !gelesen
                        ? "Hier noch nie gelesen. Einmal „Geräte abgleichen“ antippen, dann sind die nächsten zwei Wochen dabei."
                        : "zuletzt gelesen " + seitWort(gelesen, jetzt) + (jetzt - gelesen > 3 * 86400000 ? ". Für neue Termine einmal „Geräte abgleichen“ antippen." : ""))))),
            React.createElement("button", { onClick: ausprobieren, disabled: !!(probe && probe.laeuft), className: "pl-btn px-3 py-2 rounded mono text-xs self-start" }, probe && probe.laeuft ? "läuft …" : "Ausprobieren"),
            probe && probe.zeilen.length > 0 && (React.createElement("div", { className: "flex flex-col gap-1.5", role: "status" }, probe.zeilen.map((z, i) => React.createElement(Befund, { key: i, gut: z.gut }, z.text)))),
            nativ && !neu && (React.createElement(Befund, { gut: null, knopf: "Neue Fassung laden", adresse: APP_LADEN }, "Es gibt eine neue Fassung der App: mit Knöpfen direkt am Hinweis und Vibration, und sie sagt dir, wenn das Handy sie bremst.")),
            React.createElement("p", { className: klein }, nativ
                ? "Android stellt die Wecker, auch bei geschlossener App. Dabei verlässt nichts das Gerät."
                : pushMoeglich()
                    ? "Kommt auch bei geschlossener App. An den Dienst gehen nur die Uhrzeiten, was ansteht, bleibt auf diesem Gerät. An und aus gilt je Gerät."
                    : "Kommt, solange der Planer läuft, auch im Hintergrund. Für Erinnerungen bei geschlossener App gibt es den Push-Dienst im Ordner push-worker.")))));
}
/* Zeigt, was bei der Anmeldung tatsächlich passiert ist. Die Anmeldung
   läuft über App, Browser und Google hinweg - geht unterwegs etwas
   verloren, sieht man von außen nur "es tut sich nichts". */
/* Der Schlüssel, mit dem App und Dienst sich erkennen. Er liegt im
   Gerätespeicher und nicht in config.js - die steht in einem
   öffentlichen Repo, und mit dem Schlüssel könnte jeder die
   Betreffzeilen mitlesen. */
function PostfachPanel({ anzahl, fehler, onGesetzt }) {
    const [schluessel, setSchluessel] = useState(postfachSchluessel());
    const [offen, setOffen] = useState(!postfachSchluessel());
    const an = postfachMoeglich();
    return (React.createElement("div", { className: "pl-card rounded p-3 flex flex-col gap-2" },
        React.createElement("div", { className: "flex items-center justify-between gap-2" },
            React.createElement("span", { className: "mono text-xs pl-muted uppercase tracking-widest" }, "Postfach"),
            React.createElement("button", { onClick: () => setOffen(!offen), className: "mono text-xs pl-muted" }, offen ? "▾ zu" : "▸ einrichten")),
        React.createElement("p", { className: "mono text-xs pl-muted leading-relaxed" }, an
            ? "Verbunden. " + (anzahl ? anzahl + " Nachrichten bekannt." : "Noch nichts gemeldet.")
            : "Noch nicht eingerichtet. Ein Skript in deinem Google-Konto meldet Absender, Betreff und Uhrzeit — nie den Inhalt."),
        fehler && (React.createElement("p", { className: "mono text-xs leading-relaxed", style: { color: lift("#A03A5E") } }, fehler)),
        offen && (React.createElement("div", { className: "pl-rise flex flex-col gap-2" },
            React.createElement("p", { className: "mono text-xs pl-muted leading-relaxed" }, "Derselbe Schlüssel wie im Skript und bei Cloudflare. Er bleibt nur auf diesem Gerät."),
            React.createElement("div", { className: "flex gap-2" },
                React.createElement("input", { value: schluessel, onChange: (e) => setSchluessel(e.target.value), type: "password", placeholder: "Postfach-Schlüssel", className: "pl-input px-2 py-1.5 rounded text-sm flex-1" }),
                React.createElement("button", { onClick: () => { postfachSchluesselSetzen(schluessel); setOffen(false); if (onGesetzt)
                        onGesetzt(); }, className: "px-3 py-1.5 rounded mono text-xs", style: { background: "var(--ink)", color: "var(--card)" } }, "Sichern")),
            an && (React.createElement("button", { onClick: () => { postfachSchluesselSetzen(""); setSchluessel(""); if (onGesetzt)
                    onGesetzt(); }, className: "mono text-xs pl-muted self-start" }, "Verbindung lösen"))))));
}
function ProtokollPanel() {
    const [offen, setOffen] = useState(false);
    const [zeilen, setZeilen] = useState([]);
    const [kopiert, setKopiert] = useState(false);
    const laden = () => setZeilen(protokollLesen());
    useEffect(() => { if (offen) laden(); }, [offen]);
    const alsText = () => zeilen.map((z) => {
        const rest = Object.keys(z)
            .filter((k) => k !== "zeit" && k !== "was")
            .map((k) => k + "=" + z[k]).join(" ");
        return z.zeit + "  " + z.was + (rest ? "  " + rest : "");
    }).join("\n");
    const kopieren = async () => {
        const text = alsText();
        try {
            await navigator.clipboard.writeText(text);
        }
        catch (e) {
            /* In mancher Umgebung gibt es die Zwischenablage nicht - dann
               wenigstens markierbar anzeigen statt kommentarlos scheitern. */
            try {
                const feld = document.createElement("textarea");
                feld.value = text;
                document.body.appendChild(feld);
                feld.select();
                document.execCommand("copy");
                feld.remove();
            }
            catch (e2) { return; }
        }
        setKopiert(true);
        setTimeout(() => setKopiert(false), 1800);
    };
    return (React.createElement("div", { className: "pl-card rounded p-3 flex flex-col gap-2" },
        React.createElement("div", { className: "flex items-center justify-between gap-2" },
            React.createElement("span", { className: "mono text-xs pl-muted uppercase tracking-widest" }, "Anmelde-Protokoll"),
            React.createElement("button", { onClick: () => setOffen(!offen), className: "mono text-xs pl-muted" }, offen ? "▾ zu" : "▸ zeigen")),
        !offen && (React.createElement("p", { className: "mono text-xs pl-muted leading-relaxed" }, "Hält fest, was bei der Anmeldung passiert. Nur nötig, wenn etwas klemmt. Das Token selbst steht nie darin.")),
        offen && (React.createElement(React.Fragment, null,
            React.createElement("div", { className: "flex gap-2" },
                React.createElement("button", { onClick: kopieren, className: "pl-btn px-3 py-1.5 rounded mono text-xs" }, kopiert ? "kopiert ✓" : "Alles kopieren"),
                React.createElement("button", { onClick: laden, className: "pl-btn px-3 py-1.5 rounded mono text-xs" }, "neu lesen"),
                React.createElement("button", { onClick: () => { protokollLeeren(); laden(); }, className: "pl-btn px-3 py-1.5 rounded mono text-xs" }, "leeren")),
            zeilen.length === 0
                ? React.createElement("p", { className: "mono text-xs pl-muted" }, "Noch nichts aufgezeichnet. Tippe auf „Geräte abgleichen“ und schau dann hier nach.")
                : React.createElement("pre", { className: "mono text-xs pl-scroll", style: {
                        whiteSpace: "pre-wrap", wordBreak: "break-word",
                        background: "var(--line-soft)", padding: 10, borderRadius: 4,
                        maxHeight: 280, overflowY: "auto", margin: 0,
                    } }, alsText())))));
}
function YearGrid({ weeks, onPick }) {
    /* Vom Schnee zum Wald: je mehr geschafft, desto grüner */
    const gruen = satt("#2B6C44"), leer = DARK ? "#2A3E54" : "#E1E9F1";
    const shade = (q) => !q ? leer
        : q >= 0.85 ? gruen
            : mischen(gruen, leer, q >= 0.6 ? 0.32 : q >= 0.35 ? 0.58 : 0.8);
    const rows = [0, 1, 2, 3].map((r) => weeks.slice(r * 13, r * 13 + 13));
    return (React.createElement("div", null,
        React.createElement("div", { className: "mono text-xs pl-muted mb-2" }, "Letzte 52 Wochen"),
        React.createElement("div", { className: "flex flex-col gap-1" }, rows.map((row, ri) => (React.createElement("div", { key: ri, className: "flex items-center gap-1" },
            React.createElement("span", { className: "mono text-xs pl-muted w-10 shrink-0" }, row[0] ? `${pad(row[0].date.getDate())}.${pad(row[0].date.getMonth() + 1)}` : ""),
            row.map((w) => (React.createElement("button", { key: w.key, onClick: () => onPick(w.date), className: "flex-1 rounded-sm", title: `${pad(w.date.getDate())}.${pad(w.date.getMonth() + 1)} · ${w.quote === null ? "nichts geplant" : Math.round(w.quote * 100) + "%"}`, style: {
                    height: 15,
                    background: shade(w.quote),
                    border: w.isCurrent ? "1.5px solid var(--ink)" : "1px solid transparent",
                }, "aria-label": `Woche vom ${w.key}` }))))))),
        React.createElement("div", { className: "flex items-center gap-1.5 mt-2 mono text-xs pl-muted" },
            React.createElement("span", null, "wenig"),
            [null, 0.2, 0.5, 0.7, 0.95].map((q, i) => (React.createElement("span", { key: i, className: "rounded-sm", style: { width: 11, height: 11, background: shade(q) } }))),
            React.createElement("span", null, "viel"))));
}
function CatPanel({ cats, onField, onAdd, onRemove }) {
    const [neu, setNeu] = useState("");
    const [farbe, setFarbe] = useState(PALETTE[0]);
    const [offen, setOffen] = useState(null);
    const keys = Object.keys(cats);
    return (React.createElement("div", { className: "pl-card rounded p-3 flex flex-col gap-3" },
        React.createElement("div", { className: "mono text-xs pl-muted uppercase tracking-widest" }, "Kategorien"),
        React.createElement("div", { className: "flex flex-col gap-2" }, keys.map((k) => (React.createElement("div", { key: k },
            React.createElement("div", { className: "flex items-center gap-2" },
                React.createElement("button", { onClick: () => setOffen(offen === k ? null : k), className: "w-6 h-6 rounded-sm shrink-0", style: { background: blockTon(cats[k].color).flaeche }, "aria-label": "Farbe \u00E4ndern" }),
                React.createElement("input", { value: cats[k].label, onChange: (e) => onField(k, "label", e.target.value), className: "pl-input px-2 py-1 rounded text-sm flex-1" }),
                keys.length > 1 && (React.createElement("button", { onClick: () => onRemove(k), className: "pl-muted px-1", "aria-label": "Kategorie l\u00F6schen" },
                    React.createElement(Trash2, { size: 13 })))),
            offen === k && (React.createElement("div", { className: "pl-rise grid gap-1 mt-2 pl-8", style: { gridTemplateColumns: "repeat(8,1fr)" } }, PALETTE.map((c) => (React.createElement("button", { key: c, onClick: () => { onField(k, "color", c); setOffen(null); }, className: "rounded-sm", style: {
                    height: 28, background: blockTon(c).flaeche,
                    border: grundton(cats[k].color) === c ? "2px solid var(--ink)" : "none",
                }, "aria-label": c }))))))))),
        React.createElement("div", { className: "border-t pl-hair pt-2 flex flex-col gap-2" },
            React.createElement("div", { className: "flex items-center gap-2" },
                React.createElement("span", { className: "w-6 h-6 rounded-sm shrink-0", style: { background: blockTon(farbe).flaeche } }),
                React.createElement("input", { value: neu, onChange: (e) => setNeu(e.target.value), onKeyDown: (e) => { if (e.key === "Enter" && neu.trim()) {
                        onAdd(neu.trim(), farbe);
                        setNeu("");
                    } }, placeholder: "Neue Kategorie", className: "pl-input px-2 py-1 rounded text-sm flex-1" }),
                React.createElement("button", { onClick: () => { if (neu.trim()) {
                        onAdd(neu.trim(), farbe);
                        setNeu("");
                    } }, className: "pl-btn px-2 rounded", "aria-label": "Anlegen" },
                    React.createElement(Plus, { size: 14 }))),
            React.createElement("div", { className: "grid gap-1", style: { gridTemplateColumns: "repeat(8,1fr)" } }, PALETTE.map((c) => (React.createElement("button", { key: c, onClick: () => setFarbe(c), className: "rounded-sm", style: {
                    height: 28, background: blockTon(c).flaeche,
                    border: farbe === c ? "2px solid var(--ink)" : "none",
                }, "aria-label": c })))))));
}
function StatusButtons({ onPick, current, size = "sm" }) {
    const opts = [
        { k: "done", icon: Check, color: lift("#1E6E5A"), label: "gemacht" },
        { k: "moved", icon: ArrowRight, color: lift("#8A4E1C"), label: "verschoben" },
        { k: "skipped", icon: X, color: lift("#A03A5E"), label: "ausgefallen" },
    ];
    const pick = (k) => {
        if (k === "done")
            buzz(14);
        else if (k)
            buzz(8);
        onPick(k);
    };
    return (React.createElement("div", { className: "flex gap-1" }, opts.map((o) => {
        const on = current === o.k;
        return (React.createElement("button", { key: o.k, onClick: () => pick(on ? null : o.k), className: `pl-btn rounded flex items-center justify-center gap-1 mono text-xs ${size === "sm" ? "px-1.5 py-1" : "px-2.5 py-1.5 flex-1"} ${on && o.k === "done" ? "pl-glow" : ""}`, style: on ? { background: satt(o.color), color: "#FFF", borderColor: satt(o.color) } : { color: lift(o.color), borderColor: "var(--line)" }, "aria-label": o.label },
            React.createElement(o.icon, { size: 13 }),
            size === "lg" && o.label));
    })));
}
function Metric({ label, value, color }) {
    return (React.createElement("div", null,
        React.createElement("div", { className: "mono text-xs pl-muted" }, label),
        React.createElement("div", { className: "mono text-sm font-medium", style: color ? { color } : {} }, value)));
}
function ReviewPanel({ stats, routines, yearGrid = [], onPickWeek, onStatus, onOpen, onDemo, onReset, onConfetti }) {
    const [confirm, setConfirm] = useState(null);
    const [zeige, setZeige] = useState("offen");
    const { planned, done, skipped, byCat, pending, alle, routineCount } = stats;
    const liste = zeige === "offen" ? pending : (alle || []);
    const quote = planned ? Math.round((done / planned) * 100) : 0;
    const cats = Object.keys(byCat).sort((a, b) => byCat[b].planned - byCat[a].planned);
    return (React.createElement("div", { className: "pl-card rounded p-3 flex flex-col gap-4" },
        React.createElement("div", null,
            React.createElement("div", { className: "flex items-center gap-1 mb-2" },
                React.createElement("span", { className: "mono text-xs pl-muted flex-1" },
                    zeige === "offen" ? "Offen (" + pending.length + ")" : "Alle Bl\u00F6cke (" + liste.length + ")"),
                [["offen", "offen"], ["alle", "alle"]].map(([k, lbl]) => (React.createElement("button", {
                    key: k, onClick: () => setZeige(k),
                    className: "pl-btn px-2 py-1 rounded mono text-xs",
                    style: zeige === k ? { background: "var(--ink)", color: "var(--card)", borderColor: "var(--ink)" } : {}
                }, lbl)))),
            liste.length === 0
                ? React.createElement("p", { className: "mono text-xs pl-muted py-1" },
                    zeige === "offen"
                        ? "Nichts offen \u2014 alles bewertet."
                        : "Diese Woche stehen keine eigenen Bl\u00F6cke im Plan.")
                : React.createElement("div", { className: "flex flex-col gap-1.5" }, liste.map((b) => (React.createElement("div", { key: b.id, className: "flex items-center gap-2" },
                    React.createElement("button", { onClick: () => onOpen && onOpen(b.id), className: "flex items-center gap-2 flex-1 min-w-0 text-left" },
                        React.createElement("span", { className: "w-1.5 h-1.5 rounded-full shrink-0", style: { background: lift(blockColor(b)) } }),
                        React.createElement("span", { className: "mono text-xs pl-muted shrink-0" },
                            DAY_NAMES[(new Date(b.day + "T00:00:00").getDay() + 6) % 7],
                            " ",
                            minsToLabel(b.start)),
                        React.createElement("span", {
                            className: "text-sm truncate flex-1",
                            style: { textDecoration: b.status === "skipped" ? "line-through" : "none", opacity: b.status ? 0.7 : 1 }
                        }, b.title || "Ohne Titel")),
                    React.createElement(StatusButtons, { current: b.status, onPick: (st) => onStatus(b.id, st) })))))),
        React.createElement("div", { className: "border-t pl-hair pt-3" },
            React.createElement("div", { className: "flex items-baseline justify-between mb-2" },
                React.createElement("span", { className: "mono text-xs pl-muted" }, "Diese Woche"),
                React.createElement("span", { className: "mono text-2xl font-medium", style: { color: lift(quote >= 70 ? "#1E6E5A" : quote >= 40 ? "#8A4E1C" : "#A03A5E") } },
                    quote,
                    "%")),
            React.createElement("div", { className: "grid grid-cols-3 gap-2 mb-3" },
                React.createElement(Metric, { label: "geplant", value: durLabel(planned) }),
                React.createElement(Metric, { label: "gemacht", value: durLabel(done), color: lift("#1E6E5A") }),
                React.createElement(Metric, { label: "ausgefallen", value: durLabel(skipped), color: lift("#A03A5E") })),
            cats.length === 0 ? (React.createElement("p", { className: "mono text-xs pl-muted" }, "Noch nichts geplant. Sobald Bl\u00F6cke im Raster stehen, siehst du hier, wie viel davon wirklich passiert ist.")) : (React.createElement("div", { className: "flex flex-col gap-2" }, cats.map((c) => {
                var _a, _b, _c;
                const p = byCat[c].planned, d = byCat[c].done;
                return (React.createElement("div", { key: c },
                    React.createElement("div", { className: "flex items-baseline justify-between mb-1" },
                        React.createElement("span", { className: "text-sm" }, ((_a = CATS[c]) === null || _a === void 0 ? void 0 : _a.label) || c),
                        React.createElement("span", { className: "mono text-xs pl-muted" },
                            durLabel(d),
                            " / ",
                            durLabel(p))),
                    React.createElement("div", { className: "h-2 rounded-full overflow-hidden", style: { background: hexA(satt(katFarbe(c)), 0.16) } },
                        React.createElement("div", { className: "h-2 rounded-full pl-bar", style: { width: `${p ? (d / p) * 100 : 0}%`, background: satt(katFarbe(c)) } }))));
            })))),
        yearGrid.length > 0 && (React.createElement("div", { className: "border-t pl-hair pt-3" },
            React.createElement(YearGrid, { weeks: yearGrid, onPick: onPickWeek }))),
        routines.length > 0 && (React.createElement("div", { className: "border-t pl-hair pt-3" },
            React.createElement("div", { className: "mono text-xs pl-muted mb-2" }, "Routinen"),
            React.createElement("div", { className: "flex flex-col gap-1" }, routines.map((r) => {
                var _a;
                return (React.createElement("div", { key: r.id, className: "flex items-center gap-2" },
                    React.createElement("span", { className: "w-1.5 h-1.5 rounded-full shrink-0", style: { background: lift(katFarbe(r.cat)) } }),
                    React.createElement("span", { className: "text-sm truncate flex-1" }, r.title),
                    React.createElement("div", { className: "flex gap-0.5" }, Array.from({ length: 7 }, (_, i) => {
                        var _a;
                        return (React.createElement("span", { key: i, className: "w-1.5 h-1.5 rounded-full", style: { background: i < (routineCount[r.id] || 0) ? lift(katFarbe(r.cat)) : "var(--line)" } }));
                    })),
                    React.createElement("span", { className: "mono text-xs pl-muted w-6 text-right" },
                        routineCount[r.id] || 0,
                        "\u00D7")));
            })))),
        React.createElement("div", { className: "border-t pl-hair pt-3" },
            React.createElement("div", { className: "flex items-baseline justify-between mb-2" },
                React.createElement("span", { className: "mono text-xs pl-muted" }, "Ausprobieren"),
                React.createElement("span", { className: "mono text-xs pl-muted" },
                    APP_VERSION,
                    /* Damit sich ohne Raten sagen lässt, ob die eigene App
                       läuft oder doch der Browser - genau daran hing die
                       Anmeldung. */
                    inPlanerApp() ? " · als App" : istAndroid() ? " · im Browser" : "")),
            React.createElement("div", { className: "flex flex-wrap gap-1" },
                React.createElement("button", { onClick: onConfetti, className: "pl-btn px-2 py-1 rounded mono text-xs" }, "Konfetti"),
                React.createElement("button", { onClick: () => setConfirm(confirm === "demo" ? null : "demo"), className: "pl-btn px-2 py-1 rounded mono text-xs" }, "Beispieldaten"),
                React.createElement("button", { onClick: () => setConfirm(confirm === "reset" ? null : "reset"), className: "pl-btn px-2 py-1 rounded mono text-xs", style: { color: lift("#A03A5E") } }, "Zur\u00FCcksetzen")),
            confirm && (React.createElement("div", { className: "pl-rise mt-2 flex items-center gap-2" },
                React.createElement("span", { className: "mono text-xs flex-1", style: { color: lift("#A03A5E") } }, confirm === "demo"
                    ? "Ersetzt alles, was du bisher eingetragen hast."
                    : "Löscht alle Blöcke, Projekte, Routinen und Vorlagen."),
                React.createElement("button", { onClick: () => { if (confirm === "demo") {
                        onDemo();
                    }
                    else {
                        onReset();
                    } setConfirm(null); }, className: "px-2 py-1 rounded mono text-xs", style: { background: satt("#A03A5E"), color: "#FFF" } }, "Ja, machen"),
                React.createElement("button", { onClick: () => setConfirm(null), className: "pl-btn px-2 py-1 rounded mono text-xs" }, "Abbrechen"))))));
}
/* ════════════════ Einplanen ════════════════ */
function slotSuggestions(gaps, dur) {
    const out = [];
    for (const g of gaps) {
        const end = g.start + g.dur;
        if (g.dur < dur)
            continue;
        let t = g.start;
        while (t + dur <= end) {
            out.push({ start: t, gapEnd: end });
            t = t % 30 === 0 ? t + 30 : Math.ceil(t / 30) * 30;
        }
    }
    return out.sort((a, b) => a.start - b.start);
}
function ScheduleSheet({ item, weekStart: initialWeek, todayKey, gapsFor, blocksFor, onConfirm, onManual, onClose }) {
    var _a, _b, _c;
    const [dur, setDur] = useState(item.est || 60);
    const [week, setWeek] = useState(initialWeek);
    const [day, setDay] = useState(() => {
        const keys = Array.from({ length: 7 }, (_, i) => dayKey(addDays(initialWeek, i)));
        return keys.includes(todayKey) ? todayKey : keys[0];
    });
    const [showAll, setShowAll] = useState(false);
    const [custom, setCustom] = useState(null);
    const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(week, i)), [week]);
    const suggestions = useMemo(() => slotSuggestions(gapsFor(day), dur), [day, dur, gapsFor]);
    const shown = showAll ? suggestions : suggestions.slice(0, 8);
    const c = satt(katFarbe(item.cat));
    const jumpWeek = (dir) => {
        const nw = addDays(week, dir * 7);
        setWeek(nw);
        setDay(dayKey(addDays(nw, (new Date(day + "T00:00:00").getDay() + 6) % 7)));
        setShowAll(false);
        setCustom(null);
    };
    const customStart = custom !== null && custom !== void 0 ? custom : ((_c = (_b = suggestions[0]) === null || _b === void 0 ? void 0 : _b.start) !== null && _c !== void 0 ? _c : 9 * 60);
    const lage = useMemo(() => gehtSichAus(blocksFor(day), customStart, dur), [blocksFor, day, customStart, dur]);
    const tagDanach = tagesLauf([...blocksFor(day), { start: customStart, dur: dur }], -1).minuten;
    useEffect(() => {
        const prev = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => { document.body.style.overflow = prev; };
    }, []);
    return (React.createElement("div", { className: "fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-6", style: { background: "var(--schleier)" }, onClick: onClose },
        React.createElement("div", { className: "pl-sheet pl-rise w-full md:max-w-md rounded-t-lg md:rounded-lg flex flex-col", style: { maxHeight: "90vh" }, onClick: (e) => e.stopPropagation() },
            React.createElement("div", { className: "shrink-0 p-4 pb-3 flex flex-col gap-3" },
                React.createElement("div", { className: "flex items-start justify-between gap-2" },
                    React.createElement("div", { className: "min-w-0" },
                        React.createElement("div", { className: "mono text-xs pl-muted" }, "Einplanen"),
                        React.createElement("div", { className: "text-lg font-medium truncate", style: { color: lift(c) } }, item.title)),
                    React.createElement("button", { onClick: onClose, className: "pl-muted shrink-0 p-1", "aria-label": "Schlie\u00DFen" },
                        React.createElement(X, { size: 18 }))),
                React.createElement("div", { className: "flex items-center gap-2" },
                    React.createElement("span", { className: "mono text-xs pl-muted" }, "Dauer"),
                    React.createElement("div", { className: "flex gap-1 flex-1" }, [30, 60, 90, 120, 180].map((m) => (React.createElement("button", { key: m, onClick: () => { setDur(m); setShowAll(false); }, className: "pl-btn flex-1 py-1.5 rounded mono text-xs", style: dur === m ? { background: c, color: "#FFF", borderColor: c } : {} }, m >= 60 ? `${m / 60}h` : `${m}m`))))),
                React.createElement("div", null,
                    React.createElement("div", { className: "flex items-center justify-between mb-1" },
                        React.createElement("button", { onClick: () => jumpWeek(-1), className: "pl-btn px-2 py-1 rounded", "aria-label": "Woche zur\u00FCck" },
                            React.createElement(ChevronLeft, { size: 14 })),
                        React.createElement("span", { className: "mono text-xs pl-muted" },
                            "KW ",
                            isoWeek(week),
                            " \u00B7 ",
                            week.getDate(),
                            ".",
                            pad(week.getMonth() + 1),
                            "."),
                        React.createElement("button", { onClick: () => jumpWeek(1), className: "pl-btn px-2 py-1 rounded", "aria-label": "Woche vor" },
                            React.createElement(ChevronRight, { size: 14 }))),
                    React.createElement("div", { className: "grid grid-cols-7 gap-1" }, days.map((d, i) => {
                        const k = dayKey(d);
                        const on = k === day;
                        const free = slotSuggestions(gapsFor(k), dur).length;
                        return (React.createElement("button", { key: k, onClick: () => { setDay(k); setShowAll(false); setCustom(null); }, className: "py-1.5 rounded text-center", style: {
                                background: on ? c : "transparent",
                                color: on ? "#FFF" : free ? "var(--ink)" : "var(--muted)",
                                border: `1px solid ${on ? c : k === todayKey ? "var(--muted)" : "var(--line)"}`,
                                opacity: free ? 1 : 0.45,
                            } },
                            React.createElement("div", { className: "mono text-xs" }, DAY_NAMES[i]),
                            React.createElement("div", { className: "mono text-sm" }, d.getDate())));
                    })))),
            React.createElement("div", { className: "pl-scroll overscroll-contain flex-1 min-h-0 overflow-y-auto px-4" },
                React.createElement("div", { className: "mono text-xs pl-muted mb-1" },
                    "Freie Startzeiten ",
                    suggestions.length > 0 && `(${suggestions.length})`),
                suggestions.length === 0 ? (React.createElement("p", { className: "mono text-xs pl-muted py-2" },
                    "An diesem Tag ist kein Fenster von ",
                    durLabel(dur),
                    " frei. W\u00E4hl einen anderen Tag oder eine k\u00FCrzere Dauer \u2014 oder stell unten eine Zeit von Hand ein.")) : (React.createElement("div", { className: "grid grid-cols-2 gap-1 pb-1" },
                    shown.map((s) => (React.createElement("button", { key: s.start, onClick: () => onConfirm(day, s.start, dur), className: "pl-btn px-2 py-2 rounded text-left shrink-0" },
                        React.createElement("div", { className: "mono text-sm font-medium" }, minsToLabel(s.start)),
                        React.createElement("div", { className: "mono text-xs pl-muted" },
                            "bis ",
                            minsToLabel(s.start + dur))))),
                    suggestions.length > shown.length && (React.createElement("button", { onClick: () => setShowAll(true), className: "mono text-xs pl-muted py-2 col-span-2" },
                        suggestions.length - shown.length,
                        " weitere anzeigen"))))),
            React.createElement("div", { className: "shrink-0 p-4 pt-3 border-t pl-hair flex flex-col gap-2" },
                React.createElement("div", { className: "flex items-center gap-2" },
                    React.createElement("div", { className: "flex-1", title: "Zeit antippen und direkt eintippen, z. B. 1430" },
                        React.createElement(TimeField, { value: customStart, onChange: setCustom })),
                    React.createElement("button", { onClick: () => onConfirm(day, customStart, dur), className: "px-5 rounded-full font-semibold", style: { background: "var(--ink)", color: "var(--card)", height: 46 } }, "Setzen")),
                /* Die Antwort auf die eine Frage, die man beim Einplanen hat */
                React.createElement("div", { className: "flex items-center gap-2", "aria-live": "polite" },
                    React.createElement("div", { className: "flex-1 min-w-0 text-sm" },
                        React.createElement("b", null, lage.frei ? "Geht sich aus." : "Geht sich nicht aus."),
                        React.createElement("div", { className: "pl-muted" }, lage.frei
                            ? TAGE_LANG[wochentagIdx(new Date(day + "T00:00:00"))] + " wächst auf " + stundenText(tagDanach)
                            : "Bis " + zeitKurz(lage.bis) + " ist " + (lage.wer.title || "etwas anderes") + ". Setzen geht trotzdem.")),
                    lage.danach !== null && React.createElement("button", { onClick: () => setCustom(lage.danach), className: "pl-btn px-3 py-2.5 rounded text-sm font-medium shrink-0" }, "Auf " + zeitKurz(lage.danach))),
                React.createElement("button", { onClick: () => onManual(dur), className: "pl-btn w-full px-3 py-2 rounded mono text-xs" }, "Lieber selbst ins Raster tippen")))));
}
/* ════════════════ Zeitfeld ════════════════ */
function parseTime(raw) {
    const t = String(raw).trim().replace(/[.,\s]/g, ":");
    let h, m;
    if (t.includes(":")) {
        const [a, b] = t.split(":");
        h = parseInt(a, 10);
        m = parseInt(b || "0", 10);
    }
    else if (/^\d{3,4}$/.test(t)) {
        h = parseInt(t.slice(0, t.length - 2), 10);
        m = parseInt(t.slice(-2), 10);
    }
    else if (/^\d{1,2}$/.test(t)) {
        h = parseInt(t, 10);
        m = 0;
    }
    else
        return null;
    if (isNaN(h) || isNaN(m) || h < 0 || h > 23 || m < 0 || m > 59)
        return null;
    return h * 60 + m;
}
function TimeField({ value, onChange, color = "var(--ink)", step = SLOT }) {
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState("");
    const [dir, setDir] = useState("up");
    const inputRef = useRef(null);
    useEffect(() => { var _a; if (editing)
        (_a = inputRef.current) === null || _a === void 0 ? void 0 : _a.focus(); }, [editing]);
    const bump = (delta) => {
        setDir(delta > 0 ? "up" : "down");
        onChange(Math.max(0, Math.min(23 * 60 + 45, value + delta)));
        buzz(6);
    };
    const finish = () => {
        const parsed = parseTime(draft);
        if (parsed !== null) {
            setDir(parsed >= value ? "up" : "down");
            onChange(parsed);
            buzz(10);
        }
        setEditing(false);
    };
    const hh = pad(Math.floor(value / 60));
    const mm = pad(value % 60);
    const roll = dir === "up" ? "pl-roll-up" : "pl-roll-down";
    const mitte = { flex: 1, minWidth: 64, height: 46, fontSize: 18, fontWeight: 700, color: color };
    return (React.createElement("div", { className: "pl-feld" },
        React.createElement("button", { onClick: () => bump(-step), className: "pl-schritt", "aria-label": "fr\u00FCher" }, "\u2212"),
        editing ? (React.createElement("input", { ref: inputRef, value: draft, inputMode: "numeric", onChange: (e) => setDraft(e.target.value), onBlur: finish, onKeyDown: (e) => { if (e.key === "Enter")
                finish(); if (e.key === "Escape")
                setEditing(false); }, placeholder: "14:30", "aria-label": "Uhrzeit", className: "mono text-center", style: {
                ...mitte, width: 64, background: "transparent", border: "none", outline: "none",
                boxShadow: "inset 0 -2px 0 var(--fokus)",
            } })) : (React.createElement("button", { onClick: () => { setDraft(`${hh}:${mm}`); setEditing(true); }, className: "mono flex items-center justify-center", style: mitte, title: "Antippen zum Eingeben" },
            React.createElement("span", { className: "pl-digits" },
                React.createElement("span", { key: hh, className: roll }, hh)),
            React.createElement("span", { style: { padding: "0 1px" } }, ":"),
            React.createElement("span", { className: "pl-digits" },
                React.createElement("span", { key: mm, className: roll }, mm)))),
        React.createElement("button", { onClick: () => bump(step), className: "pl-schritt", "aria-label": "sp\u00E4ter" }, "+")));
}
/* ════════════════ Termin-Detail ════════════════ */
function relTime(block, now) {
    const base = new Date(block.day + "T00:00:00");
    if (block.allDay) {
        /* Ganztägiges zählt in Tagen, nicht in Stunden seit Mitternacht */
        const bisHeute = (d) => Math.round((d - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
        const hin = bisHeute(base), rest = bisHeute(addDays(base, spanTage(block) - 1));
        if (hin > 0)
            return { label: hin === 1 ? "morgen" : `in ${hin} Tagen` };
        if (rest < 0)
            return { label: rest === -1 ? "seit gestern vorbei" : `vor ${-rest} Tagen`, past: true };
        return { label: rest ? `noch ${rest + 1} Tage` : hin ? "letzter Tag" : "heute" };
    }
    const start = new Date(base);
    start.setMinutes(block.start);
    const end = new Date(base);
    end.setMinutes(block.start + block.dur);
    const ms = start - now;
    if (now >= start && now < end) {
        return { label: `läuft · noch ${durLabel(Math.round((end - now) / 60000))}`, live: true };
    }
    if (ms > 0) {
        const m = Math.round(ms / 60000);
        if (m < 60)
            return { label: `beginnt in ${m} min` };
        if (m < 60 * 24)
            return { label: `beginnt in ${durLabel(m)}` };
        const tage = Math.round((base - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
        return { label: tage <= 1 ? "morgen" : `in ${tage} Tagen` };
    }
    const m = Math.round((now - end) / 60000);
    if (m < 60)
        return { label: `vor ${m} min vorbei`, past: true };
    if (m < 60 * 24)
        return { label: `vor ${durLabel(m)} vorbei`, past: true };
    const her = Math.round(m / 60 / 24);
    return { label: her === 1 ? "vor einem Tag" : `vor ${her} Tagen`, past: true };
}
/* Ort, Notiz und eine eigene Farbe für einen Eintrag.

   Ein Eintrag hatte bisher nur Titel, Beginn, Dauer und Kategorie. Für
   eine Lehrveranstaltung fehlte damit das Wichtigste: in welchem Raum
   sie stattfindet.

   Geschrieben wird erst beim Verlassen des Feldes, nicht bei jedem
   Tastendruck - sonst landete jeder einzelne Buchstabe im Verlauf für
   "Rückgängig" und ginge in den Abgleich. */
function BlockZusatz({ block, farbe, onSave, onKurs }) {
    const [offen, setOffen] = useState(false);
    const [ort, setOrt] = useState(block.ort || "");
    const [notiz, setNotiz] = useState(block.notiz || "");
    useEffect(() => { setOrt(block.ort || ""); setNotiz(block.notiz || ""); }, [block.id]);

    /* Ein Termin aus Google wird bei jedem Abgleich neu geholt. Was hier
       geändert wird, kann deshalb nicht am Termin hängen, sondern liegt
       unter dem Namen der Lehrveranstaltung - und gilt damit für alle
       Termine desselben Namens. Für eine Vorlesung ist genau das
       gewollt. */
    const fremd = !!block.external;
    const schreiben = (patch) => fremd
        ? onKurs(block.title, patch)
        : onSave({ ...patch, synced: false });
    const sichern = (feld, wert) => {
        if ((block[feld] || "") === wert)
            return;
        schreiben({ [feld]: wert });
    };
    /* Ein Raum, den Google mitliefert, bleibt stehen - er wäre nach dem
       nächsten Abgleich ohnehin wieder da. Fehlt er, darf man ihn selbst
       eintragen. */
    const ortFest = fremd && !!block.ort && !block.ortEigen;
    return (React.createElement("div", { className: "flex flex-col gap-2" },
        /* Die Beschreibung aus dem Kalender steht nur da - geändert wird
           sie dort, nicht hier. Sonst wäre sie beim nächsten Abgleich
           wieder überschrieben. */
        block.beschreibung && React.createElement("div", { className: "rounded px-3 py-2", style: {
                background: "var(--card)", border: "1px solid var(--line)",
            } },
            React.createElement("div", { className: "text-xs pl-muted", style: { marginBottom: 4 } },
                "Aus dem Kalender"),
            React.createElement("p", { className: "text-sm leading-relaxed", style: {
                    whiteSpace: "pre-wrap", wordBreak: "break-word",
                } }, block.beschreibung)),
        React.createElement("div", { className: "flex items-center gap-2" },
            React.createElement(OrtIcon, { size: 14, style: { color: "var(--muted)", flexShrink: 0 } }),
            ortFest
                ? React.createElement("span", { className: "text-sm break-words" }, block.ort)
                : React.createElement("input", {
                    value: ort,
                    onChange: (e) => setOrt(e.target.value),
                    onBlur: () => sichern("ort", ort.trim()),
                    onKeyDown: (e) => { if (e.key === "Enter") e.target.blur(); },
                    placeholder: "Raum oder Ort — z. B. HS 3",
                    className: "pl-input px-2 py-1.5 rounded text-sm flex-1",
                })),
        React.createElement("textarea", {
            value: notiz,
            onChange: (e) => setNotiz(e.target.value),
            onBlur: () => sichern("notiz", notiz.trim()),
            placeholder: "Notiz — Vortragende, Unterlagen, was mitzubringen ist …",
            rows: 2,
            className: "pl-input px-2 py-1.5 rounded text-sm",
            style: { resize: "vertical" },
        }),
        React.createElement("div", { className: "flex items-center gap-2" },
            React.createElement("span", { className: "mono text-xs pl-muted" }, "Farbe"),
            React.createElement("button", {
                onClick: () => setOffen(!offen),
                className: "w-6 h-6 rounded-sm shrink-0",
                style: { background: blockTon(farbe).flaeche },
                "aria-label": "Farbe ändern",
            }),
            block.color && React.createElement("button", {
                onClick: () => { schreiben({ color: null }); setOffen(false); },
                className: "pl-btn px-2 py-1 rounded mono text-xs",
            }, fremd ? "wieder wie im Kalender" : "wieder wie die Kategorie")),
        offen && React.createElement("div", { className: "pl-rise grid gap-1", style: { gridTemplateColumns: "repeat(8,1fr)" } },
            PALETTE.map((c) => React.createElement("button", {
                key: c,
                onClick: () => { schreiben({ color: c }); setOffen(false); },
                className: "rounded-sm",
                style: { background: blockTon(c).flaeche, height: 30, border: c === grundton(farbe) ? "2px solid var(--ink)" : "none" },
                "aria-label": "Farbe " + c,
            }))),
        /* Ohne diesen Satz wäre es verwirrend: Man ändert einen Termin
           und plötzlich sehen alle gleichnamigen anders aus. */
        fremd && React.createElement("p", { className: "mono text-xs pl-muted leading-relaxed" },
            "Gilt für alle Termine mit dem Namen „", block.title, "\" — Kalendertermine werden bei jedem Abgleich neu geholt, deshalb merkt sich der Planer das am Namen.")));
}

/* ── Die Einheit direkt am Termin eintragen ─────────────────
   Nach dem Bouldern steht man mit dem Handy in der Hand da und will
   zwei Dinge festhalten: wie es lief und was auf der Stange lag. Bisher
   hieß das: Bereich wechseln, Tag suchen, eintragen - drei Schritte,
   von denen keiner etwas mit dem Termin zu tun hat, den man gerade
   angetippt hat. Also hängt das Protokoll jetzt am Termin selbst.

   Welche Einheit gemeint ist, weiß der Termin meist selbst (trainId).
   Weiß er es nicht - etwa bei einem Termin, der schlicht "Bouldern"
   heißt -, wird gefragt statt geraten: ein falsch zugeordneter Tag
   verfälscht den ganzen Zyklus. */
function BlockTraining({ block, training, onLog, onToggleEx, onWeight, onEditSession, onRemoveSession }) {
    const t = training || initTraining();
    const typen = t.types || [];
    const ty = trainingTypFuerBlock(t, block);
    const amTag = (t.sessions || []).filter((s) => s.date === block.day);
    /* Zum Termin gehört die Einheit desselben Tages. Ist der Tag am
       Termin bekannt, muss sie auch von diesem Typ sein - sonst würde
       ein Krafttag die Einheit eines Boulderabends übernehmen. */
    const s = ty ? amTag.find((x) => x.typeId === ty.id) || null : (amTag[0] || null);
    const sTy = s ? typen.find((x) => x.id === s.typeId) || null : null;
    const kurz = (name) => String(name || "").split("·")[0].trim();
    if (s && sTy) {
        return (React.createElement("div", { className: "rounded px-3 pt-2.5 pb-0.5 flex flex-col gap-1", style: {
                background: hexA(sTy.color, 0.1), border: "1px solid " + hexA(sTy.color, 0.32),
            } },
            React.createElement("div", { className: "flex items-baseline gap-2" },
                React.createElement("span", { className: "mono text-xs flex-1 truncate", style: { color: getoent(sTy.color, 0.1).color } }, "Eingetragen · " + kurz(sTy.name)),
                React.createElement("span", { className: "mono text-xs", style: { color: getoent(sTy.color, 0.1).color } },
                    "RPE ",
                    s.rpe || 3)),
            React.createElement(EinheitProtokoll, {
                t: t, s: s, ty: sTy,
                onToggleEx: onToggleEx, onWeight: onWeight,
                onEditSession: onEditSession, onRemoveSession: onRemoveSession,
            })));
    }
    if (ty) {
        return (React.createElement("button", { onClick: () => onLog(ty.id, block.day), className: "px-3 py-2.5 rounded flex items-center justify-center gap-1.5 mono text-xs", style: { background: satt(ty.color), color: "#FFF" } },
            React.createElement(Plus, { size: 13 }),
            "eintragen, wie's lief"));
    }
    if (!typen.length)
        return null;
    return (React.createElement("div", { className: "flex flex-col gap-1.5" },
        React.createElement("div", { className: "mono text-xs pl-muted" }, "Welche Einheit war das?"),
        React.createElement("div", { className: "flex flex-wrap gap-1.5" }, typen.map((x) => (React.createElement("button", { key: x.id, onClick: () => onLog(x.id, block.day), className: "px-3 py-2 rounded mono text-xs flex items-center gap-1.5", style: { ...getoent(x.color, 0.16), border: "1px solid " + hexA(x.color, 0.4) } },
            React.createElement(Plus, { size: 12 }),
            kurz(x.name)))))));
}
function BlockDetail({ block, frisch, nachbarn, now, projects, todo, training, onLogTraining, onToggleEx, onWeight, onEditSession, onRemoveSession, onClose, onEdit, onStatus, onDelete, onSync, onSave, onKurs, onFocus, onMakeTodo, syncing }) {
    var _a, _b, _c;
    const [confirmDel, setConfirmDel] = useState(false);
    const roh = blockColor(block);
    const c = satt(roh);
    const d = new Date(block.day + "T00:00:00");
    const rel = relTime(block, now);
    const project = projects.find((p) => p.id === block.projectId);
    /* Ob er sich ausgeht, interessiert nur, solange er noch kommt */
    const lage = block.external || block.allDay || block.status || rel.past ? null
        : gehtSichAus(nachbarn || [], block.start, block.dur, block.id);
    useEffect(() => {
        const prev = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => { document.body.style.overflow = prev; };
    }, []);
    return (React.createElement("div", { className: "fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-6", style: { background: "var(--schleier)" }, onClick: onClose },
        React.createElement("div", { className: "pl-sheet pl-zoom pl-scroll overscroll-contain w-full md:max-w-md rounded-t-lg md:rounded-lg overflow-y-auto", style: { maxHeight: "88vh" }, onClick: (e) => e.stopPropagation() },
            React.createElement("div", { style: { background: blockTon(roh).fertig }, className: "pl-tonkopf px-5 pt-4 pb-4" },
                React.createElement("div", { className: "flex items-start justify-between gap-3" },
                    React.createElement("div", { className: "min-w-0" },
                        React.createElement("div", { className: "flex items-center gap-1.5 text-sm font-medium", style: { color: lift(roh) } },
                            React.createElement(Gipfelchen, { farbe: roh, breit: 24 }),
                            block.external ? (block.calLabel ? "aus " + block.calLabel : "aus Google Kalender") : (_a = CATS[block.cat]) === null || _a === void 0 ? void 0 : _a.label),
                        React.createElement("h2", { className: "text-2xl font-semibold leading-tight mt-1 break-words" }, block.title || "Ohne Titel")),
                    React.createElement("button", { onClick: onClose, className: "pl-muted shrink-0 p-1", "aria-label": "Schlie\u00DFen" },
                        React.createElement(X, { size: 20 }))),
                block.external || block.allDay ? (React.createElement("div", { className: "mono text-3xl font-semibold mt-3" }, block.allDay ? (spanTage(block) > 1 ? spanTage(block) + " Tage" : "ganztägig")
                    : zeitKurz(block.start) + " – " + zeitKurz(block.start + block.dur))) : (React.createElement("div", { className: "mt-3 flex gap-3" },
                    React.createElement("div", { className: "flex-1 min-w-0" },
                        React.createElement("div", { className: "text-xs pl-muted mb-1" }, "Beginn"),
                        React.createElement(TimeField, { value: block.start, onChange: (v) => onSave({ start: v }) })),
                    React.createElement("div", { className: "flex-1 min-w-0" },
                        React.createElement("div", { className: "text-xs pl-muted mb-1" }, "Dauer"),
                        React.createElement(Stepper, { value: durLabel(block.dur), weniger: "k\u00FCrzer", mehr: "l\u00E4nger",
                            onMinus: () => onSave({ dur: Math.max(15, block.dur - SLOT) }),
                            onPlus: () => onSave({ dur: Math.min(8 * 60, block.dur + SLOT) }) })))),
                React.createElement("div", { className: "mt-3 flex flex-wrap items-center justify-between gap-2" },
                    React.createElement("div", { className: "mono text-sm" },
                        TAGE_LANG[wochentagIdx(d)] + ", " + d.getDate() + ". " + MONATE[d.getMonth()],
                        React.createElement("span", { className: "pl-muted" }, block.external || block.allDay ? "" : " · bis " + zeitKurz(block.start + block.dur))),
                    React.createElement("div", { className: "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full mono text-xs", style: {
                            background: rel.live ? c : "var(--card)",
                            color: rel.live ? "#FFF" : "var(--muted)",
                        } },
                        rel.live && React.createElement("span", { className: "pl-pulse w-1.5 h-1.5 rounded-full", style: { background: "#FFF" } }),
                        rel.label)),
                lage && !lage.frei && React.createElement("div", { className: "mt-2 flex items-center gap-3 text-sm" },
                    React.createElement("span", { className: "flex-1 min-w-0" },
                        "Bis " + zeitKurz(lage.bis) + " ist " + (lage.wer.title || "etwas anderes") + "."),
                    lage.danach !== null && React.createElement("button", { onClick: () => onSave({ start: lage.danach, synced: false }), className: "pl-btn px-3 py-2 rounded text-sm font-medium shrink-0" }, "Auf " + zeitKurz(lage.danach))),
                lage && lage.frei && frisch && React.createElement("div", { className: "mt-2 text-sm" },
                    React.createElement("b", null, "Geht sich aus. "),
                    TAGE_LANG[wochentagIdx(d)] + " wächst auf " + stundenText(tagesLauf(nachbarn || [], -1).minuten)),
                /* Über mehrere Tage — direkt hier, nicht erst im Bearbeiten-Sheet.
                   Gefragt wird nach dem Enddatum, nicht nach einer Anzahl Tage:
                   bei einem Urlaub weiß man, wann er endet, nicht wie viele
                   Tage das sind. */
                !block.external && (React.createElement("div", { className: "mt-3" }, block.allDay
                    ? (React.createElement("div", { className: "flex flex-wrap items-end gap-3" },
                        React.createElement("div", null,
                            React.createElement("div", { className: "mono text-xs pl-muted mb-1" }, "Läuft bis"),
                            React.createElement("input", { type: "date", value: spanEnde(block), min: block.day, max: spanMaxEnde(block), onChange: (e) => onSave((b) => ({ days: tageBis(b.day, e.target.value), synced: false })), className: "pl-input px-2 py-2 rounded mono text-sm", style: { width: 168 } }),
                            React.createElement("div", { className: "mono text-xs pl-muted mt-1" }, spanTage(block) === 1
                                ? "nur an diesem Tag"
                                : spanTage(block) + " Tage")),
                        React.createElement("button", { onClick: () => onSave({ allDay: false, days: 1, start: 9 * 60, dur: 60, synced: false }), className: "pl-btn px-3 py-2 rounded mono text-xs" }, "mit Uhrzeit")))
                    : (React.createElement("button", { onClick: () => onSave({ allDay: true, days: 1, start: 0, dur: 0, synced: false }), className: "pl-btn px-3 py-2 rounded flex items-center gap-2 mono text-xs" },
                        React.createElement(Calendar, { size: 13 }),
                        "Ganztägig / über mehrere Tage"))))),
            React.createElement("div", { className: "p-5 flex flex-col gap-4" },
                React.createElement(BlockZusatz, { block: block, farbe: roh, onSave: onSave, onKurs: onKurs }),
                /* Bei einem Trainingstermin steht das Protokoll ganz oben:
                   wer ihn antippt, kommt zu neunzig Prozent deswegen. */
                !block.external && onLogTraining && istTrainingsBlock(block, training) && (React.createElement(BlockTraining, {
                    block: block, training: training, onLog: onLogTraining,
                    onToggleEx: onToggleEx, onWeight: onWeight,
                    onEditSession: onEditSession, onRemoveSession: onRemoveSession,
                })),
                (project || block.tplId || block.synced || block.external || todo) && (React.createElement("div", { className: "flex flex-wrap gap-1.5" },
                    project && (React.createElement("span", { className: "px-2 py-1 rounded mono text-xs", style: { border: `1px solid ${hexA(lift(katFarbe(project.cat)), .5)}`, color: lift(katFarbe(project.cat)) } }, project.title)),
                    todo && (React.createElement("span", {
                        className: "px-2 py-1 rounded mono text-xs flex items-center gap-1",
                        style: { border: "1px solid " + lift("#1E6E5A"), color: lift("#1E6E5A") }
                    }, React.createElement(List, { size: 11 }), todo.done ? "To-do erledigt" : "als To-do")),
                                        block.tplId && (React.createElement("span", { className: "pl-btn px-2 py-1 rounded mono text-xs flex items-center gap-1" },
                        React.createElement(Repeat, { size: 11 }),
                        " jede Woche")),
                    block.synced && (React.createElement("span", { className: "px-2 py-1 rounded mono text-xs flex items-center gap-1", style: { border: "1px solid " + lift("#1E6E5A"), color: lift("#1E6E5A") } },
                        React.createElement(Check, { size: 11 }),
                        " im Kalender")))),
                !block.external && (React.createElement(React.Fragment, null,
                    React.createElement("div", null,
                        React.createElement("div", { className: "mono text-xs pl-muted mb-1.5" }, "Wie ist es gelaufen?"),
                        React.createElement(StatusButtons, { current: block.status, size: "lg", onPick: (s) => onStatus(s) })),
                    /* Zwei Zeilen: Am Handy passten fünf Knöpfe nie in eine
                       Reihe. Oben das Wichtigste und der Papierkorb,
                       darunter gleich breit, was seltener gebraucht wird. */
                    React.createElement("div", { className: "flex flex-col gap-2 pt-1" },
                        React.createElement("div", { className: "flex gap-2" },
                            React.createElement("button", { onClick: onEdit, className: "flex-1 px-3 py-3 rounded text-sm font-semibold", style: block.title
                                    ? { background: "var(--ink)", color: "var(--card)" }
                                    : { background: c, color: "#FFF" } }, block.title ? "Titel & Kategorie" : "Titel eintragen"),
                            React.createElement("button", { onClick: () => { if (confirmDel) {
                                    onDelete();
                                }
                                else {
                                    setConfirmDel(true);
                                } }, "aria-label": confirmDel ? "Wirklich löschen" : "Löschen", className: "pl-btn px-4 rounded flex items-center gap-1.5 text-sm", style: confirmDel
                                    ? { background: satt("#A03A5E"), color: "#FFF", borderColor: satt("#A03A5E") }
                                    : { color: lift("#A03A5E"), borderColor: hexA(lift("#A03A5E"), .5) } },
                                React.createElement(Trash2, { size: 15 }),
                                confirmDel && "sicher?")),
                        React.createElement("div", { className: "flex gap-2" },
                            !todo && onMakeTodo && (React.createElement("button", {
                                onClick: () => onMakeTodo(block),
                                className: "pl-btn flex-1 px-2 py-2.5 rounded flex items-center justify-center gap-1.5 text-sm",
                                title: "Diesen Termin zusätzlich als Aufgabe führen"
                            },
                                React.createElement(List, { size: 15 }),
                                "To-do")),
                            onFocus && !block.allDay && (React.createElement("button", { onClick: () => onFocus(block), className: "pl-btn flex-1 px-2 py-2.5 rounded flex items-center justify-center gap-1.5 text-sm" },
                                React.createElement(Timer, { size: 15 }),
                                "Fokus")),
                            React.createElement("button", { onClick: onSync, disabled: syncing || block.synced, className: "pl-btn flex-1 px-2 py-2.5 rounded flex items-center justify-center gap-1.5 text-sm", style: block.synced ? { color: lift("#1E6E5A"), borderColor: hexA(lift("#1E6E5A"), .5) } : {} },
                                React.createElement(UploadCloud, { size: 15 }),
                                block.synced ? "gesichert" : "Kalender"))))),
                /* Fr\u00FCher stand hier "l\u00E4sst sich hier nicht \u00E4ndern". Seit
                   Farbe und Notiz unter dem Namen der Lehrveranstaltung
                   liegen, stimmt das nicht mehr - Zeit und Titel kommen
                   aber weiterhin aus Google. */
                block.external && (React.createElement("p", { className: "mono text-xs pl-muted leading-relaxed" }, "Titel, Zeit, Raum und Beschreibung kommen aus deinem Google Kalender und werden dort ge\u00E4ndert. Farbe und Notiz geh\u00F6ren dir."))))));
}
/* ════════════════ Block-Editor ════════════════ */
function BlockEditor({ block, onClose, onSave, onDelete, onSync, onRepeat, projects = [], syncing }) {
    var _a;
    const [title, setTitle] = useState(block.title || "");
    const [cat, setCat] = useState(block.cat || "fokus");
    const [start, setStart] = useState(block.start);
    const [dur, setDur] = useState(block.dur);
    /* Tage direkt aus dem Block lesen - ein eigener Zustand daneben würde
       bei schnellen Klicks auseinanderlaufen */
    const tage = spanTage(block);
    const ganztags = !!block.allDay;
    /* Alles wird sofort gesichert - Schliessen darf nichts verlieren */
    const von = new Date(block.day + "T00:00:00");
    const vonLabel = `${DAY_NAMES[wochentagIdx(von)]} ${von.getDate()}. ${MONATE[von.getMonth()]}`;
    const saveTitle = () => onSave({ title: title.trim() || "Ohne Titel" });
    const setCatLive = (v) => { setCat(v); onSave({ cat: v }); };
    const setStartLive = (v) => { setStart(v); onSave({ start: v }); };
    const setDurLive = (v) => { setDur(v); onSave({ dur: v }); };
    /* Ganztägig heißt: keine Uhrzeit, keine Minuten. Damit zählt der
       Eintrag nicht in die geplante Zeit des Tages hinein. */
    const setGanztags = (an) => {
        if (an) {
            setStart(0);
            setDur(0);
            onSave({ allDay: true, days: Math.max(1, tage), start: 0, dur: 0, synced: false });
        }
        else {
            const s = block.start || 9 * 60;
            const d = block.dur || 60;
            setStart(s);
            setDur(d);
            onSave({ allDay: false, days: 1, start: s, dur: d, synced: false });
        }
    };
    const commit = () => { saveTitle(); onClose(); };
    /* Letzter Tag ausgeschrieben, damit "9 Tage" nicht nachgerechnet werden muss */
    const bisLabel = () => {
        const d = addDays(new Date(block.day + "T00:00:00"), tage - 1);
        return `${DAY_NAMES[(d.getDay() + 6) % 7]} ${d.getDate()}.${pad(d.getMonth() + 1)}.`;
    };
    useEffect(() => {
        const prev = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => { document.body.style.overflow = prev; };
    }, []);
    return (React.createElement("div", { className: "fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-6", style: { background: "var(--schleier)" }, onClick: commit },
        React.createElement("div", { className: "pl-sheet pl-scroll overscroll-contain w-full md:max-w-md rounded-t-lg md:rounded-lg p-4 flex flex-col gap-3 overflow-y-auto", style: { maxHeight: "88vh" }, onClick: (e) => e.stopPropagation() },
            React.createElement("div", { className: "flex items-start justify-between gap-2" },
                React.createElement("div", { className: "mono text-xs pl-muted" }, ganztags
                    ? (tage > 1 ? `${vonLabel} bis ${bisLabel()} \u00B7 ${tage} Tage` : `${vonLabel} \u00B7 ganzt\u00E4gig`)
                    : `${vonLabel} \u00B7 ${zeitKurz(start)}\u2013${zeitKurz(start + dur)}`),
                React.createElement("button", { onClick: commit, className: "pl-muted p-1", "aria-label": "Schlie\u00DFen" },
                    React.createElement(X, { size: 18 }))),
            React.createElement("input", { value: title, onChange: (e) => setTitle(e.target.value), onBlur: saveTitle, onKeyDown: (e) => e.key === "Enter" && commit(), placeholder: "Titel eingeben", className: "pl-input px-2 py-2 rounded text-base" }),
            React.createElement(CatPicker, { value: cat, onChange: setCatLive }),
            projects.length > 0 && (React.createElement("div", null,
                React.createElement("div", { className: "mono text-xs pl-muted mb-1" }, "Geh\u00F6rt zu Projekt"),
                React.createElement("div", { className: "flex flex-wrap gap-1" }, projects.map((p) => {
                    var _a, _b;
                    const on = block.projectId === p.id;
                    return (React.createElement("button", { key: p.id, onClick: () => onSave({ projectId: on ? null : p.id }), className: "px-2 py-1 rounded mono text-xs", style: {
                            background: on ? satt(katFarbe(p.cat)) : "transparent",
                            color: on ? "#FFF" : "var(--muted)",
                            border: `1px solid ${on ? satt(katFarbe(p.cat)) : "var(--line)"}`,
                        } }, p.title));
                })))),
            React.createElement("button", { onClick: () => setGanztags(!ganztags), className: "pl-btn px-3 py-2 rounded flex items-center gap-2 mono text-xs", style: ganztags ? { color: lift("#2B4B8F"), borderColor: hexA(lift("#2B4B8F"), .5) } : {} },
                React.createElement(Calendar, { size: 13 }),
                ganztags ? "Ganztägig — über mehrere Tage" : "Ganztägig (Urlaub, Praktikum …)"),
            ganztags
                ? (React.createElement("div", null,
                    React.createElement("div", { className: "mono text-xs pl-muted mb-1" }, "Läuft bis"),
                    React.createElement("input", { type: "date", value: spanEnde(block), min: block.day, max: spanMaxEnde(block), onChange: (e) => onSave((b) => ({ days: tageBis(b.day, e.target.value), synced: false })), className: "pl-input px-2 py-2 rounded mono text-sm", style: { width: 168 } }),
                    React.createElement("div", { className: "mono text-xs pl-muted mt-1" }, tage === 1 ? "nur an diesem Tag" : `${tage} Tage · bis ${bisLabel()}`)))
                : (React.createElement("div", { className: "flex gap-3" },
                    React.createElement("div", { className: "flex-1 min-w-0" },
                        React.createElement("div", { className: "text-xs pl-muted mb-1" }, "Beginn"),
                        React.createElement(TimeField, { value: start, onChange: setStartLive })),
                    React.createElement("div", { className: "flex-1 min-w-0" },
                        React.createElement("div", { className: "mono text-xs pl-muted mb-1" }, "Dauer"),
                        React.createElement(Stepper, { value: durLabel(dur), onMinus: () => setDurLive(Math.max(15, dur - SLOT)), onPlus: () => setDurLive(Math.min(8 * 60, dur + SLOT)) })))),
            !ganztags && (React.createElement("div", null,
                React.createElement("div", { className: "mono text-xs pl-muted mb-1" }, "Wie ist es gelaufen?"),
                React.createElement(StatusButtons, { current: block.status, size: "lg", onPick: (s) => { onSave({ status: s }); } }))),
            !ganztags && (React.createElement("button", { onClick: () => onRepeat({ ...block, title: title.trim() || "Ohne Titel", cat, start, dur }), className: "pl-btn px-3 py-2 rounded flex items-center gap-2 mono text-xs", style: block.tplId ? { color: lift("#1E6E5A"), borderColor: hexA(lift("#1E6E5A"), .5) } : {} },
                React.createElement(Repeat, { size: 13 }),
                block.tplId ? "Jede Woche — in der Vorlage" : "Jede Woche wiederholen")),
            React.createElement("div", { className: "flex items-center gap-2 pt-1" },
                React.createElement("button", { onClick: onDelete, className: "pl-btn px-3 py-2 rounded flex items-center gap-1.5 mono text-xs", style: { color: lift("#A03A5E"), borderColor: hexA(lift("#A03A5E"), .5) } },
                    React.createElement(Trash2, { size: 13 }),
                    " L\u00F6schen"),
                React.createElement("button", { onClick: onSync, disabled: syncing || block.synced, className: "pl-btn px-3 py-2 rounded flex items-center gap-1.5 mono text-xs ml-auto", style: block.synced ? { color: lift("#1E6E5A"), borderColor: hexA(lift("#1E6E5A"), .5) } : {} },
                    block.synced ? React.createElement(Check, { size: 13 }) : React.createElement(UploadCloud, { size: 13 }),
                    block.synced ? "Im Kalender" : "In Kalender"),
                React.createElement("button", { onClick: commit, className: "px-4 py-2 rounded mono text-xs", style: { background: "var(--ink)", color: "var(--card)" } }, "Fertig")))));
}
function Stepper({ label, value, onMinus, onPlus, weniger = "weniger", mehr = "mehr" }) {
    return (React.createElement("div", null,
        label && React.createElement("div", { className: "text-xs pl-muted mb-1" }, label),
        React.createElement("div", { className: "pl-feld" },
            React.createElement("button", { onClick: onMinus, className: "pl-schritt", "aria-label": weniger }, "\u2212"),
            React.createElement("div", { className: "mono flex-1 text-center", style: { fontSize: 18, fontWeight: 700, whiteSpace: "nowrap", minWidth: 60 } }, value),
            React.createElement("button", { onClick: onPlus, className: "pl-schritt", "aria-label": mehr }, "+"))));
}
/* Farbe mit Alpha */
function hexA(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${deckung(a)})`;
}
/* ── Beispieldaten zum Ausprobieren ────────────────────────── */
function makeDemoState() {
    const thisMonday = mondayOf(new Date());
    const projects = [
        { id: "demo-p1", title: "Tutoring aufbauen", cat: "arbeit", target: 240 },
        { id: "demo-p2", title: "Semestervorbereitung", cat: "uni", target: 180 },
    ];
    const routines = [
        { id: "demo-r1", title: "Bouldern", cat: "training", weekTarget: 2 },
        { id: "demo-r2", title: "Krafttraining", cat: "training", weekTarget: 2 },
        { id: "demo-r3", title: "Stille Zeit", cat: "glaube", weekTarget: 5 },
        { id: "demo-r4", title: "Lesen", cat: "privat", weekTarget: 3 },
    ];
    const pool = [
        { t: "Lernblock", c: "fokus", d: 90, p: null },
        { t: "Bewerbungen schreiben", c: "arbeit", d: 60, p: "demo-p1" },
        { t: "Probestunde vorbereiten", c: "arbeit", d: 90, p: "demo-p1" },
        { t: "Skript durchgehen", c: "uni", d: 120, p: "demo-p2" },
        { t: "Bouldern", c: "training", d: 120, p: null },
        { t: "Krafttraining", c: "training", d: 75, p: null },
        { t: "Stille Zeit", c: "glaube", d: 30, p: null },
        { t: "Lesen", c: "privat", d: 60, p: null },
    ];
    const blocks = [];
    const checks = {};
    for (let w = 13; w >= 0; w--) {
        const ws = addDays(thisMonday, -7 * w);
        const quality = 0.45 + Math.random() * 0.5;
        const perWeek = 5 + Math.floor(Math.random() * 5);
        for (let i = 0; i < perWeek; i++) {
            const src = pool[Math.floor(Math.random() * pool.length)];
            const day = addDays(ws, Math.floor(Math.random() * 6));
            if (day > new Date())
                continue;
            const start = (8 + Math.floor(Math.random() * 10)) * 60;
            const r = Math.random();
            blocks.push({
                id: uid(), day: dayKey(day), start, dur: src.d,
                title: src.t, cat: src.c, projectId: src.p,
                status: r < quality ? "done" : r < quality + 0.15 ? "moved" : "skipped",
                synced: false, todoId: null,
            });
        }
        for (const r of routines) {
            const n = Math.random() < 0.78 ? r.weekTarget + (Math.random() < 0.3 ? 1 : 0) : r.weekTarget - 1;
            const picked = new Set();
            while (picked.size < Math.max(0, n))
                picked.add(Math.floor(Math.random() * 7));
            for (const d of picked) {
                const day = addDays(ws, d);
                if (day > new Date())
                    continue;
                const k = dayKey(day);
                checks[k] = [...(checks[k] || []), r.id];
            }
        }
    }
    return {
        ...DEFAULT_STATE,
        blocks, checks, routines, projects,
        todos: [
            { id: uid(), title: "CV an zwei Betriebe schicken", cat: "arbeit", est: 60, done: false },
            { id: uid(), title: "Superprof-Profil fertig machen", cat: "arbeit", est: 90, done: false },
        ],
        reached: {},
    };
}
/* ════════════════ Fokus-Timer ════════════════ */
function FocusTimer({ timer, beat, onPause, onSkip, onStop, onDone, tonAn, onTon }) {
    const [gross, setGross] = useState(false);
    const c = (CATS[timer.cat] && CATS[timer.cat].color) || "#5F4F9C";
    const pause = timer.phase === "break";
    const fertig = timer.phase === "done";
    const farbe = satt(fertig ? "#1E6E5A" : pause ? "#8A4E1C" : c);
    const ganz = (pause ? BREAK_MIN : FOCUS_MIN) * 60000;
    const rest = fertig ? 0 : Math.max(0, timer.paused ? timer.remain : timer.endsAt - Date.now());
    const sek = Math.ceil(rest / 1000);
    const uhr = pad(Math.floor(sek / 60)) + ":" + pad(sek % 60);
    const anteil = fertig ? 1 : 1 - rest / ganz;
    /* Minuten der laufenden Fokusrunde - dieselbe Rechnung wie beim Beenden */
    const laufend = !fertig && !pause ? Math.max(0, Math.round((FOCUS_MIN * 60000 - rest) / 60000)) : 0;
    const bisher = timer.focused + laufend;
    const R = 54, U = 2 * Math.PI * R;
    return (React.createElement(React.Fragment, null,
        React.createElement("button", { onClick: () => setGross(true), className: "pl-timer flex items-center gap-2 px-3 py-2 rounded-full", style: {
                background: farbe, color: "#FFF",
                boxShadow: "var(--schein-hoch)",
            } },
            React.createElement(Timer, { size: 14 }),
            React.createElement("span", { className: "mono text-sm font-medium" }, uhr),
            React.createElement("span", { className: "mono text-xs", style: { opacity: 0.85 } }, fertig ? "fertig" : pause ? "Pause" : `${timer.round}/${timer.rounds}`)),
        gross && (React.createElement("div", { className: "fixed inset-0 z-50 flex items-center justify-center p-6", style: { background: "var(--schleier)" }, onClick: () => setGross(false) },
            React.createElement("div", { className: "pl-sheet pl-zoom rounded-lg p-6 flex flex-col items-center gap-4", style: { minWidth: 280 }, onClick: (e) => e.stopPropagation() },
                React.createElement("div", { className: "text-center" },
                    React.createElement("div", { className: "mono text-xs pl-muted uppercase tracking-widest" }, fertig ? "geschafft" : pause ? "Pause" : "Fokus"),
                    React.createElement("div", { className: "text-lg font-medium leading-tight mt-0.5" }, timer.title || "Lernblock")),
                React.createElement("div", { className: "relative", style: { width: 140, height: 140 } },
                    React.createElement("svg", { width: "140", height: "140", viewBox: "0 0 140 140" },
                        React.createElement("circle", { cx: "70", cy: "70", r: R, fill: "none", stroke: "var(--line)", strokeWidth: "9" }),
                        React.createElement("circle", { cx: "70", cy: "70", r: R, fill: "none", stroke: lift(farbe), strokeWidth: "9", strokeLinecap: "round", strokeDasharray: U, strokeDashoffset: U * (1 - anteil), transform: "rotate(-90 70 70)", style: { transition: "stroke-dashoffset .9s linear" } })),
                    React.createElement("div", { className: "absolute inset-0 flex flex-col items-center justify-center" },
                        React.createElement("span", { className: "mono text-3xl font-semibold", style: { color: lift(farbe) } }, uhr),
                        React.createElement("span", { className: "mono text-xs pl-muted" },
                            "Runde ",
                            timer.round,
                            " von ",
                            timer.rounds))),
                /* Die laufende Runde mitz\u00E4hlen, damit sichtbar ist, dass die
                   Minuten auch bei fr\u00FChem Beenden erhalten bleiben */
                React.createElement("div", { className: "mono text-xs pl-muted text-center" },
                    bisher,
                    " von ",
                    timer.blockDur,
                    " min fokussiert",
                    !fertig && !pause && laufend > 0
                        ? React.createElement("div", { style: { opacity: 0.8 } }, `davon ${laufend} min in dieser Runde \u2014 bleiben dir auch beim Beenden`)
                        : null),
                onTon && (React.createElement("button", { onClick: onTon, className: "pl-btn px-2.5 py-1 rounded mono text-xs" }, tonAn ? "Wecker: an" : "Wecker: aus")),
                fertig ? (React.createElement("div", { className: "flex gap-2 w-full" },
                    React.createElement("button", { onClick: onDone, className: "flex-1 px-3 py-2.5 rounded mono text-xs", style: { background: satt("#1E6E5A"), color: "#FFF" } }, "Erledigt"),
                    React.createElement("button", { onClick: onStop, className: "pl-btn px-3 py-2.5 rounded mono text-xs" }, "Nur schlie\u00DFen"))) : (React.createElement("div", { className: "flex gap-2 w-full" },
                    React.createElement("button", { onClick: onPause, className: "pl-btn flex-1 px-3 py-2.5 rounded mono text-xs" }, timer.paused ? "Weiter" : "Anhalten"),
                    React.createElement("button", { onClick: onSkip, className: "pl-btn px-3 py-2.5 rounded mono text-xs" }, "\u00DCberspringen"),
                    React.createElement("button", { onClick: onStop, className: "pl-btn px-3 py-2.5 rounded mono text-xs", style: { color: lift("#A03A5E"), borderColor: hexA(lift("#A03A5E"), .5) } }, bisher > 0 ? "Beenden & anrechnen" : "Beenden"))))))));
}
/* ════════════════ Konfetti ════════════════ */
function Confetti({ trigger }) {
    const [pieces, setPieces] = useState([]);
    useEffect(() => {
        if (!trigger)
            return;
        const colors = CAT_KEYS.map((k) => (DARK ? lift(CATS[k].color) : satt(CATS[k].color)));
        const next = Array.from({ length: 46 }, (_, i) => ({
            id: `${trigger}-${i}`,
            left: Math.random() * 100,
            dx: `${(Math.random() - 0.5) * 260}px`,
            rot: `${Math.random() * 900 - 450}deg`,
            dur: 1.5 + Math.random() * 1.3,
            delay: Math.random() * 0.35,
            color: colors[i % colors.length],
            w: 5 + Math.random() * 5,
            h: 8 + Math.random() * 8,
            round: Math.random() > 0.65,
        }));
        setPieces(next);
        const t = setTimeout(() => setPieces([]), 3200);
        return () => clearTimeout(t);
    }, [trigger]);
    if (pieces.length === 0)
        return null;
    return (React.createElement("div", { "aria-hidden": "true" }, pieces.map((p) => (React.createElement("span", { key: p.id, className: "pl-confetti", style: {
            left: `${p.left}%`, width: p.w, height: p.h, background: p.color,
            borderRadius: p.round ? "50%" : 1,
            animationDuration: `${p.dur}s`, animationDelay: `${p.delay}s`,
            "--dx": p.dx, "--rot": p.rot,
        } })))));
}
"use strict";
"use strict";
"use strict";
"use strict";
"use strict";
"use strict";
/* ════════════════ Training ════════════════ */
const TRAINING_VERSION = 8;
/* Boulderplan seit Dezember 2026: zwei Pflichttage und ein lockerer,
   freiwilliger Tag. Jeder Tag hat genau ein Ziel. Reihenfolge: Finger
   frisch, dann Bouldern, dann Kraft als Finisher.

   Der Knie-Vorbehalt ist mit Version 7 raus: kein roter Hinweis mehr
   oben im Trainingsbereich, keine Heel-Hook-Einschränkung im Limit-
   Bouldern. Er war nie Teil des Plans, sondern eine Einschränkung auf
   Zeit - und stehen gelassen hätte sie ewig gegolten.

   Das Knie-Training - eine eigene Trainingsart, nicht zu verwechseln
   mit dem Vorbehalt - kam mit Version 6 zurück in die Liste und ist
   mit Version 8 wieder raus, auf seinen ausdrücklichen Wunsch. Es
   liegt unter "alteTypen". Nicht erneut zurückholen. */
function boulderTypen() {
    return [
        {
            id: "d1", name: "Power · Limit & Ziehen", color: "#8D3B48", target: 1, routine: "Bouldern",
            ziel: "hart ziehen, Körperspannung halten", tag: "Samstag",
            exercises: [
                { id: "p1", name: "Emil-Hangboard + Dehnen + Hüfte", note: "15 min" },
                { id: "p2", name: "Aufwärmen an Bouldern", note: "10 min · stetig schwerer" },
                { id: "p3", name: "Max Hangs", note: "3 × 10 s · 20 mm, ~3 s Reserve, 3 min Pause" },
                { id: "p4", name: "Limit-Bouldern im Steilen", note: "35 min · 2–3 Projekte" },
                { id: "p5", name: "Weighted Pull-ups", note: "Progression", kg: true },
                { id: "p6", name: "Weighted Dips", note: "", kg: true },
                { id: "p7", name: "Core", note: "5 min · Hollow Body" },
            ],
        },
        {
            id: "d2", name: "Präzision · Füße & Slab", color: "#2B6296", target: 1, routine: "Bouldern",
            ziel: "präzise steigen, Gewicht über die Füße", tag: "Dienstag",
            exercises: [
                { id: "q1", name: "Emil-Hangboard + Dehnen + Hüfte", note: "15 min" },
                { id: "q2", name: "Aufwärmen mit Silent Feet", note: "10 min · jeden Tritt lautlos" },
                { id: "q3", name: "Slab & Senkrechtes", note: "35 min · knapp unter Limit, jeden 2–3×" },
                { id: "q4", name: "One-Arm-Pull-up-Training", note: "15 min" },
                { id: "q5", name: "Weighted Dips", note: "", kg: true },
                { id: "q6", name: "Push-ups", note: "5 min" },
            ],
        },
        {
            id: "d3", name: "Flow · locker, optional", color: "#2B6C44", target: 0, routine: "Bouldern",
            ziel: "Technik und Spaß, ohne harte Finger", tag: "nur wenn du frisch bist",
            exercises: [
                { id: "f1", name: "Hüfte im Aufwärmen", note: "3 min" },
                { id: "f2", name: "Technik & Slab", note: "locker" },
                { id: "f3", name: "Kein Hangboard, keine Kraft", note: "" },
            ],
        },
    ];
}
function initTraining() {
    return {
        v: TRAINING_VERSION,
        /* Leer. Das Feld bleibt - man kann sich dort jederzeit selbst
           etwas hinschreiben, es steht dann rot über dem Plan. */
        hinweis: "",
        types: boulderTypen(),
        goal: { windowDays: 7, idealDays: 7 },
        milestones: [
            { id: "m1", name: "One-Arm Pull-up", ziel: "saubere volle Ausführung", wert: 0, einheit: "", erreicht: false },
            { id: "m2", name: "Front Lever", ziel: "5 s waagerecht halten", wert: 0, einheit: "s", erreicht: false },
            { id: "m3", name: "Back Lever", ziel: "kontrolliert waagerecht", wert: 0, einheit: "s", erreicht: false },
            { id: "m4", name: "Weighted Pull-up 1RM", ziel: "Kraftbasis ausbauen", wert: 40, einheit: "kg", erreicht: false },
        ],
        sessions: [],
        checks: {},
    };
}
/* Knie-Training raus aus dem Trainingstab (Version 8). Es lag seit
   Version 6 wieder in der Liste; er will es dort nicht haben.

   Gelöscht wird es nicht, sondern nach "alteTypen" zurückgelegt - dort
   zeigt es keine Oberfläche an, und die erfassten Einheiten behalten
   ihren Namen (siehe trainingArt). Eine Trainingsart wegzuwerfen, an
   der Einheiten hängen, macht aus der Vorgeschichte Fragezeichen. */
function knieWeg(tr) {
    const istKnie = (t) => /knie|knee/i.test(t.name || "");
    const raus = (tr.types || []).filter(istKnie);
    if (!raus.length)
        return tr;
    return {
        ...tr,
        types: (tr.types || []).filter((t) => !istKnie(t)),
        alteTypen: [...(tr.alteTypen || []), ...raus],
    };
}
/* Die Trainingsart zu einer Einheit. Sucht auch unter den weggelegten
   Arten, damit eine Einheit von früher ihren Namen und ihre Farbe
   behält, statt als "?" dazustehen. */
function trainingArt(t, typeId) {
    const suche = (liste) => (liste || []).find((x) => x.id === typeId);
    return suche(t && t.types) || suche(t && t.alteTypen) || null;
}
/* Was aus dem Knie-Vorbehalt stammt und beim Umstieg verschwinden darf.
   Verglichen wird mit dem alten Wortlaut: Wer sich selbst etwas
   hingeschrieben hat, behält es - ein Update darf eigene Notizen nicht
   wegräumen, bloß weil es gerade aufräumt. */
const KNIE_HINWEIS_ALT = "Knie: keine Heel Hooks, keine tiefen Drop-Knees, keine Sprünge. Toe Hooks nur locker. Bei Schmerz sofort abbrechen.";
const KNIE_NOTEN_ALT = {
    p4: "35 min · 2–3 Projekte, Toe-Pressure statt Heel Hooks",
};
/* Sanfte Umstellung: eigene Einheiten und Änderungen bleiben,
   neue Standard-Übungen und Merkmale werden nachgetragen. */
function migrateTraining(alt) {
    const neu = migrateTrainingBasis(alt);
    return knieWeg(neu);
}
function migrateTrainingBasis(alt) {
    if (!alt)
        return initTraining();
    const std = initTraining();
    /* Umstieg auf den neuen Boulderplan (Version 4): die alten Tage
       werden durch Tag A, B und C ersetzt. Einheiten bleiben, die alten
       Tage liegen unter "alteTypen", falls man sie noch braucht. */
    if ((alt.v || 0) < 5) {
        return {
            ...std,
            ...alt,
            v: TRAINING_VERSION,
            types: std.types,
            alteTypen: (alt.v || 0) < 4 ? (alt.types || []) : (alt.alteTypen || []),
            goal: std.goal,
            hinweis: std.hinweis,
            milestones: alt.milestones || std.milestones,
            sessions: alt.sessions || [],
            checks: alt.checks || {},
        };
    }
    const typen = [...(alt.types || [])];
    for (const sTy of std.types) {
        const vorhanden = typen.find((x) => x.id === sTy.id);
        if (!vorhanden) {
            typen.push({ ...sTy });
            continue;
        }
        const ex = [...(vorhanden.exercises || [])];
        for (const sEx of sTy.exercises || []) {
            const da = ex.find((x) => x.id === sEx.id);
            if (!da) {
                ex.push({ ...sEx });
                continue;
            }
            if (sEx.kg && !da.kg)
                da.kg = true;
            /* Stand da noch die Knie-Fassung, kommt jetzt die ohne */
            if (KNIE_NOTEN_ALT[da.id] && da.note === KNIE_NOTEN_ALT[da.id])
                da.note = sEx.note;
        }
        vorhanden.exercises = ex;
    }
    const ziele = [...(alt.milestones || [])];
    for (const sM of std.milestones) {
        if (!ziele.find((x) => x.id === sM.id))
            ziele.push({ ...sM });
    }
    return {
        ...std,
        ...alt,
        v: TRAINING_VERSION,
        types: typen,
        milestones: ziele,
        goal: { ...std.goal, ...(alt.goal || {}) },
        sessions: alt.sessions || [],
        checks: alt.checks || {},
        hinweis: alt.hinweis === KNIE_HINWEIS_ALT ? ""
            : alt.hinweis !== undefined ? alt.hinweis : std.hinweis,
    };
}
/* Körperwerte: 0 ist gut, 3 ist schlecht */
const CHECK_FIELDS = [
    { k: "sore", label: "Muskelkater", stufen: ["keiner", "leicht", "deutlich", "stark"] },
    { k: "finger", label: "Finger & Ringband", stufen: ["frei", "leicht spürbar", "gereizt", "schmerzhaft"] },
    { k: "haut", label: "Haut", stufen: ["gut", "dünn", "wund", "offen"] },
    { k: "schlaf", label: "Schlaf", stufen: ["erholt", "ok", "wenig", "kaum"] },
];
/* Von gut nach schlecht. Eine Funktion, keine fertige Liste: Tag und
   Nacht wechseln zur Laufzeit, die Liste bliebe auf dem Startwert. */
const checkFarbe = (i) => satt(["#2B6C44", "#5F8F3E", "#80541F", "#8D3B48"][i]);
function tagAbstand(a, b) {
    return Math.round((new Date(b + "T00:00:00") - new Date(a + "T00:00:00")) / 86400000);
}
/* Zuletzt verwendetes Gewicht einer Übung */
function letztesGewicht(t, exId) {
    const sess = [...(t.sessions || [])].sort((a, b) => (a.date < b.date ? 1 : -1));
    for (const s of sess) {
        const w = (s.kg || {})[exId];
        if (w !== undefined && w !== null)
            return w;
    }
    return null;
}
/* ── Welcher Trainingstag steckt in einem Termin? ───────────
   Am sichersten sagt es die Kennung, die beim Einplanen mitgeht. Ältere
   Termine und solche aus der Wochenvorlage haben die nicht - für die
   entscheidet der Titel. Genau gleich zuerst, dann der Teil vor dem
   Mittelpunkt ("Power" aus "Power · Limit & Ziehen"), denn im Raster
   steht oft nur der. Findet sich nichts, ist es null: dann fragt der
   Termin eben nach, welcher Tag es war. */
function trainingTypFuerBlock(training, block) {
    if (!block)
        return null;
    const typen = (training && training.types) || [];
    if (block.trainId) {
        const treffer = typen.find((x) => x.id === block.trainId);
        if (treffer)
            return treffer;
    }
    const titel = String(block.title || "").trim().toLowerCase();
    if (!titel)
        return null;
    const kurz = (s) => String(s || "").split("·")[0].trim().toLowerCase();
    return typen.find((x) => String(x.name).trim().toLowerCase() === titel)
        || typen.find((x) => kurz(x.name) && kurz(x.name) === kurz(titel))
        || null;
}
/* Trägt dieser Termin überhaupt eine Trainingseinheit? Die Kategorie
   allein genügt: "Training" heißt bei diesem Plan Bouldern, und wenn
   der Tag unklar ist, wird gefragt statt geraten. */
function istTrainingsBlock(block, training) {
    if (!block || block.allDay)
        return false;
    if (block.trainId || trainingTypFuerBlock(training, block))
        return true;
    const kat = CATS[block.cat];
    return !!(kat && kat.label === "Training");
}
function trainingStats(training, heuteKey) {
    const t = training || initTraining();
    const win = (t.goal && t.goal.windowDays) || 10;
    const ideal = (t.goal && t.goal.idealDays) || 7;
    const sess = [...(t.sessions || [])].sort((a, b) => (a.date < b.date ? 1 : -1));
    const imFenster = sess.filter((s) => tagAbstand(s.date, heuteKey) < win);
    const imIdeal = sess.filter((s) => tagAbstand(s.date, heuteKey) < ideal);
    const proTyp = {};
    for (const ty of t.types || []) {
        const n = imFenster.filter((s) => s.typeId === ty.id).length;
        proTyp[ty.id] = { n: n, target: ty.target || 0, erfuellt: n >= (ty.target || 0) };
    }
    const soll = (t.types || []).reduce((a, ty) => a + (ty.target || 0), 0);
    const komplett = (t.types || []).length > 0 && (t.types || []).every((ty) => proTyp[ty.id].erfuellt);
    const letzte = sess[0] || null;
    const tageSeit = letzte ? tagAbstand(letzte.date, heuteKey) : null;
    /* Nächster Tag: der, der am längsten nicht dran war */
    let naechster = null;
    for (const ty of t.types || []) {
        if (proTyp[ty.id].erfuellt)
            continue;
        const zuletzt = sess.find((s) => s.typeId === ty.id);
        const alter = zuletzt ? tagAbstand(zuletzt.date, heuteKey) : 999;
        if (!naechster || alter > naechster.alter)
            naechster = { ty: ty, alter: alter };
    }
    const last = (n) => sess.filter((s) => tagAbstand(s.date, heuteKey) < n);
    const last7 = last(7).reduce((a, s) => a + (s.dur || 60) * (s.rpe || 3), 0);
    const last28 = last(28).reduce((a, s) => a + (s.dur || 60) * (s.rpe || 3), 0);
    const schnitt7 = last28 / 4;
    const sprung = schnitt7 > 0 ? last7 / schnitt7 : null;
    const heuteCheck = (t.checks || {})[heuteKey] || null;
    return {
        win: win, ideal: ideal, sess: sess, imFenster: imFenster, imIdeal: imIdeal,
        proTyp: proTyp, soll: soll, ist: imFenster.length, komplett: komplett,
        letzte: letzte, tageSeit: tageSeit, naechster: naechster,
        sprung: sprung, heuteCheck: heuteCheck,
    };
}
function bereitschaft(st) {
    const c = st.heuteCheck;
    const finger = c && c.finger !== undefined ? c.finger : 0;
    const sore = c && c.sore !== undefined ? c.sore : 0;
    const haut = c && c.haut !== undefined ? c.haut : 0;
    if (finger >= 3)
        return { farbe: "#A03A5E", text: "Finger schmerzhaft — heute nicht klettern" };
    if (finger === 2)
        return { farbe: "#8A4E1C", text: "Finger gereizt — nur Open-Hand und Sloper" };
    if (haut >= 3)
        return { farbe: "#8A4E1C", text: "Haut offen — heute Präzision statt Limit" };
    if (sore >= 3)
        return { farbe: "#8A4E1C", text: "Starker Muskelkater — locker oder Pause" };
    if (st.sprung && st.sprung > 1.5)
        return { farbe: "#8A4E1C", text: "Belastung stark gestiegen — eine Einheit ruhiger" };
    if (st.tageSeit === 0)
        return { farbe: "#6F7A72", text: "Heute schon trainiert" };
    if (st.tageSeit !== null && st.tageSeit >= st.win)
        return { farbe: "#2B4B8F", text: "Über " + st.win + " Tage Pause — Zeit für eine Einheit" };
    return { farbe: "#1E6E5A", text: "Bereit — nichts spricht dagegen" };
}
/* Wochenbericht für den Coach — reiner Text zum Einfügen */
function coachBericht(t, heuteKey, tage) {
    const st = trainingStats(t, heuteKey);
    const dt = (k) => k.slice(8) + "." + k.slice(5, 7) + ".";
    const L = [];
    L.push("TRAININGSBERICHT " + dt(heuteKey) + " (letzte " + tage + " Tage)");
    L.push("");
    L.push("ZYKLUS");
    L.push("Ziel: " + st.soll + " Einheiten in " + st.win + " Tagen, am besten in " + st.ideal);
    L.push("Stand: " + st.ist + "/" + st.soll
        + " — " + (t.types || []).map((ty) => {
        const p = st.proTyp[ty.id] || { n: 0, target: 0 };
        return ty.name.split(" · ")[0] + " " + p.n + "/" + p.target;
    }).join(", "));
    L.push("Letzte Einheit: " + (st.tageSeit === null ? "keine"
        : st.tageSeit === 0 ? "heute" : "vor " + st.tageSeit + " Tagen"));
    if (st.sprung !== null) {
        L.push("Belastung letzte 7 Tage: " + Math.round(st.sprung * 100) + " % vom 4-Wochen-Schnitt");
    }
    L.push("");
    const sess = (t.sessions || []).filter((x) => tagAbstand(x.date, heuteKey) < tage)
        .sort((a, b) => (a.date < b.date ? 1 : -1));
    L.push("EINHEITEN (" + sess.length + ")");
    if (sess.length === 0)
        L.push("keine");
    for (const s of sess) {
        const ty = trainingArt(t, s.typeId) || { name: "?", exercises: [] };
        L.push(dt(s.date) + " " + ty.name + " · " + (s.dur || 60) + " min · RPE " + (s.rpe || 3));
        const done = (ty.exercises || []).filter((e) => (s.done || []).includes(e.id)).map((e) => e.name);
        const offen = (ty.exercises || []).filter((e) => !(s.done || []).includes(e.id)).map((e) => e.name);
        const mitKg = (ty.exercises || [])
            .filter((e) => e.kg && (s.kg || {})[e.id] !== undefined)
            .map((e) => e.name + " " + s.kg[e.id] + " kg");
        if (mitKg.length)
            L.push("  Gewicht: " + mitKg.join(", "));
        if (done.length)
            L.push("  erledigt: " + done.join(", "));
        if (offen.length)
            L.push("  offen: " + offen.join(", "));
        if (s.note)
            L.push("  Notiz: " + s.note);
    }
    L.push("");
    L.push("KÖRPER (0 = gut, 3 = schlecht)");
    const ck = Object.keys(t.checks || {})
        .filter((k) => tagAbstand(k, heuteKey) < tage && tagAbstand(k, heuteKey) >= 0)
        .sort().reverse();
    if (ck.length === 0)
        L.push("nichts erfasst");
    for (const k of ck) {
        const c = t.checks[k];
        L.push(dt(k) + " " + CHECK_FIELDS
            .filter((f) => c[f.k] !== undefined)
            .map((f) => f.label + " " + c[f.k])
            .join(" · "));
    }
    L.push("");
    L.push("ZIELE");
    for (const m of t.milestones || []) {
        L.push((m.erreicht ? "[x] " : "[ ] ") + m.name
            + (m.ziel ? " — " + m.ziel : "")
            + (m.einheit ? " — aktuell " + (m.wert || 0) + " " + m.einheit : ""));
    }
    if (t.hinweis) {
        L.push("");
        L.push("EINSCHRÄNKUNG");
        L.push(t.hinweis);
    }
    L.push("");
    L.push("FRAGE");
    L.push("Was soll ich in den nächsten " + st.win + " Tagen anpassen?");
    return L.join("\n");
}
function TrainingView({ training, heuteKey, onLog, onRemoveSession, onEditSession, onToggleEx, onWeight, onCheck, onTypeField, onAddType, onRemoveType, onGoalField, onExField, onAddEx, onRemoveEx, onMilestone, onAddMilestone, onRemoveMilestone, onHinweis, onPlan }) {
    const [edit, setEdit] = useState(false);
    const [offen, setOffen] = useState(null);
    const [spanne, setSpanne] = useState(10);
    const [bericht, setBericht] = useState("");
    const [kopiert, setKopiert] = useState(false);
    const t = training || initTraining();
    const st = trainingStats(t, heuteKey);
    const ber = bereitschaft(st);
    const quote = st.soll > 0 ? Math.min(1, st.ist / st.soll) : 0;
    const R = 52, U = 2 * Math.PI * R;
    const letzte14 = Array.from({ length: 14 }, (_, i) => {
        const d = addDays(new Date(heuteKey + "T00:00:00"), i - 13);
        const k = dayKey(d);
        return { key: k, sess: (t.sessions || []).filter((s) => s.date === k), check: (t.checks || {})[k] || null };
    });
    return (React.createElement("div", { className: "flex flex-col gap-3" },
        React.createElement("div", { className: "pl-card rounded p-3 flex flex-col gap-2" },
            React.createElement("div", { className: "mono text-xs pl-muted" }, "Ziele"),
            (t.milestones || []).map((m) => (React.createElement("div", { key: m.id, className: "flex items-center gap-2" },
                React.createElement("button", { onClick: () => onMilestone(m.id, { erreicht: !m.erreicht }), className: `w-5 h-5 rounded-sm shrink-0 flex items-center justify-center ${m.erreicht ? "pl-pop" : ""}`, style: {
                        background: m.erreicht ? satt("#1E6E5A") : "transparent",
                        border: `1.5px solid ${m.erreicht ? satt("#1E6E5A") : "var(--line)"}`,
                    }, "aria-label": "Ziel erreicht" }, m.erreicht && React.createElement(Check, { size: 13, color: "#FFF" })),
                React.createElement("div", { className: "flex-1 min-w-0" },
                    React.createElement("div", { className: "text-sm leading-tight", style: { textDecoration: m.erreicht ? "line-through" : "none", opacity: m.erreicht ? 0.6 : 1 } }, m.name),
                    React.createElement("div", { className: "mono text-xs pl-muted" }, m.ziel)),
                /* Auch hier eintippbar: Ein Ziel steht auf 67,5 kg, nicht
                   auf dem, was die Spr\u00fcnge gerade treffen. Sekunden und
                   Wiederholungen gehen in ganzen Schritten, Kilo in
                   halben - und nie unter null. */
                m.einheit ? React.createElement(WertFeld, {
                    wert: m.wert || 0, einheit: m.einheit,
                    schritt: m.einheit === "kg" ? KG_SCHRITT : 1,
                    min: 0, max: m.einheit === "kg" ? KG_MAX : 9999,
                    onSet: (neu) => onMilestone(m.id, { wert: neu }),
                }) : null)))),
        t.hinweis ? (React.createElement("div", { className: "rounded p-3 flex items-start gap-2", style: { background: hexA("#A03A5E", 0.1), border: "1px solid " + hexA("#A03A5E", 0.35) } },
            React.createElement(AlertCircle, { size: 15, style: { color: lift("#A03A5E"), marginTop: 1, flexShrink: 0 } }),
            React.createElement("input", { value: t.hinweis, onChange: (e) => onHinweis(e.target.value), className: "text-sm flex-1", style: { background: "transparent", border: "none", outline: "none", color: getoent("#A03A5E", 0.1).color } }))) : null,
        React.createElement("div", { className: "pl-card rounded p-4" },
            React.createElement("div", { className: "flex items-center gap-4" },
                React.createElement("div", { className: "relative shrink-0", style: { width: 124, height: 124 } },
                    React.createElement("svg", { width: "124", height: "124", viewBox: "0 0 124 124" },
                        React.createElement("circle", { cx: "62", cy: "62", r: R, fill: "none", stroke: "var(--line)", strokeWidth: "10" }),
                        React.createElement("circle", { cx: "62", cy: "62", r: R, fill: "none", stroke: lift(st.komplett ? "#1E6E5A" : "#2B4B8F"), strokeWidth: "10", strokeLinecap: "round", strokeDasharray: U, strokeDashoffset: U * (1 - quote), transform: "rotate(-90 62 62)", style: { transition: "stroke-dashoffset .6s cubic-bezier(.2,.8,.2,1)" } })),
                    React.createElement("div", { className: "absolute inset-0 flex flex-col items-center justify-center" },
                        React.createElement("span", { className: "mono text-3xl font-semibold", style: { color: lift(st.komplett ? "#1E6E5A" : "#2B4B8F") } },
                            st.ist,
                            React.createElement("span", { className: "pl-muted" },
                                "/",
                                st.soll)),
                        React.createElement("span", { className: "mono text-xs pl-muted" },
                            "in ",
                            st.win,
                            " Tagen"))),
                React.createElement("div", { className: "flex-1 min-w-0" },
                    React.createElement("div", { className: "mono text-xs pl-muted" }, "Zyklus"),
                    React.createElement("div", { className: "text-lg font-medium leading-tight" }, st.komplett ? "Zyklus komplett" : st.naechster ? "als Nächstes " + st.naechster.ty.name.split(" · ")[0] : "alles offen"),
                    React.createElement("div", { className: "mono text-xs pl-muted mt-1" },
                        st.imIdeal.length,
                        " davon in ",
                        st.ideal,
                        " Tagen"),
                    React.createElement("div", { className: "mono text-xs pl-muted" }, st.tageSeit === null ? "noch keine Einheit"
                        : st.tageSeit === 0 ? "heute trainiert"
                            : `letzte vor ${st.tageSeit} ${st.tageSeit === 1 ? "Tag" : "Tagen"}`),
                    React.createElement("div", { className: "mt-2 flex flex-col gap-1" }, (t.types || []).map((ty) => {
                        const p = st.proTyp[ty.id] || { n: 0, target: 0 };
                        return (React.createElement("div", { key: ty.id, className: "flex items-center gap-1.5" },
                            React.createElement("span", { className: "w-1.5 h-1.5 rounded-full shrink-0", style: { background: lift(ty.color) } }),
                            React.createElement("span", { className: "text-sm truncate flex-1" }, ty.name.split(" · ")[0]),
                            React.createElement("span", { className: "mono text-xs", style: { color: p.erfuellt ? lift(ty.color) : "var(--muted)" } },
                                p.n,
                                "/",
                                p.target)));
                    })))),
            React.createElement("div", { className: "mt-3 pt-3 border-t pl-hair flex items-center gap-2" },
                React.createElement("span", { className: "w-2 h-2 rounded-full shrink-0", style: { background: lift(ber.farbe) } }),
                React.createElement("span", { className: "text-sm flex-1", style: { color: lift(ber.farbe) } }, ber.text))),
        (t.types || []).map((ty) => {
            const p = st.proTyp[ty.id] || { n: 0, target: 0, erfuellt: false };
            return (React.createElement("div", { key: ty.id, className: "pl-card rounded p-3", style: { borderLeft: `3px solid ${satt(ty.color)}` } },
                React.createElement("div", { className: "flex items-center gap-2 mb-2" },
                    React.createElement("span", { className: "text-sm font-medium flex-1", style: { color: lift(ty.color) } }, ty.name),
                    React.createElement("span", { className: "mono text-xs", style: { color: p.erfuellt ? lift(ty.color) : "var(--muted)" } },
                        p.n,
                        "/",
                        p.target)),
                ty.ziel ? (React.createElement("div", { className: "text-xs mb-2", style: { color: lift(ty.color) } }, "Ziel: " + ty.ziel + (ty.tag ? " · " + ty.tag : ""))) : null,
                React.createElement("div", { className: "flex flex-col gap-0.5 mb-3" }, (ty.exercises || []).map((ex) => (React.createElement("div", { key: ex.id, className: "flex items-baseline gap-2" },
                    React.createElement("span", { className: "pl-muted shrink-0", style: { fontSize: 11 } }, "\u00B7"),
                    React.createElement("span", { className: "text-sm flex-1" }, ex.name),
                    ex.kg ? (React.createElement("span", { className: "mono text-xs", style: { color: lift(ty.color) } }, letztesGewicht(t, ex.id) !== null ? letztesGewicht(t, ex.id) + " kg" : "— kg")) : ex.note ? (React.createElement("span", { className: "mono text-xs pl-muted truncate", style: { maxWidth: "45%" } }, ex.note)) : null)))),
                React.createElement("div", { className: "flex gap-1.5" },
                    React.createElement("button", { onClick: () => onLog(ty.id, heuteKey), className: "flex-1 px-3 py-2 rounded flex items-center justify-center gap-1.5 mono text-xs", style: { background: satt(ty.color), color: "#FFF" } },
                        React.createElement(Plus, { size: 13 }),
                        " heute gemacht"),
                    React.createElement("button", { onClick: () => onPlan(ty), className: "pl-btn px-3 py-2 rounded mono text-xs" }, "einplanen"))));
        }),
        React.createElement("div", { className: "pl-card rounded p-3 flex flex-col gap-3" },
            React.createElement("div", { className: "mono text-xs pl-muted" }, "Wie geht es dir heute?"),
            CHECK_FIELDS.map((f) => {
                const gesetzt = st.heuteCheck && st.heuteCheck[f.k] !== undefined;
                const wert = gesetzt ? st.heuteCheck[f.k] : -1;
                return (React.createElement("div", { key: f.k },
                    React.createElement("div", { className: "flex items-baseline justify-between mb-1" },
                        React.createElement("span", { className: "text-sm" }, f.label),
                        React.createElement("span", { className: "mono text-xs", style: { color: gesetzt ? lift(checkFarbe(wert)) : "var(--muted)" } }, gesetzt ? f.stufen[wert] : "—")),
                    React.createElement("div", { className: "flex gap-1" }, f.stufen.map((sName, i) => (React.createElement("button", { key: i, onClick: () => onCheck(heuteKey, f.k, i), className: `flex-1 rounded-sm ${wert === i ? "pl-pop" : ""}`, style: {
                            height: 26,
                            background: wert === i ? checkFarbe(i) : "transparent",
                            border: `1px solid ${wert === i ? checkFarbe(i) : "var(--line)"}`,
                        }, "aria-label": f.label + ": " + sName }))))));
            })),
        React.createElement("div", { className: "pl-card rounded p-3" },
            React.createElement("div", { className: "mono text-xs pl-muted mb-2" }, "Letzte 14 Tage"),
            React.createElement("div", { className: "flex gap-1" }, letzte14.map((d) => {
                const hat = d.sess.length > 0;
                const farbe = hat
                    ? satt((trainingArt(t, d.sess[0].typeId) || {}).color || "#6F7A72")
                    : "transparent";
                const fing = d.check && d.check.finger !== undefined ? d.check.finger : null;
                return (React.createElement("div", { key: d.key, className: "flex-1 flex flex-col items-center gap-1" },
                    React.createElement("div", { className: "w-full rounded-sm", title: d.key + (hat ? " · Einheit" : ""), style: {
                            height: 26,
                            background: hat ? farbe : "var(--line-soft)",
                            border: d.key === heuteKey ? "1.5px solid var(--ink)" : "1px solid transparent",
                        } }),
                    React.createElement("span", { className: "rounded-full", style: { width: 5, height: 5, background: fing === null ? "var(--line)" : lift(checkFarbe(fing)) } })));
            })),
            React.createElement("div", { className: "flex items-center justify-between mt-2 mono text-xs pl-muted" },
                React.createElement("span", null, "Balken: Einheit \u00B7 Punkt: Finger"),
                st.sprung !== null && (React.createElement("span", { style: { color: st.sprung > 1.5 ? lift("#A03A5E") : "var(--muted)" } },
                    "Belastung ",
                    Math.round(st.sprung * 100),
                    " %")))),
        React.createElement("div", { className: "pl-card rounded p-3" },
            React.createElement("div", { className: "mono text-xs pl-muted mb-2" },
                "Einheiten (",
                st.sess.length,
                ")"),
            st.sess.length === 0 ? (React.createElement("p", { className: "mono text-xs pl-muted py-1" }, "Noch nichts eingetragen.")) : (React.createElement("div", { className: "flex flex-col" }, st.sess.slice(0, 20).map((s) => {
                const ty = trainingArt(t, s.typeId) || { name: "?", color: "#6F7A72", exercises: [] };
                const auf = offen === s.id;
                const fertig = (s.done || []).length;
                const gesamt = (ty.exercises || []).length;
                return (React.createElement("div", { key: s.id, className: "border-b pl-hair last:border-0" },
                    React.createElement("button", { onClick: () => setOffen(auf ? null : s.id), className: "w-full flex items-center gap-2 py-2 text-left" },
                        React.createElement("span", { className: "w-1.5 h-1.5 rounded-full shrink-0", style: { background: lift(ty.color) } }),
                        React.createElement("span", { className: "mono text-xs pl-muted shrink-0", style: { width: 46 } },
                            s.date.slice(8),
                            ".",
                            s.date.slice(5, 7),
                            "."),
                        React.createElement("span", { className: "text-sm flex-1 truncate" }, ty.name.split(" · ")[0]),
                        gesamt > 0 && (React.createElement("span", { className: "mono text-xs pl-muted" },
                            fertig,
                            "/",
                            gesamt)),
                        React.createElement("span", { className: "mono text-xs pl-muted" }, durLabel(s.dur || 60)),
                        React.createElement("span", { className: "mono text-xs", style: { color: lift(ty.color) } },
                            "RPE ",
                            s.rpe || 3)),
                    auf && React.createElement(EinheitProtokoll, {
                        t: t, s: s, ty: ty,
                        onToggleEx: onToggleEx, onWeight: onWeight,
                        onEditSession: onEditSession, onRemoveSession: onRemoveSession,
                    })));
            })))),
        React.createElement("div", { className: "pl-card rounded p-3 flex flex-col gap-2" },
            React.createElement("div", { className: "flex items-center gap-1" },
                React.createElement("span", { className: "mono text-xs pl-muted flex-1" }, "Bericht f\u00FCr den Coach"),
                [7, 10, 14].map((n) => (React.createElement("button", { key: n, onClick: () => { setSpanne(n); setBericht(""); }, className: "pl-btn px-2 py-1 rounded mono text-xs", style: spanne === n ? { background: "var(--ink)", color: "var(--card)", borderColor: "var(--ink)" } : {} },
                    n,
                    " T")))),
            React.createElement("button", { onClick: () => {
                    const txt = coachBericht(t, heuteKey, spanne);
                    setBericht(txt);
                    if (navigator.clipboard && navigator.clipboard.writeText) {
                        navigator.clipboard.writeText(txt)
                            .then(() => { setKopiert(true); buzz(12); setTimeout(() => setKopiert(false), 2500); })
                            .catch(() => { });
                    }
                }, className: "px-3 py-2.5 rounded mono text-xs", style: { background: kopiert ? satt("#1E6E5A") : "var(--ink)", color: kopiert ? "#FFF" : "var(--card)" } }, kopiert ? "kopiert — im Coach einfügen" : "Bericht erzeugen & kopieren"),
            bericht ? (React.createElement("textarea", { readOnly: true, value: bericht, onFocus: (e) => e.target.select(), className: "pl-input px-2 py-2 rounded mono", style: { fontSize: 11, lineHeight: "15px", height: 190, resize: "vertical" } })) : (React.createElement("p", { className: "mono text-xs pl-muted leading-relaxed" }, "Erzeugt einen kurzen Stand: Zyklus, Einheiten mit \u00DCbungen, K\u00F6rperwerte, Ziele und deine Einschr\u00E4nkung. Einmal die Woche in den Coach einf\u00FCgen, dann ist er auf Stand."))),
        React.createElement("button", { onClick: () => setEdit(!edit), className: "pl-btn px-3 py-2 rounded mono text-xs" }, edit ? "Einstellungen schließen" : "Tage, Übungen & Ziel bearbeiten"),
        edit && (React.createElement("div", { className: "pl-card pl-rise rounded p-3 flex flex-col gap-3" },
            React.createElement("div", { className: "mono text-xs pl-muted" }, "Zielfenster"),
            [["windowDays", "spätestens in", 10], ["idealDays", "am besten in", 7]].map(([k, lbl, dflt]) => (React.createElement("div", { key: k, className: "flex items-center gap-2" },
                React.createElement("span", { className: "mono text-xs pl-muted flex-1" }, lbl),
                React.createElement("button", { onClick: () => onGoalField(k, Math.max(3, (t.goal[k] || dflt) - 1)), className: "pl-btn px-2 py-1 rounded-l mono text-xs" }, "\u2212"),
                React.createElement("span", { className: "mono text-xs px-2 py-1 border-t border-b", style: { borderColor: "var(--line)", minWidth: 54, textAlign: "center" } },
                    t.goal[k] || dflt,
                    " Tagen"),
                React.createElement("button", { onClick: () => onGoalField(k, Math.min(21, (t.goal[k] || dflt) + 1)), className: "pl-btn px-2 py-1 rounded-r mono text-xs" }, "+")))),
            React.createElement("div", { className: "border-t pl-hair pt-3 mono text-xs pl-muted" }, "Trainingstage"),
            (t.types || []).map((ty) => (React.createElement("div", { key: ty.id, className: "flex flex-col gap-1.5 pb-2 border-b pl-hair last:border-0" },
                React.createElement("div", { className: "flex items-center gap-2" },
                    React.createElement("span", { className: "w-6 h-6 rounded-sm shrink-0", style: { background: satt(ty.color) } }),
                    React.createElement("input", { value: ty.name, onChange: (e) => onTypeField(ty.id, "name", e.target.value), className: "pl-input px-2 py-1 rounded text-sm flex-1" }),
                    React.createElement("button", { onClick: () => onTypeField(ty.id, "target", Math.max(0, (ty.target || 0) - 1)), className: "pl-btn px-2 py-1 rounded-l mono text-xs" }, "\u2212"),
                    React.createElement("span", { className: "mono text-xs px-2 py-1 border-t border-b", style: { borderColor: "var(--line)", minWidth: 24, textAlign: "center" } }, ty.target || 0),
                    React.createElement("button", { onClick: () => onTypeField(ty.id, "target", Math.min(7, (ty.target || 0) + 1)), className: "pl-btn px-2 py-1 rounded-r mono text-xs" }, "+"),
                    (t.types || []).length > 1 && (React.createElement("button", { onClick: () => onRemoveType(ty.id), className: "pl-muted px-1", "aria-label": "L\u00F6schen" },
                        React.createElement(Trash2, { size: 13 })))),
                React.createElement("div", { className: "grid gap-1 pl-8", style: { gridTemplateColumns: "repeat(8,1fr)" } }, PALETTE.map((c) => (React.createElement("button", { key: c, onClick: () => onTypeField(ty.id, "color", c), className: "rounded-sm", style: {
                        height: 26, background: satt(c),
                        border: grundton(ty.color) === c ? "2px solid var(--ink)" : "none",
                    }, "aria-label": c })))),
                React.createElement("div", { className: "pl-8 flex flex-col gap-1" },
                    (ty.exercises || []).map((ex) => (React.createElement("div", { key: ex.id, className: "flex items-center gap-1" },
                        React.createElement("input", { value: ex.name, onChange: (e) => onExField(ty.id, ex.id, "name", e.target.value), className: "pl-input px-2 py-1 rounded text-sm flex-1" }),
                        React.createElement("input", { value: ex.note || "", placeholder: "Notiz", onChange: (e) => onExField(ty.id, ex.id, "note", e.target.value), className: "pl-input px-2 py-1 rounded mono text-xs", style: { width: 96 } }),
                        React.createElement("button", { onClick: () => onExField(ty.id, ex.id, "kg", !ex.kg), className: "pl-btn px-1.5 py-1 rounded mono text-xs", style: ex.kg ? { background: satt(ty.color), color: "#FFF", borderColor: satt(ty.color) } : {}, title: "Gewicht mitf\u00FChren" }, "kg"),
                        React.createElement("button", { onClick: () => onRemoveEx(ty.id, ex.id), className: "pl-muted px-1", "aria-label": "L\u00F6schen" },
                            React.createElement(Trash2, { size: 12 }))))),
                    React.createElement("button", { onClick: () => onAddEx(ty.id), className: "pl-btn px-2 py-1 rounded mono text-xs self-start" }, "+ \u00DCbung"))))),
            React.createElement("button", { onClick: onAddType, className: "pl-btn px-3 py-1.5 rounded mono text-xs self-start" }, "+ Trainingstag"),
            React.createElement("div", { className: "border-t pl-hair pt-3 mono text-xs pl-muted" }, "Ziele"),
            (t.milestones || []).map((m) => (React.createElement("div", { key: m.id, className: "flex flex-col gap-1 pb-2 border-b pl-hair last:border-0" },
                React.createElement("div", { className: "flex items-center gap-1" },
                    React.createElement("input", { value: m.name, onChange: (e) => onMilestone(m.id, { name: e.target.value }), placeholder: "Ziel", className: "pl-input px-2 py-1 rounded text-sm flex-1" }),
                    React.createElement("input", { value: m.einheit || "", placeholder: "kg", onChange: (e) => onMilestone(m.id, { einheit: e.target.value }), className: "pl-input px-2 py-1 rounded mono text-xs", style: { width: 48 } }),
                    React.createElement("button", { onClick: () => onRemoveMilestone(m.id), className: "pl-muted px-1", "aria-label": "Ziel l\u00F6schen" },
                        React.createElement(Trash2, { size: 12 }))),
                React.createElement("input", { value: m.ziel || "", placeholder: "Woran erkennst du, dass es erreicht ist?", onChange: (e) => onMilestone(m.id, { ziel: e.target.value }), className: "pl-input px-2 py-1 rounded mono text-xs" })))),
            React.createElement("button", { onClick: onAddMilestone, className: "pl-btn px-3 py-1.5 rounded mono text-xs self-start" }, "+ Ziel"),
            React.createElement("p", { className: "mono text-xs pl-muted leading-relaxed" }, "Ein Ziel mit Einheit (kg, s, Wdh.) bekommt oben Plus- und Minuskn\u00F6pfe zum Mitz\u00E4hlen. Ohne Einheit ist es nur abhakbar. Tr\u00E4gt ein Trainingstag denselben Namen wie eine Routine, wird sie beim Eintragen automatisch mit abgehakt.")))));
}
/* ── Eintragen, wie eine Einheit lief ──────────────────────
   Einmal geschrieben, zweimal gebraucht: im Trainingsbereich unter der
   Liste der Einheiten und im Wochenplan direkt am Termin. Wer nach dem
   Bouldern das Handy in die Hand nimmt, soll nicht erst in einen
   anderen Bereich wandern müssen, um das Gewicht festzuhalten. */
/* ── Gewichte eintragen ──────────────────────────────────────
   Wie schwer es werden darf. Nach unten negativ, weil manche Übungen
   mit Hilfe gezählt werden (Klimmzüge am Band). Nach oben so weit,
   dass auch Kreuzheben hineinpasst - vorher war bei 100 kg Schluss,
   und eine getippte 120 wäre stillschweigend zu 100 geworden. */
const KG_MIN = -50;
const KG_MAX = 500;
const KG_SCHRITT = 2.5;
/* Was jemand in ein Zahlenfeld tippt, als Zahl.

   Das Komma zählt wie der Punkt: Auf der deutschen Tastatur liegt es
   näher, und "72,5" ist das, was auf der Hantel steht. Zwei
   Nachkommastellen, damit aus einem Vertipper keine 72,333333 wird -
   feiner wiegt ohnehin keine Scheibe.

   Unfertiges ("-", "", ",") gibt null: Das heißt "noch nichts", nicht
   "null Kilo", und lässt den alten Wert stehen. */
function wertLesen(text, min, max) {
    const roh = String(text === null || text === undefined ? "" : text).trim().replace(",", ".");
    if (!/^-?\d+(\.\d*)?$/.test(roh) && !/^-?\.\d+$/.test(roh))
        return null;
    const zahl = Number(roh);
    if (!isFinite(zahl))
        return null;
    const sauber = Math.round(zahl * 100) / 100;
    return Math.max(min === undefined ? KG_MIN : min, Math.min(max === undefined ? KG_MAX : max, sauber));
}
/* Ein Zahlenfeld mit Einheit und zwei Knöpfen - für Gewichte beim
   Protokollieren und für die Werte der Ziele.

   Die Zahl lässt sich antippen und direkt eintippen. Vorher kam man
   nur in Sprüngen hin - für eine Maschine, die auf 66 steht, half das
   nicht. Die Knöpfe bleiben trotzdem: Für "wie letztes Mal,
   zweieinhalb mehr" sind sie schneller als jede Tipperei. */
function WertFeld({ wert, einheit, schritt, min, max, gesetzt, farbe, onSet }) {
    /* Solange getippt wird, gilt der Entwurf. Ohne ihn liesse sich die
       alte Zahl nicht löschen, um eine neue zu schreiben: Jeder
       Zwischenstand käme als Zahl zurück und überschriebe die Eingabe. */
    const [entwurf, setEntwurf] = useState(null);
    const unten = min === undefined ? KG_MIN : min;
    const oben = max === undefined ? KG_MAX : max;
    const weite = schritt || KG_SCHRITT;
    const uebernehmen = () => {
        if (entwurf === null)
            return;
        const zahl = wertLesen(entwurf, unten, oben);
        setEntwurf(null);
        if (zahl !== null && zahl !== wert)
            onSet(zahl);
    };
    const tinte = gesetzt === false ? "var(--muted)" : (farbe || "var(--ink)");
    return (React.createElement("div", { className: "flex items-center shrink-0" },
        React.createElement("button", { onClick: () => onSet(Math.max(unten, wert - weite)), "aria-label": "weniger", className: "pl-btn px-2 py-1 rounded-l mono text-xs" }, "−"),
        React.createElement("div", { className: "flex items-center border-t border-b", style: { borderColor: "var(--line)", paddingRight: 5 } },
            React.createElement("input", { value: entwurf !== null ? entwurf : String(wert),
                onChange: (e) => setEntwurf(e.target.value),
                /* Beim Antippen alles markieren: Sonst tippt man an die
                   70 ein "2" an und hat 702 stehen. */
                onFocus: (e) => { setEntwurf(String(wert)); e.target.select(); },
                onBlur: uebernehmen,
                onKeyDown: (e) => { if (e.key === "Enter") e.target.blur(); },
                /* Ziffernblock am Handy, aber als Text: type="number"
                   verschluckt auf vielen Geräten das Komma. */
                inputMode: "decimal", type: "text",
                "aria-label": "Wert in " + (einheit || "kg"),
                className: "mono text-xs text-center",
                style: { width: 40, padding: "4px 0", border: "none", outline: "none", background: "transparent", color: tinte } }),
            React.createElement("span", { className: "mono text-xs", style: { color: tinte } }, einheit || "kg")),
        React.createElement("button", { onClick: () => onSet(Math.min(oben, wert + weite)), "aria-label": "mehr", className: "pl-btn px-2 py-1 rounded-r mono text-xs" }, "+")));
}
function EinheitProtokoll({ t, s, ty, onToggleEx, onWeight, onEditSession, onRemoveSession }) {
    return (React.createElement("div", { className: "pl-rise pb-3 flex flex-col gap-2" },
        (ty.exercises || []).map((ex) => {
            const an = (s.done || []).includes(ex.id);
            const w = (s.kg || {})[ex.id];
            const wert = w !== undefined && w !== null ? w : (letztesGewicht(t, ex.id) || 0);
            return (React.createElement("div", { key: ex.id, className: "flex items-center gap-2" },
                React.createElement("button", { onClick: () => onToggleEx(s.id, ex.id), className: "flex items-center gap-2 flex-1 min-w-0 text-left" },
                    React.createElement("span", { className: `w-4 h-4 rounded-sm shrink-0 flex items-center justify-center ${an ? "pl-pop" : ""}`, style: {
                            background: an ? satt(ty.color) : "transparent",
                            border: `1.5px solid ${an ? satt(ty.color) : "var(--line)"}`,
                        } }, an && React.createElement(Check, { size: 11, color: "#FFF" })),
                    React.createElement("span", { className: "text-sm flex-1 truncate", style: { textDecoration: an ? "line-through" : "none", opacity: an ? 0.6 : 1 } }, ex.name)),
                ex.kg ? React.createElement(WertFeld, {
                    wert: wert, einheit: "kg", schritt: KG_SCHRITT, min: KG_MIN, max: KG_MAX,
                    gesetzt: w !== undefined && w !== null, farbe: lift(ty.color),
                    onSet: (neu) => onWeight(s.id, ex.id, neu),
                }) : null));
        }),
        React.createElement("div", { className: "flex items-center gap-2 pt-1" },
            React.createElement("span", { className: "mono text-xs pl-muted", style: { width: 54, whiteSpace: "nowrap" } }, "Dauer"),
            React.createElement("button", { onClick: () => onEditSession(s.id, { dur: Math.max(15, (s.dur || 60) - 15) }), className: "pl-btn px-2 py-1 rounded-l mono text-xs" }, "\u2212"),
            React.createElement("span", { className: "mono text-xs px-2 py-1 border-t border-b", style: { borderColor: "var(--line)", minWidth: 56, textAlign: "center" } }, durLabel(s.dur || 60)),
            React.createElement("button", { onClick: () => onEditSession(s.id, { dur: Math.min(300, (s.dur || 60) + 15) }), className: "pl-btn px-2 py-1 rounded-r mono text-xs" }, "+"),
            React.createElement("button", { onClick: () => onRemoveSession(s.id), className: "pl-btn ml-auto px-2 py-1 rounded", style: { color: lift("#A03A5E"), borderColor: hexA(lift("#A03A5E"), .5) }, "aria-label": "L\u00F6schen" },
                React.createElement(Trash2, { size: 12 }))),
        React.createElement("div", { className: "flex items-center gap-2" },
            React.createElement("span", { className: "mono text-xs pl-muted", style: { width: 54, whiteSpace: "nowrap" } }, "Wie hart"),
            React.createElement("div", { className: "flex gap-1 flex-1" }, [1, 2, 3, 4, 5].map((r) => (React.createElement("button", { key: r, onClick: () => onEditSession(s.id, { rpe: r }), className: "pl-btn flex-1 py-1 rounded mono text-xs", style: (s.rpe || 3) === r ? { background: satt(ty.color), color: "#FFF", borderColor: satt(ty.color) } : {} }, r))))),
        React.createElement("input", { value: s.note || "", placeholder: "Notiz \u2014 Projekte, S\u00E4tze, Finger", onChange: (e) => onEditSession(s.id, { note: e.target.value }), className: "pl-input px-2 py-1.5 rounded text-sm" })));
}
function TrainingSummary({ training, heuteKey, onOpen }) {
    const t = training || initTraining();
    const st = trainingStats(t, heuteKey);
    return (React.createElement("button", { onClick: onOpen, className: "pl-card rounded p-3 flex items-center gap-3 text-left w-full" },
        React.createElement("div", { className: "flex flex-col flex-1 min-w-0" },
            React.createElement("span", { className: "mono text-xs pl-muted" },
                "Training \u00B7 letzte ",
                st.win,
                " Tage"),
            React.createElement("span", { className: "text-sm truncate" }, st.komplett ? "Zyklus komplett"
                : st.naechster ? "als Nächstes " + st.naechster.ty.name.split(" · ")[0]
                    : "nichts offen")),
        React.createElement("span", { className: "mono text-2xl font-medium", style: { color: lift(st.komplett ? "#1E6E5A" : st.ist === 0 ? "#A03A5E" : "#8A4E1C") } },
            st.ist,
            "/",
            st.soll)));
}

/* ════════════════ Fehlerabfangung ════════════════ */
class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { error: null };
    }
    static getDerivedStateFromError(error) {
        return { error };
    }
    render() {
        var _a;
        if (this.state.error) {
            return (React.createElement("div", { style: { minHeight: "100vh", background: "#1F5A93", color: "#132A42", padding: 24 } },
                React.createElement("div", { style: {
                        maxWidth: 560, margin: "0 auto", background: "#FFFFFF",
                        borderRadius: 14, padding: 20,
                    } },
                    React.createElement("h2", { style: { fontSize: 18, fontWeight: 600, marginBottom: 8 } }, "Der Planer ist abgest\u00FCrzt"),
                    React.createElement("p", { style: { fontSize: 14, color: "#53677C", marginBottom: 12 } }, "Schick mir den folgenden Text, dann finde ich die Ursache sofort:"),
                    React.createElement("pre", { style: {
                            fontFamily: "ui-monospace, monospace", fontSize: 12, whiteSpace: "pre-wrap",
                            background: "#ECF2F8", padding: 12, borderRadius: 8, overflowX: "auto",
                        } }, String(((_a = this.state.error) === null || _a === void 0 ? void 0 : _a.message) || this.state.error)),
                    React.createElement("button", { onClick: () => this.setState({ error: null }), style: {
                            marginTop: 12, padding: "10px 16px", borderRadius: 999,
                            background: "#132A42", color: "#FFFFFF", border: "none",
                            fontSize: 14, cursor: "pointer",
                        } }, "Nochmal versuchen"))));
        }
        return this.props.children;
    }
}
function Wochenplaner() {
    return (React.createElement(ErrorBoundary, null,
        React.createElement(PlannerApp, null)));
}
const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(React.createElement(Wochenplaner));

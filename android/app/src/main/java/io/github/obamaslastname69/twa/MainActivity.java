package io.github.obamaslastname69.twa;

import android.app.Activity;
import android.content.ComponentName;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.view.ViewGroup;
import android.webkit.CookieManager;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.lang.ref.WeakReference;

/**
 * Der Wochenplaner als eigenstaendige App.
 *
 * Bewusst KEINE TWA: Eine TWA leiht sich den Motor eines grossen Browsers,
 * und genau der steht auf diesem Geraet nicht zur Verfuegung. Diese App
 * bringt ihren Motor ueber die Android System WebView selbst mit - die ist
 * ein Systembaustein und auch dann da, wenn Chrome fehlt.
 *
 * Zwei Dinge sind dabei heikel und deshalb hier besonders behandelt:
 *
 * 1. Die Google-Anmeldung. Google verweigert sie grundsaetzlich in
 *    eingebetteten Ansichten. Deshalb wird alles, was nicht zum Planer
 *    gehoert, nach draussen in den Browser gereicht. Google leitet danach
 *    auf die Planer-Adresse zurueck, und weil die Adresse in der
 *    assetlinks.json als zu dieser App gehoerend bestaetigt ist, gibt
 *    Android die Rueckkehr direkt an uns statt an den Browser.
 *
 * 2. Der Zugangsschluessel steht in der Rueckkehr-Adresse hinter dem
 *    Rautezeichen. Deshalb wird die Adresse des Intents immer vollstaendig
 *    weitergereicht - wer hier nur Pfad und Abfrage nimmt, verliert ihn.
 */
public class MainActivity extends Activity {

    private static final String START = "https://obamaslastname69.github.io/Planer/";
    private static final String HOST = "obamaslastname69.github.io";
    private static final int WUNSCH_HINWEISE = 7001;

    /* Ob der Planer gerade zu sehen ist */
    static volatile boolean sichtbar = false;
    private static WeakReference<MainActivity> offen = new WeakReference<>(null);

    private WebView web;

    /**
     * Die Bruecke, ueber die der Planer Erinnerungen stellen kann.
     *
     * In einer WebView gibt es weder Push noch die Notification-
     * Schnittstelle des Browsers. Stattdessen reicht die Seite ihre
     * naechsten Weckzeiten hier herein, und Android weckt - auch bei
     * geschlossener App. Was ansteht, verlaesst das Geraet dabei nicht.
     *
     * Achtung: Diese Methoden laufen auf einem eigenen Faden, nicht auf
     * dem der Oberflaeche. Alles, was die Oberflaeche anfasst, muss
     * deshalb dorthin geschickt werden.
     */
    private class Bruecke {

        @android.webkit.JavascriptInterface
        public boolean vorhanden() {
            return true;
        }

        @android.webkit.JavascriptInterface
        public boolean erlaubt() {
            return Wecker.erlaubt(MainActivity.this);
        }

        @android.webkit.JavascriptInterface
        public void erlaubnisAnfragen() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    /* Vor Android 13 gibt es keine Frage, nur den Schalter */
                    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) {
                        einstellungOeffnen("hinweise");
                        return;
                    }
                    requestPermissions(
                            new String[]{ android.Manifest.permission.POST_NOTIFICATIONS },
                            WUNSCH_HINWEISE);
                }
            });
        }

        /** Die ganze Liste als JSON, Aufbau siehe hinweise.js */
        @android.webkit.JavascriptInterface
        public int stellen(String json) {
            return Wecker.stellen(MainActivity.this, json);
        }

        /** Was daraus geworden ist, samt auf spaeter Verschobenem */
        @android.webkit.JavascriptInterface
        public String liste() {
            return Wecker.liste(MainActivity.this);
        }

        /** Was am Hinweis erledigt wurde. Einmal geholt, ist es weg. */
        @android.webkit.JavascriptInterface
        public String handgriffe() {
            return Wecker.handgriffe(MainActivity.this);
        }

        /** Ob dem Wecker etwas im Weg steht */
        @android.webkit.JavascriptInterface
        public String zustand() {
            return Wecker.zustand(MainActivity.this);
        }

        /** Fuehrt an die Stelle, wo es sich wegraeumen laesst */
        @android.webkit.JavascriptInterface
        public void einstellung(final String was) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    einstellungOeffnen(was);
                }
            });
        }

        @android.webkit.JavascriptInterface
        public void probe(int sekunden) {
            Wecker.probe(MainActivity.this, sekunden);
        }

        @android.webkit.JavascriptInterface
        public void testen() {
            Wecker.beispiel(MainActivity.this, "Wochenplaner", "So sieht eine Erinnerung aus.");
        }
    }

    private void einstellungOeffnen(String was) {
        Uri paket = Uri.fromParts("package", getPackageName(), null);
        Intent ziel = null;
        if ("hinweise".equals(was) && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            ziel = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                    .putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName());
        } else if ("genau".equals(was) && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            ziel = new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, paket);
        } else if ("akku".equals(was)) {
            ziel = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, paket);
        } else if ("autostart".equals(was)) {
            /* Gibt es nur auf Xiaomi, und dort nur unter diesem Namen */
            ziel = new Intent().setComponent(new ComponentName("com.miui.securitycenter",
                    "com.miui.permcenter.autostart.AutoStartManagementActivity"));
        }
        /* Fehlt die Seite auf diesem Handy, tut es die allgemeine zur App */
        if (ziel == null || !starten(ziel)) {
            starten(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, paket));
        }
    }

    private boolean starten(Intent ziel) {
        try {
            startActivity(ziel);
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    /** Der offenen Seite Bescheid geben. Ist sie zu, holt sie es nach. */
    static void sagDerSeite(String ereignis) {
        MainActivity a = offen.get();
        if (a != null && a.web != null) {
            a.web.evaluateJavascript("window.dispatchEvent(new Event('" + ereignis + "'))", null);
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        sichtbar = true;
    }

    @Override
    protected void onPause() {
        sichtbar = false;
        super.onPause();
    }

    @Override
    protected void onCreate(Bundle zustand) {
        super.onCreate(zustand);

        offen = new WeakReference<>(this);
        web = new WebView(this);
        web.setLayoutParams(new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        /* localStorage - ohne das waere der gesamte Planer nach jedem Start leer */
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        /* Der Weckton soll ohne vorheriges Antippen kommen duerfen */
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        /* Kennzeichen, an dem die Seite merkt, dass sie in dieser App laeuft.
           Noetig, weil eine WebView sich nicht als "standalone" meldet: Ohne
           das hielte der Planer sich fuer eine Webseite und wuerde die
           Anmeldung ueber ein Popup-Fenster versuchen. Popups gibt es hier
           nicht - das Ergebnis war eine weisse Seite. */
        s.setUserAgentString(s.getUserAgentString() + " PlanerApp/1");

        CookieManager.getInstance().setAcceptCookie(true);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            CookieManager.getInstance().setAcceptThirdPartyCookies(web, true);
        }

        Wecker.kanalAnlegen(this);
        web.addJavascriptInterface(new Bruecke(), "PlanerWecker");

        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView ansicht, WebResourceRequest anfrage) {
                /* Nur die Hauptseite nach draussen reichen. Rahmen im
                   Inneren gehoeren der Seite: Googles Anmeldebibliothek
                   laedt darin eigene Adressen, und die hier hinauszuwerfen
                   riss den Nutzer mitten im Vorgang in den Browser - auf
                   eine leere Seite, die nie zum Anschauen gedacht war. */
                if (anfrage != null && !anfrage.isForMainFrame()) return false;
                return nachDraussen(anfrage == null ? null : anfrage.getUrl());
            }

            @SuppressWarnings("deprecation")
            @Override
            public boolean shouldOverrideUrlLoading(WebView ansicht, String adresse) {
                return nachDraussen(Uri.parse(adresse));
            }

            /* Statt einer weissen Flaeche sagen, was nicht ging. Eine leere
               Seite ohne Hinweis ist das Schlimmste, was eine App tun kann. */
            @Override
            public void onReceivedError(WebView ansicht, WebResourceRequest anfrage,
                                        android.webkit.WebResourceError fehler) {
                if (anfrage != null && !anfrage.isForMainFrame()) return;
                String text = fehler != null ? String.valueOf(fehler.getDescription()) : "unbekannt";
                zeigeFehler(text, anfrage != null ? anfrage.getUrl().toString() : "");
            }

            @SuppressWarnings("deprecation")
            @Override
            public void onReceivedError(WebView ansicht, int code, String beschreibung, String adresse) {
                zeigeFehler(beschreibung, adresse);
            }
        });

        setContentView(web);

        if (zustand != null) {
            web.restoreState(zustand);
        } else {
            web.loadUrl(adresseAusIntent(getIntent()));
        }
    }

    /**
     * Alles, was nicht zum Planer gehoert, gehoert in den Browser - allen
     * voran die Google-Anmeldung, die hier drin scheitern wuerde.
     */
    private boolean nachDraussen(Uri ziel) {
        if (ziel == null) return false;
        if (HOST.equals(ziel.getHost())) return false;
        /* Kein Browser da, der das oeffnen koennte: dann lieber hier
           anzeigen als gar nichts tun. */
        return starten(new Intent(Intent.ACTION_VIEW, ziel));
    }

    /**
     * Die volle Adresse inklusive allem hinter dem Rautezeichen.
     *
     * Kommt die Anmeldung zurueck, geschieht das ueber planer://auth#...
     * und nicht ueber die normale Adresse: Google schickt die Antwort an
     * eine gewoehnliche https-Adresse, die im Browser landet, und ein
     * fremder Browser reicht so eine Adresse nicht an uns weiter. Ein
     * eigenes Schema dagegen reicht er weiter - deshalb bringt die Seite
     * das Token auf diesem Weg zu uns.
     */
    private String adresseAusIntent(Intent absicht) {
        if (absicht == null || absicht.getData() == null) return START;
        Uri d = absicht.getData();
        if ("planer".equals(d.getScheme())) {
            String rest = d.getEncodedFragment();
            return (rest == null || rest.isEmpty()) ? START : START + "#" + rest;
        }
        if (HOST.equals(d.getHost())) return d.toString();
        return START;
    }

    /** Eine lesbare Seite statt weisser Leere */
    private void zeigeFehler(String grund, String adresse) {
        String html = "<!DOCTYPE html><html lang=de><meta charset=utf-8>"
                + "<meta name=viewport content='width=device-width,initial-scale=1'>"
                + "<body style=\"background:#E9F0F7;color:#132A42;margin:0;padding:24px;"
                + "font-family:ui-monospace,monospace;font-size:13px;line-height:1.6\">"
                + "<div style=\"max-width:40ch;margin:0 auto;background:#FFFFFF;"
                + "border:1px solid #D0DDE9;border-radius:12px;padding:18px\">"
                + "<div style=\"font-weight:600;font-size:15px;margin-bottom:8px\">"
                + "Die Seite konnte nicht geladen werden</div>"
                + "<p>Meist fehlt nur das Netz. Der Planer selbst ist nicht kaputt — "
                + "deine Daten liegen auf dem Gerät.</p>"
                + "<pre style=\"white-space:pre-wrap;background:#ECF2F8;padding:10px;"
                + "border-radius:4px;font-size:12px\">" + escape(grund) + "\n" + escape(adresse) + "</pre>"
                + "<p><a href=\"" + START + "\" style=\"color:#1F5A93\">Nochmal versuchen</a></p>"
                + "</div></body></html>";
        if (web != null) web.loadDataWithBaseURL(START, html, "text/html", "utf-8", null);
    }

    private static String escape(String s) {
        if (s == null) return "";
        return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;");
    }

    /** Rueckkehr von der Google-Anmeldung */
    @Override
    protected void onNewIntent(Intent absicht) {
        super.onNewIntent(absicht);
        setIntent(absicht);
        if (web != null && absicht != null && absicht.getData() != null) {
            wirklichNeuLaden(adresseAusIntent(absicht));
        }
    }

    /**
     * Eine Adresse laden und dabei sicherstellen, dass die Seite auch
     * wirklich neu startet.
     *
     * Unterscheidet sich die neue Adresse nur hinter dem Rautezeichen,
     * laedt eine WebView die Seite NICHT neu - sie springt nur innerhalb
     * des bestehenden Dokuments. Genau das passiert bei der Rueckkehr von
     * der Anmeldung, denn dort steht das Token. Der Code, der es
     * entgegennimmt, laeuft aber nur beim Laden der Seite und kam so nie
     * an die Reihe. Deshalb erst das Dokument wechseln.
     */
    private void wirklichNeuLaden(final String ziel) {
        web.loadUrl("about:blank");
        web.post(new Runnable() {
            @Override
            public void run() {
                web.loadUrl(ziel);
            }
        });
    }

    @Override
    protected void onSaveInstanceState(Bundle zustand) {
        super.onSaveInstanceState(zustand);
        if (web != null) web.saveState(zustand);
    }

    @Override
    public void onBackPressed() {
        if (web != null && web.canGoBack()) {
            web.goBack();
        } else {
            super.onBackPressed();
        }
    }
}

package io.github.obamaslastname69.twa;

import android.app.ActivityManager;
import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.drawable.Icon;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Calendar;
import java.util.Date;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.TreeSet;

/**
 * Erinnerungen, die das Betriebssystem stellt.
 *
 * In einer WebView gibt es weder die Push- noch die Notification-
 * Schnittstelle des Browsers. Die Erinnerungen muessen deshalb hier
 * liegen: Der Planer reicht seine Liste herein, Android weckt zur rechten
 * Zeit - auch wenn die App geschlossen ist. Was ansteht, verlaesst das
 * Telefon dabei nicht.
 *
 * Der Wecker selbst traegt keinen Inhalt. Klingelt er, wird in der
 * aufbewahrten Liste nachgesehen, was faellig und noch nicht gezeigt ist.
 * So kommt jede Erinnerung genau einmal, auch wenn zwischendurch neu
 * gestellt wurde oder ein Alarm verlorenging.
 *
 * Text und Regeln sind dieselben wie in hinweise.js - wer hier etwas
 * aendert, aendert es auch dort.
 */
final class Wecker {

    static final String AKTION = "io.github.obamaslastname69.twa.WECKEN";
    static final String AKTION_GRIFF = "io.github.obamaslastname69.twa.GRIFF";
    static final String AKTION_PROBE = "io.github.obamaslastname69.twa.PROBE";
    static final String FELD_WAS = "was";
    static final String FELD_EINTRAG = "eintrag";
    static final String FELD_WAHL = "wahl";

    /* Ein Kanal laesst sich nachtraeglich nicht mehr aendern. Der erste
       hatte keine Vibration, deshalb gibt es einen zweiten. */
    static final String KANAL = "planer-erinnerungen-2";
    private static final String KANAL_ALT = "planer-erinnerungen";
    private static final long[] VIBRATION = { 0, 140, 70, 140 };

    private static final String SPEICHER = "planer-wecker";
    private static final String LISTE = "erinnerungen";
    private static final String HANDGRIFFE = "handgriffe";
    private static final String PROBE = "probe";

    /* So viele Zeitpunkte sind gleichzeitig gestellt. Nach jedem Klingeln
       wird nachgelegt, es geht also nichts verloren. */
    private static final int HOECHSTENS = 50;
    private static final long MIN = 60000;
    /* So lange wird eine verpasste Erinnerung noch nachgereicht: nach
       einem Wecker oder Neustart eine Stunde, beim Oeffnen der App nur,
       was gerade erst war. */
    private static final long NACHFRIST = 60 * MIN;
    private static final long NACHFRIST_OFFEN = 10 * MIN;
    private static final String SPAETER = "~spaeter";
    private static final int NR = 1;

    /* Diese Hersteller legen Apps schlafen, solange man sie nicht
       ausdruecklich ausnimmt. Ein Verzeichnis fuehrt dontkillmyapp.com. */
    private static final List<String> STRENG = Arrays.asList("xiaomi", "redmi", "poco",
            "huawei", "honor", "oppo", "realme", "oneplus", "vivo", "samsung");

    private Wecker() { }

    /* ── Die Liste ─────────────────────────────────────────── */

    private static SharedPreferences speicher(Context c) {
        return c.getSharedPreferences(SPEICHER, Context.MODE_PRIVATE);
    }

    private static JSONArray lesen(Context c, String was) {
        try {
            return new JSONArray(speicher(c).getString(was, "[]"));
        } catch (JSONException e) {
            return new JSONArray();
        }
    }

    private static void ablegen(Context c, String was, JSONArray liste) {
        speicher(c).edit().putString(was, liste.toString()).apply();
    }

    static synchronized String liste(Context c) {
        return lesen(c, LISTE).toString();
    }

    private static List<JSONObject> eintraege(JSONArray liste) {
        List<JSONObject> raus = new ArrayList<>();
        for (int i = 0; i < liste.length(); i++) {
            JSONObject e = liste.optJSONObject(i);
            if (e != null) raus.add(e);
        }
        return raus;
    }

    /* Der Planer kannte frueher keine Kennungen */
    private static String id(JSONObject e) {
        String id = e.optString("id");
        return id.isEmpty() ? "w" + e.optLong("weckzeit") + e.optString("titel") : id;
    }

    /**
     * Die neue Liste ersetzt die alte. Zwei Dinge ueberleben: das Haekchen
     * "schon gezeigt", solange sich die Weckzeit nicht geaendert hat, und
     * was auf spaeter verschoben wurde. Ist der Termin inzwischen
     * geloescht oder verlegt, ist auch das hinfaellig.
     */
    private static JSONArray mischen(List<JSONObject> alt, List<JSONObject> neu, long jetzt)
            throws JSONException {
        Map<String, JSONObject> frueher = new HashMap<>();
        for (JSONObject a : alt) frueher.put(id(a), a);
        JSONArray raus = new JSONArray();
        for (JSONObject e : neu) {
            JSONObject a = frueher.get(id(e));
            if (a != null && a.optLong("weckzeit") == e.optLong("weckzeit")) {
                if (a.has("gezeigt")) e.put("gezeigt", a.optLong("gezeigt"));
            } else if (e.optLong("weckzeit") <= jetzt) {
                /* Gerade erst eingetragen und die Weckzeit ist schon vorbei:
                   Wer den Termin eben getippt hat, weiss von ihm. */
                e.put("gezeigt", jetzt);
            }
            raus.put(e);
            JSONObject s = frueher.get(id(e) + SPAETER);
            if (s != null && !s.has("gezeigt") && s.optLong("beginn") == e.optLong("beginn")
                    && s.optLong("weckzeit") > jetzt - NACHFRIST) {
                raus.put(verschoben(e, s.optLong("weckzeit")));
            }
        }
        return raus;
    }

    private static JSONObject verschoben(JSONObject e, long weckzeit) throws JSONException {
        JSONObject s = new JSONObject(e.toString());
        s.remove("gezeigt");
        s.put("id", id(e).replace(SPAETER, "") + SPAETER);
        s.put("weckzeit", weckzeit);
        return s;
    }

    /* ── Stellen ───────────────────────────────────────────── */

    /**
     * Alle Erinnerungen neu stellen. Der Planer schickt einfach immer den
     * ganzen Stand, ohne Buch darueber zu fuehren, was sich geaendert hat.
     */
    static synchronized int stellen(Context c, String json) {
        try {
            ablegen(c, LISTE, mischen(eintraege(lesen(c, LISTE)),
                    eintraege(new JSONArray(json)), System.currentTimeMillis()));
        } catch (JSONException e) {
            return 0;
        }
        zeigeFaellige(c, NACHFRIST_OFFEN);
        return planen(c);
    }

    /** Ein Wecker hat geklingelt, oder das Telefon wurde neu gestartet. */
    static synchronized void geweckt(Context c) {
        zeigeFaellige(c, NACHFRIST);
        planen(c);
    }

    /**
     * Fuer jeden kommenden Zeitpunkt einen Wecker. Die Plaetze sind
     * durchnummeriert; ein neuer Wecker auf demselben Platz ersetzt den
     * alten, und was uebrig ist, wird abgesagt.
     */
    private static int planen(Context c) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return 0;
        long jetzt = System.currentTimeMillis();
        TreeSet<Long> zeiten = new TreeSet<>();
        for (JSONObject e : eintraege(lesen(c, LISTE))) {
            long zeit = e.optLong("weckzeit");
            if (!e.has("gezeigt") && zeit > jetzt) zeiten.add(zeit);
        }
        int nr = 0;
        for (long zeit : zeiten) {
            if (nr == HOECHSTENS) break;
            stelle(c, am, zeit, anstoss(c, AKTION, nr));
            nr++;
        }
        for (int uebrig = nr; uebrig < HOECHSTENS; uebrig++) am.cancel(anstoss(c, AKTION, uebrig));
        return nr;
    }

    private static PendingIntent anstoss(Context c, String aktion, int nr) {
        Intent absicht = new Intent(c, WeckerEmpfaenger.class);
        absicht.setAction(aktion);
        /* Eigene Kennung je Alarm, sonst ueberschreiben sie sich */
        absicht.setData(Uri.parse("planer-wecker://" + nr));
        return PendingIntent.getBroadcast(c, nr, absicht,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    /* Genau wecken, wo erlaubt. Sonst ungefaehr - lieber ein paar Minuten
       spaeter als gar nicht. */
    private static void stelle(Context c, AlarmManager am, long zeit, PendingIntent pi) {
        if (genau(c)) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, zeit, pi);
        else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, zeit, pi);
    }

    /* ── Zeigen ────────────────────────────────────────────── */

    private static void zeigeFaellige(Context c, long frist) {
        long jetzt = System.currentTimeMillis();
        JSONArray liste = lesen(c, LISTE);
        boolean etwas = false;
        for (JSONObject e : eintraege(liste)) {
            long zeit = e.optLong("weckzeit");
            if (e.has("gezeigt") || zeit > jetzt || zeit <= jetzt - frist || !brauchbar(e, jetzt)) continue;
            try {
                e.put("gezeigt", jetzt);
            } catch (JSONException f) {
                continue;
            }
            etwas = true;
            /* Ist die App offen, klingelt der Fokus-Timer dort selbst */
            if ("fokus".equals(e.optString("art")) && MainActivity.sichtbar) continue;
            zeigen(c, e, jetzt);
        }
        if (etwas) ablegen(c, LISTE, liste);
    }

    /* Hat die Erinnerung noch einen Sinn? Ein Termin, bis er vorbei ist;
       eine Gewohnheit, solange der Tag laeuft. */
    private static boolean brauchbar(JSONObject e, long jetzt) {
        long beginn = e.optLong("beginn", e.optLong("weckzeit"));
        if ("gewohnheit".equals(e.optString("art"))) {
            Calendar morgen = Calendar.getInstance();
            morgen.setTimeInMillis(beginn);
            morgen.set(morgen.get(Calendar.YEAR), morgen.get(Calendar.MONTH), morgen.get(Calendar.DATE) + 1, 0, 0, 0);
            return jetzt < morgen.getTimeInMillis();
        }
        return jetzt < Math.max(e.optLong("ende"), beginn + 5 * MIN);
    }

    private static void zeigen(Context c, JSONObject e, long jetzt) {
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        kanalAnlegen(c);
        String titel = e.optString("titel");
        String text = text(e, jetzt);
        String art = e.optString("art");
        long beginn = e.optLong("beginn");
        long ende = e.optLong("ende");

        Intent oeffnen = new Intent(c, MainActivity.class);
        oeffnen.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        Notification.Builder b;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            b = new Notification.Builder(c, KANAL);
            /* Was vorbei ist, muss nicht in der Leiste liegen bleiben */
            if (ende > jetzt) b.setTimeoutAfter(ende - jetzt);
        } else {
            b = new Notification.Builder(c)
                    .setPriority(Notification.PRIORITY_HIGH)
                    .setDefaults(Notification.DEFAULT_SOUND)
                    .setVibrate(VIBRATION);
        }
        b.setContentTitle(titel.isEmpty() ? "Termin" : titel)
                .setContentText(text)
                .setStyle(new Notification.BigTextStyle().bigText(text))
                .setSmallIcon(R.drawable.ic_hinweis)
                .setColor(0xFF1F5A93)
                .setCategory(Notification.CATEGORY_REMINDER)
                .setAutoCancel(true)
                .setContentIntent(PendingIntent.getActivity(c, 0, oeffnen,
                        PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        if ("gewohnheit".equals(art)) b.addAction(knopf(c, e, "erledigt", "Erledigt", 0));
        if (beginn > 0 && !"fokus".equals(art)) {
            /* 0 heisst: zu Beginn. Sonst die Minuten von jetzt an. */
            int wahl = "gewohnheit".equals(art) ? 30 : beginn - jetzt >= 3 * MIN ? 0 : 10;
            b.addAction(knopf(c, e, "spaeter", wahl == 0 ? "Zu Beginn nochmal" : "In " + wahl + " Min. nochmal", wahl));
        }
        nm.notify(id(e), NR, b.build());
    }

    private static Notification.Action knopf(Context c, JSONObject e, String was, String wort, int wahl) {
        Intent absicht = new Intent(c, WeckerEmpfaenger.class);
        absicht.setAction(AKTION_GRIFF);
        absicht.setData(Uri.fromParts("planer-griff", was + "/" + id(e), null));
        absicht.putExtra(FELD_WAS, was);
        absicht.putExtra(FELD_EINTRAG, e.toString());
        absicht.putExtra(FELD_WAHL, wahl);
        return new Notification.Action.Builder(Icon.createWithResource(c, R.drawable.ic_hinweis), wort,
                PendingIntent.getBroadcast(c, 0, absicht,
                        PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE)).build();
    }

    /* "in 10 Min. · 14:45–16:15 · HS 3". Gerechnet wird beim Zeigen und
       nicht beim Stellen: Kommt der Wecker spaeter, stimmt es trotzdem. */
    static String text(JSONObject e, long jetzt) {
        long beginn = e.optLong("beginn");
        String art = e.optString("art");
        if (beginn == 0 || "fokus".equals(art)) return e.optString("text");
        if ("gewohnheit".equals(art)) return "Gewohnheit · " + uhr(beginn);
        long min = Math.round((beginn - jetzt) / (double) MIN);
        String wann = min > 0 ? "in " + dauer(min) : min > -2 ? "jetzt" : "läuft seit " + dauer(-min);
        long ende = e.optLong("ende");
        String ort = e.optString("ort");
        return wann + " · " + uhr(beginn) + (ende > beginn ? "–" + uhr(ende) : "")
                + (ort.isEmpty() ? "" : " · " + ort);
    }

    private static String uhr(long ms) {
        return new SimpleDateFormat("HH:mm", Locale.GERMANY).format(new Date(ms));
    }

    private static String dauer(long min) {
        if (min < 60) return min + " Min.";
        return min / 60 + " Std." + (min % 60 == 0 ? "" : " " + min % 60 + " Min.");
    }

    static void kanalAnlegen(Context c) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null || nm.getNotificationChannel(KANAL) != null) return;
        NotificationChannel kanal = new NotificationChannel(
                KANAL, "Erinnerungen", NotificationManager.IMPORTANCE_HIGH);
        kanal.setDescription("Kurz bevor etwas ansteht");
        kanal.enableVibration(true);
        kanal.setVibrationPattern(VIBRATION);
        nm.createNotificationChannel(kanal);
        nm.deleteNotificationChannel(KANAL_ALT);
    }

    /* ── Knoepfe am Hinweis ────────────────────────────────── */

    static synchronized void griff(Context c, Intent absicht) {
        try {
            JSONObject e = new JSONObject(absicht.getStringExtra(FELD_EINTRAG));
            NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) nm.cancel(id(e), NR);
            if ("erledigt".equals(absicht.getStringExtra(FELD_WAS))) {
                /* Abhaken kann nur der Planer. Der ist vielleicht gerade zu -
                   also aufschreiben, er holt es sich. */
                JSONArray liste = lesen(c, HANDGRIFFE);
                liste.put(new JSONObject().put("was", "erledigt")
                        .put("routine", e.optString("routine")).put("tag", e.optString("tag")));
                ablegen(c, HANDGRIFFE, liste);
                MainActivity.sagDerSeite("planer-handgriff");
                return;
            }
            long jetzt = System.currentTimeMillis();
            int wahl = absicht.getIntExtra(FELD_WAHL, 10);
            long beginn = e.optLong("beginn");
            JSONObject s = verschoben(e, wahl == 0 && beginn > jetzt + 30000
                    ? beginn : jetzt + (wahl == 0 ? 10 : wahl) * MIN);
            JSONArray liste = new JSONArray();
            for (JSONObject a : eintraege(lesen(c, LISTE))) if (!id(a).equals(id(s))) liste.put(a);
            ablegen(c, LISTE, liste.put(s));
            planen(c);
        } catch (JSONException e) {
            /* Ein Hinweis ohne lesbaren Inhalt: nichts zu tun */
        }
    }

    static synchronized String handgriffe(Context c) {
        String liste = lesen(c, HANDGRIFFE).toString();
        speicher(c).edit().remove(HANDGRIFFE).apply();
        return liste;
    }

    /* ── Ausprobieren ──────────────────────────────────────── */

    /** Eine echte Probe: derselbe Weg, den jede Erinnerung geht. */
    static void probe(Context c, int sekunden) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am != null) stelle(c, am, System.currentTimeMillis() + sekunden * 1000L, anstoss(c, AKTION_PROBE, 0));
    }

    static void probeAngekommen(Context c) {
        speicher(c).edit().putLong(PROBE, System.currentTimeMillis()).apply();
        beispiel(c, "Klappt!", "So klingelt eine Erinnerung, auch bei gesperrtem Handy.");
    }

    static void beispiel(Context c, String titel, String text) {
        try {
            zeigen(c, new JSONObject().put("id", "probe").put("titel", titel).put("text", text),
                    System.currentTimeMillis());
        } catch (JSONException e) {
            /* Kann bei festen Texten nicht vorkommen */
        }
    }

    /* ── Was koennte im Weg stehen? ────────────────────────── */

    static boolean erlaubt(Context c) {
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        return nm != null && nm.areNotificationsEnabled();
    }

    private static boolean kanalOffen(Context c) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return true;
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        NotificationChannel kanal = nm == null ? null : nm.getNotificationChannel(KANAL);
        return kanal == null || kanal.getImportance() != NotificationManager.IMPORTANCE_NONE;
    }

    private static boolean genau(Context c) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return true;
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        return am != null && am.canScheduleExactAlarms();
    }

    /* Auf den meisten Handys stoert das uebliche Akku-Sparen die Wecker
       nicht. Gemeldet wird es nur, wo es erfahrungsgemaess schadet. */
    private static boolean akkuFrei(Context c) {
        PowerManager pm = (PowerManager) c.getSystemService(Context.POWER_SERVICE);
        if (pm == null || pm.isIgnoringBatteryOptimizations(c.getPackageName())) return true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            ActivityManager am = (ActivityManager) c.getSystemService(Context.ACTIVITY_SERVICE);
            if (am != null && am.isBackgroundRestricted()) return false;
        }
        return !STRENG.contains(Build.MANUFACTURER.toLowerCase(Locale.ROOT));
    }

    static String zustand(Context c) {
        try {
            return new JSONObject()
                    .put("hinweise", erlaubt(c) && kanalOffen(c))
                    .put("genau", genau(c))
                    .put("akku", akkuFrei(c))
                    .put("xiaomi", STRENG.indexOf(Build.MANUFACTURER.toLowerCase(Locale.ROOT)) >= 0
                            && STRENG.indexOf(Build.MANUFACTURER.toLowerCase(Locale.ROOT)) < 3)
                    .put("probe", speicher(c).getLong(PROBE, 0))
                    .toString();
        } catch (JSONException e) {
            return "{}";
        }
    }
}

package io.github.obamaslastname69.twa;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/**
 * Nimmt entgegen, was der Wecker ausloest und was am Hinweis getippt wird.
 *
 * Alles Uebrige sind Meldungen des Systems: Nach einem Neustart sind die
 * Alarme weg und muessen aus der aufbewahrten Liste neu gestellt werden,
 * sonst herrschte ab dann Stille. Dasselbe nach einer neuen Fassung der App.
 */
public class WeckerEmpfaenger extends BroadcastReceiver {

    @Override
    public void onReceive(Context c, Intent absicht) {
        String aktion = absicht == null ? null : absicht.getAction();
        if (Wecker.AKTION_GRIFF.equals(aktion)) Wecker.griff(c, absicht);
        else if (Wecker.AKTION_PROBE.equals(aktion)) Wecker.probeAngekommen(c);
        else if (aktion != null) Wecker.geweckt(c);
    }
}

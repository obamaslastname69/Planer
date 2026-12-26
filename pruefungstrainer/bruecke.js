// Verbindet den Prüfungstrainer mit dem Planer. Auf claude.ai liefert die Seite window.claude selbst, hier macht es diese Datei:
//  sample     Fragen an Claude über den Schlüssel, der im Planer hinterlegt ist. Ohne Schlüssel zeigt der Trainer den Knopf "Für den Chat kopieren".
//  db, user   Lernstand und Gespräche im Speicher dieses Geräts. Den Abgleich zwischen Handy und PC macht der Planer (app.js, "Prüfungstrainer").
(() => {
  const SCHLUESSEL = 'planer:anthropic', ABLAGE = 'pruefungstrainer-ablage', MODELL = 'claude-sonnet-5-6';

  // ---------- Speicher ----------
  const lies = () => { try { return JSON.parse(localStorage.getItem(ABLAGE)) || {}; } catch { return {}; } };
  const hoerer = [];
  const blatt = id => { const d = lies()[id]; return { id, exists: !!d, data: () => d, metadata: { fromCache: false } }; };
  const db = {
    doc(pfad) {
      const id = pfad.split('/').pop();
      return {
        async set(d) { localStorage.setItem(ABLAGE, JSON.stringify({ ...lies(), [id]: d })); },
        onSnapshot(f) { const ruf = () => f(blatt(id)); hoerer.push(ruf); setTimeout(ruf); return () => hoerer.splice(hoerer.indexOf(ruf), 1); },
      };
    },
    collection: () => ({ get: async () => ({ metadata: { fromCache: false }, docs: Object.keys(lies()).map(blatt) }) }),
  };
  addEventListener('storage', e => { if (e.key === ABLAGE) hoerer.forEach(f => f()); });   // der Planer hat etwas vom anderen Gerät geholt

  // ---------- Claude ----------
  const schluessel = () => { try { return localStorage.getItem(SCHLUESSEL) || ''; } catch { return ''; } };
  async function klein(datei) {                         // Handyfotos verkleinern, sonst sind sie für die Anfrage zu groß
    try {
      const b = await createImageBitmap(datei), f = Math.min(1, 1568 / Math.max(b.width, b.height)), c = document.createElement('canvas');
      c.width = Math.round(b.width * f); c.height = Math.round(b.height * f); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
      return { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: c.toDataURL('image/jpeg', .85).split(',')[1] } };
    } catch { throw { code: 'image_rejected' }; }
  }
  async function hol(messages, { signal, onText } = {}) {
    let text = '', ende = '', rest = '';
    try {
      const r = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST', signal,
        headers: { 'content-type': 'application/json', 'x-api-key': schluessel(), 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
        body: JSON.stringify({ model: MODELL, max_tokens: 8000, stream: true, messages }),
      });
      if (!r.ok) throw { code: r.status === 401 || r.status === 403 ? 'not_granted' : r.status === 429 || r.status === 529 ? 'rate_limited' : 'upstream_error' };
      const leser = r.body.getReader(), wort = new TextDecoder();
      for (;;) {
        const { done, value } = await leser.read(); if (done) break;
        const zeilen = (rest + wort.decode(value, { stream: true })).split('\n'); rest = zeilen.pop();
        for (const z of zeilen) {
          if (!z.startsWith('data:')) continue;
          const e = JSON.parse(z.slice(5));
          if (e.type === 'content_block_delta' && e.delta.type === 'text_delta') { text += e.delta.text; onText?.({ text, delta: e.delta.text }); }
          else if (e.type === 'message_delta' && e.delta.stop_reason) ende = e.delta.stop_reason;
          else if (e.type === 'error') throw { code: e.error?.type === 'overloaded_error' ? 'rate_limited' : 'upstream_error' };
        }
      }
    } catch (f) { throw signal?.aborted ? { code: 'cancelled', text } : f?.code && typeof f.code === 'string' ? { ...f, text } : { code: 'upstream_error', text }; }
    if (ende === 'refusal') throw { code: 'refused' };
    if (!text.trim()) throw { code: 'empty_completion' };
    return { text, truncated: ende === 'max_tokens' };
  }
  const sample = (messages, wie) => hol(messages, wie);
  sample.limits = async () => ({ images: { maxCount: 1 } });
  sample.json = async (auftrag, { signal, images = [] } = {}) => {
    const bilder = await Promise.all(images.map(klein)), { text } = await hol([{ role: 'user', content: [...bilder, { type: 'text', text: auftrag }] }], { signal });
    try { return JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)); } catch { throw { code: 'invalid_json' }; }
  };

  window.claude = { use: async was => was === 'db' ? db : was === 'user' ? { id: async () => 'ich' } : was === 'sample' && schluessel() ? sample : null };
})();

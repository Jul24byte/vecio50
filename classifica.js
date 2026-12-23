/* =====================================================================
   CLASSIFICA: invio e lettura dei punteggi.
   Parla con il foglio Google (vedi apps-script/Codice.gs e README).
   Per passare a un altro servizio (es. Firebase) basta riscrivere
   leggi() e invia() qui sotto: il resto del gioco non cambia.
   ===================================================================== */
(function () {
  const URL_FOGLIO = (window.GIOCO.classificaUrl || '').trim();
  const DEMO = !URL_FOGLIO;
  const ATTESA = 15000; // ms prima di arrendersi

  async function chiedi(url, opz = {}) {
    const ac = new AbortController();
    const t = setTimeout(() => ac.abort(), ATTESA);
    try {
      const r = await fetch(url, { ...opz, signal: ac.signal, cache: 'no-store', redirect: 'follow' });
      const j = await r.json();
      if (!j.ok) throw new Error(j.errore || 'risposta non valida');
      return j;
    } finally { clearTimeout(t); }
  }

  /* ---- modalità di prova (nessun foglio collegato) ---- */
  const DEMO_KEY = 'andrea-vecio-demo';
  const ESEMPI = [
    ['es1', 'Giulia', 15420], ['es2', 'Marco', 14980], ['es3', 'Zia Paola', 13110],
    ['es4', 'Luca', 13110], ['es5', 'Francesca', 11870], ['es6', 'Davide', 9640],
    ['es7', 'Nonna Rosa', 8020], ['es8', 'Ste', 6450]
  ].map(([id, nome, punti], i) => ({ id, nome, punti, andrea: false, quando: i }));
  const demoMie = () => { try { return JSON.parse(localStorage.getItem(DEMO_KEY)) || []; } catch (e) { return []; } };

  /* ---- API ---- */
  async function leggi() {
    if (DEMO) {
      await new Promise(r => setTimeout(r, 350));
      return ESEMPI.concat(demoMie());
    }
    const j = await chiedi(URL_FOGLIO + (URL_FOGLIO.includes('?') ? '&' : '?') + 't=' + Date.now());
    return j.righe || [];
  }

  async function invia(dati) {
    if (DEMO) {
      const mie = demoMie().filter(r => r.id !== dati.id);
      mie.push({ ...dati, quando: Date.now() });
      localStorage.setItem(DEMO_KEY, JSON.stringify(mie));
      return;
    }
    /* testo semplice: niente richiesta preliminare CORS, Google la accetta così */
    await chiedi(URL_FOGLIO, { method: 'POST', body: JSON.stringify(dati) });
  }

  /* ordina e numera: a pari punti stessa posizione, senza saltare numeri (1, 2, 3, 3, 4…) */
  function ordina(righe) {
    const r = righe
      .filter(x => x && x.nome)
      .map(x => ({ ...x, punti: Number(x.punti) || 0, quando: Number(x.quando) || 0 }))
      .sort((a, b) => b.punti - a.punti || a.quando - b.quando);
    let pos = 0, prec = null;
    for (const x of r) { if (x.punti !== prec) { pos++; prec = x.punti; } x.pos = pos; }
    return r;
  }

  window.Classifica = { leggi, invia, ordina, demo: DEMO };
})();

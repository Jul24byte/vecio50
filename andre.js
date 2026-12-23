/* =====================================================================
   ANDREA È VECIO — logica del gioco
   I contenuti (foto, anni, dediche, testi, tempi) stanno in dati.js.
   La classifica online sta in classifica.js.
   ===================================================================== */
(() => {
'use strict';

const G = window.GIOCO, CL = window.Classifica;
const $ = s => document.querySelector(s);
const N = G.foto.length;
const CRONO = G.foto.slice().sort((a, b) => a.anno - b.anno);      // dalla più vecchia: griglia della pagina finale
const MAX = N * G.puntiMax, SPAN = G.annoMax - G.annoMin;
const KEY = 'andrea-vecio-v2';
const EASE = 'cubic-bezier(.22,.7,.2,1)';
const RIDOTTO = matchMedia('(prefers-reduced-motion: reduce)').matches;
const D = k => RIDOTTO ? Math.min(G.durate[k], 250) : G.durate[k];
const attendi = ms => new Promise(r => setTimeout(r, ms));
const fmt = n => new Intl.NumberFormat('it-IT').format(n);
const src = f => `foto/${f}.webp`;
const mini = f => `foto/mini/${f}.webp`;

/* ------------------------------------------------------------------
   STATO SALVATO: riprendi da dov'eri
   ------------------------------------------------------------------ */
const params = new URLSearchParams(location.search);
if (params.has('reset')) {                       // con ?reset dimentica la partita
  localStorage.removeItem(KEY);
  localStorage.removeItem('andrea-vecio-demo');
  params.delete('reset');
  history.replaceState(null, '', location.pathname + (params.toString() ? '?' + params : ''));
}
const nuovoId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 10));
let S = null;
try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; }
if (!S || !Array.isArray(S.risposte)) S = { id: nuovoId(), nome: '', andrea: false, risposte: [], inviato: false };
if (G.codiceAndrea && params.get('k') === G.codiceAndrea) S.andrea = true;
if (S.andrea) S.nome = G.nomeAndrea;

/* ORDINE DELLE FOTO: ogni telefono le mescola a caso alla prima apertura e se lo ricorda (S.ordine),
   così chi riapre il link a metà partita ritrova la sua sequenza. Due foto di fila distano
   sempre almeno 4 anni: due foto dello stesso periodo vicine si suggerirebbero l'anno. */
const perFile = new Map(G.foto.map(p => [p.file, p]));
function mescola(files, prima) {
  const a = files.slice(), anno = f => perFile.get(f).anno;
  const troppoVicine = (f, i) => { const p = i ? a[i - 1] : prima; return p && Math.abs(anno(f) - anno(p)) < 4; };
  for (let giro = 0; giro < 3000; giro++) {      // di solito bastano poche decine di tentativi
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    if (!a.some(troppoVicine)) break;
  }
  return a;
}
function preparaOrdine() {
  const o = Array.isArray(S.ordine) ? S.ordine : [];
  if (o.length === N && new Set(o).size === N && o.every(f => perFile.has(f))) return;
  // prima apertura, oppure l'elenco in dati.js è cambiato: tiene le foto già giocate e mescola le altre
  const viste = (o.length ? o : G.foto.map(p => p.file)).slice(0, S.risposte.length);
  S.risposte = S.risposte.filter((_, i) => perFile.has(viste[i]));
  const giocate = viste.filter(f => perFile.has(f));
  const resto = G.foto.map(p => p.file).filter(f => !giocate.includes(f));
  S.ordine = giocate.concat(mescola(resto, giocate[giocate.length - 1]));
}
preparaOrdine();
const FOTO = S.ordine.map(f => perFile.get(f));   // le foto nell'ordine di gioco di questo telefono

const salva = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* memoria piena o navigazione privata */ } };
salva();
const T = S.andrea ? G.testi.andrea : G.testi.invitati;

/* ------------------------------------------------------------------
   PUNTEGGIO: campana  puntiMax × e^(−d² / 2σ²), arrotondato a 10
   ------------------------------------------------------------------ */
const punti = d => Math.round(G.puntiMax * Math.exp(-(d * d) / (2 * G.tolleranza * G.tolleranza)) / 10) * 10;

/* colore dei punti: verde (massimo) → giallo → arancio → rosso scuro (zero) */
const STOP = [[0, [128, 24, 18]], [0.25, [232, 92, 44]], [0.5, [255, 178, 62]], [0.75, [176, 206, 64]], [1, [64, 190, 92]]];
function colore(p) {
  const f = Math.max(0, Math.min(1, p / G.puntiMax));
  let i = 0;
  while (i < STOP.length - 2 && f > STOP[i + 1][0]) i++;
  const [f0, c0] = STOP[i], [f1, c1] = STOP[i + 1], u = (f - f0) / (f1 - f0);
  const c = c0.map((v, k) => Math.round(v + (c1[k] - v) * u));
  const lum = (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255;
  return { bg: `rgb(${c})`, fg: lum > 0.55 ? '#1d0f0a' : '#fff6ec' };
}

/* ------------------------------------------------------------------
   UTILITÀ
   ------------------------------------------------------------------ */
const sonda = $('#sonda');
function quadro() {   // colonna dell'app e margini sicuri (notch, barra di sistema)
  const r = sonda.getBoundingClientRect();
  return { L: r.left, W: r.width, top: r.top, bottom: Math.max(0, innerHeight - r.bottom), H: innerHeight };
}
function piazza(el, r, rad) {
  el.style.left = r.left + 'px'; el.style.top = r.top + 'px';
  el.style.width = r.width + 'px'; el.style.height = r.height + 'px';
  if (rad != null) el.style.borderRadius = rad + 'px';
}
function transiz(el, ms) {
  el.style.transition = ms ? ['left', 'top', 'width', 'height', 'border-radius'].map(p => `${p} ${ms}ms ${EASE}`).join(',') : 'none';
}
function mostra(id) { document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id)); }

const SCRIGNO = `<svg viewBox="0 0 40 34" aria-hidden="true">
  <rect x="3" y="15" width="34" height="17" rx="3" fill="#ffd60a"/>
  <rect x="9" y="15" width="3.5" height="17" fill="#a87d00"/><rect x="27.5" y="15" width="3.5" height="17" fill="#a87d00"/>
  <g class="coperchio"><path d="M3 15V11Q3 4 10 4H30Q37 4 37 11V15Z" fill="#ffe45c"/>
    <rect x="9" y="4.4" width="3.5" height="10.6" fill="#a87d00"/><rect x="27.5" y="4.4" width="3.5" height="10.6" fill="#a87d00"/></g>
  <rect x="16.5" y="12" width="7" height="8" rx="1.5" fill="#2a1d00"/><circle cx="20" cy="15.5" r="1.4" fill="#ffd60a"/>
</svg>`;

const CORONA = `<svg viewBox="0 0 24 18" aria-hidden="true">
  <path d="M2 4.5l5.2 4.6L12 1.5l4.8 7.6L22 4.5 20 14H4z" fill="#ffd60a"/>
  <rect x="4" y="15" width="16" height="2.6" rx="1" fill="#ffd60a"/>
  <circle cx="2" cy="4.5" r="1.7" fill="#ffe45c"/><circle cx="12" cy="1.8" r="1.7" fill="#ffe45c"/><circle cx="22" cy="4.5" r="1.7" fill="#ffe45c"/>
</svg>`;

/* ------------------------------------------------------------------
   FOTO: precaricamento e proporzioni
   ------------------------------------------------------------------ */
const dim = {};        // file → larghezza/altezza
const tenute = [];     // tiene vive le immagini caricate
function caricaDim(f) {
  if (dim[f]) return Promise.resolve(dim[f]);
  return new Promise(res => {
    const im = new Image();
    im.onload = () => { dim[f] = im.naturalWidth / im.naturalHeight; res(dim[f]); };
    im.onerror = () => res(4 / 5);
    im.src = src(f); tenute.push(im);
  });
}
function precarica(progresso) {
  const ordine = FOTO.slice(S.risposte.length);   // solo quelle ancora da giocare
  const lista = ordine.flatMap(p => [[src(p.file), p.file], [mini(p.file), null]]);
  let fatte = 0, i = 0;
  return new Promise(res => {
    if (!lista.length) return res();
    const prossima = () => {
      if (i >= lista.length) return;
      const [url, file] = lista[i++];
      const im = new Image();
      im.decoding = 'async';
      im.onload = im.onerror = () => {
        if (file && im.naturalWidth) dim[file] = im.naturalWidth / im.naturalHeight;
        fatte++; progresso(fatte, lista.length);
        if (fatte === lista.length) res(); else prossima();
      };
      im.src = url; tenute.push(im);
    };
    for (let k = 0; k < 4; k++) prossima();
  });
}

/* ------------------------------------------------------------------
   BARRA DEGLI ANNI
   ------------------------------------------------------------------ */
function creaBarra(host, opz = {}) {
  const pct = a => ((a - G.annoMin) / SPAN * 100) + '%';
  host.className = 'barra' + (opz.grande ? ' grande' : '');
  let tacche = '', etich = '';
  for (let a = G.annoMin; a <= G.annoMax; a++) {
    if (a % 5 === 0) tacche += `<i class="b-tacca${a % 10 === 0 ? ' dec' : ''}" style="left:${pct(a)}"></i>`;
    if (a % 10 === 0) etich += `<span class="b-etich" style="left:${pct(a)}">'${String(a).slice(2)}</span>`;
  }
  host.innerHTML =
    `<div class="b-r1"><span class="b-estremo sx">${G.annoMin}</span><span class="b-estremo dx">${G.annoMax}</span><span class="b-gl"></span></div>` +
    `<div class="b-pista"><div class="b-linea"></div>${tacche}<div class="b-tratto"></div><div class="b-giusto"></div><div class="b-pomo"></div></div>` +
    `<div class="b-r3">${etich}</div>` +
    (opz.grande ? '<div class="b-r4"><span class="b-tl"></span></div>' : '');
  const pista = host.querySelector('.b-pista'), pomo = host.querySelector('.b-pomo'), giusto = host.querySelector('.b-giusto'),
    gl = host.querySelector('.b-gl'), tratto = host.querySelector('.b-tratto'), tl = host.querySelector('.b-tl');
  const onCambio = opz.onCambio || (() => {}), onTocco = opz.onTocco || (() => {});
  let valore = null, attiva = !!opz.interattiva;

  function imposta(v, avvisa = true) {
    v = Math.max(G.annoMin, Math.min(G.annoMax, Math.round(v)));
    if (v === valore) return;
    valore = v;
    pomo.style.left = pct(v);
    if (tl) { tl.style.left = pct(v); tl.textContent = 'tu ' + v; }
    host.setAttribute('aria-valuenow', v);
    if (avvisa) onCambio(v);
  }
  function svela(anno, col) {
    giusto.style.left = gl.style.left = pct(anno);
    gl.textContent = anno;
    const a = Math.min(anno, valore), b = Math.max(anno, valore);
    tratto.style.left = pct(a);
    tratto.style.width = ((b - a) / SPAN * 100) + '%';
    tratto.style.background = col;
    host.classList.add('svelata');
  }
  function abilita(on) { attiva = on; host.classList.toggle('ferma', !on); if (opz.interattiva) host.tabIndex = on ? 0 : -1; }
  function reset(v) { host.classList.remove('svelata'); valore = null; imposta(v); }

  if (opz.interattiva) {
    host.tabIndex = 0;
    host.setAttribute('role', 'slider');
    host.setAttribute('aria-label', 'Anno della foto');
    host.setAttribute('aria-valuemin', G.annoMin);
    host.setAttribute('aria-valuemax', G.annoMax);
    const fl = v => Math.max(G.annoMin, Math.min(G.annoMax, v));
    let anc = null, storia = [];
    const segna = v => {
      const r = Math.round(fl(v));
      if (r !== valore) { imposta(r); storia.push({ t: performance.now(), v: r }); if (storia.length > 30) storia.shift(); }
    };
    host.addEventListener('pointerdown', e => {
      if (!attiva || e.button > 0) return;
      e.preventDefault();
      try { host.setPointerCapture(e.pointerId); } catch (_) { /* niente */ }
      const r = pista.getBoundingClientRect();
      const xPomo = r.left + (valore - G.annoMin) / SPAN * r.width;
      // presa vicino al pomo: si trascina da dove è; altrove: salta lì
      const v0 = Math.abs(e.clientX - xPomo) <= 24 ? valore : fl(G.annoMin + (e.clientX - r.left) / r.width * SPAN);
      anc = { x: e.clientX, v: v0, k: 1, yc: r.top + r.height / 2, id: e.pointerId };
      storia = [{ t: performance.now(), v: valore }];
      segna(v0);
      host.classList.add('premuta');
      onTocco();
    });
    host.addEventListener('pointermove', e => {
      if (!anc || e.pointerId !== anc.id) return;
      const r = pista.getBoundingClientRect();
      // più allontani il dito dalla barra (in su o in giù), più il movimento diventa fine
      const dy = Math.abs(e.clientY - anc.yc);
      const k = dy < 70 ? 1 : dy < 140 ? 0.5 : 0.25;
      let v = anc.v + (e.clientX - anc.x) / r.width * SPAN * anc.k;
      if (k !== anc.k || v < G.annoMin || v > G.annoMax) { v = fl(v); anc.v = v; anc.x = e.clientX; anc.k = k; }
      segna(v);
    });
    const lascia = e => {
      if (!anc || e.pointerId !== anc.id) return;
      anc = null;
      host.classList.remove('premuta');
      // anti-tremolio: se proprio mentre alzi il dito l'anno scatta di 1-2, si tiene quello di un attimo prima
      const t = performance.now() - 60;
      let prima = null;
      for (const s of storia) if (s.t <= t) prima = s;
      if (prima && prima.v !== valore && Math.abs(prima.v - valore) <= 2) imposta(prima.v);
    };
    host.addEventListener('pointerup', lascia);
    host.addEventListener('pointercancel', lascia);
    host.addEventListener('keydown', e => {
      if (!attiva) return;
      const passi = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -10, PageUp: 10 };
      if (e.key in passi) imposta(valore + passi[e.key]);
      else if (e.key === 'Home') imposta(G.annoMin);
      else if (e.key === 'End') imposta(G.annoMax);
      else return;
      e.preventDefault(); onTocco();
    });
  }
  return { el: host, get valore() { return valore; }, imposta, svela, abilita, reset };
}

/* ------------------------------------------------------------------
   ELEMENTI
   ------------------------------------------------------------------ */
const cornice = $('#cornice'), gFoto = $('#gFoto'), gSf = $('#gSfondo'), annoVal = $('#annoVal');
const confBtn = $('#conferma'), meno = $('#meno'), piu = $('#piu'), scrigno = $('#scrigno');
const rivela = $('#rivela'), rvVelo = $('#rvVelo'), rvFoto = $('#rvFoto'), rvImg = $('#rvImg'), rvSf = $('#rvSfondo');
const rvSotto = $('#rvSotto'), rvBarra = $('#rvBarra'), rvDed = $('#rvDedica'), avanti = $('#avanti');

let corrente = 0, toccato = false, occupato = false;
const barra = creaBarra($('#barra'), {
  interattiva: true,
  onCambio: v => { annoVal.textContent = v; },
  onTocco: () => { if (!toccato) { toccato = true; confBtn.disabled = false; } }
});

/* pulsanti −1 / +1: un tocco = 1 anno, tenendo premuto continua */
let tRip1 = null, tRip2 = null;
const fermaRipeti = () => { clearTimeout(tRip1); clearInterval(tRip2); };
function ripeti(btn, passo) {
  const passa = () => { barra.imposta(barra.valore + passo); if (!toccato) { toccato = true; confBtn.disabled = false; } };
  btn.addEventListener('pointerdown', e => {
    if (btn.disabled || e.button > 0) return;
    e.preventDefault();
    fermaRipeti(); passa();
    tRip1 = setTimeout(() => { tRip2 = setInterval(passa, 75); }, 380);
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => btn.addEventListener(ev, fermaRipeti));
  btn.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); passa(); } });
  btn.addEventListener('contextmenu', e => e.preventDefault());
}
ripeti(meno, -1);
ripeti(piu, 1);

/* ------------------------------------------------------------------
   SCHERMATA INIZIALE
   ------------------------------------------------------------------ */
function aBlocchi(el, testo) {      // ogni \n = un blocco staccato; primo e ultimo in evidenza (vedi .blocchi in style.css)
  const righe = String(testo || '').split(/\n+/).map(t => t.trim()).filter(Boolean);
  el.replaceChildren(...righe.map((t, i) => {
    const b = document.createElement('span'); b.textContent = t;
    if (righe.length > 1 && i === 0) b.className = 'primo';
    if (righe.length > 2 && i === righe.length - 1) b.className = 'ultimo';
    return b;
  }));
}
function intro() {
  mostra('intro');
  $('#iTitolo').textContent = T.titolo;
  aBlocchi($('#iTesto'), T.testo);
  $('#iRegole').replaceChildren(...T.regole.map(r => { const li = document.createElement('li'); li.textContent = r; return li; }));
  const nome = $('#nome'), err = $('#nomeErr'), btn = $('#inizia');
  if (S.andrea) $('#nomeBox').hidden = true; else nome.value = S.nome || '';
  nome.addEventListener('input', () => { err.hidden = true; });
  nome.addEventListener('keydown', e => { if (e.key === 'Enter') { nome.blur(); btn.click(); } });

  precarica((f, t) => { btn.textContent = `Carico le foto… ${Math.round(f / t * 100)}%`; }).then(() => {
    btn.disabled = false;
    btn.textContent = S.risposte.length ? `Riprendi · foto ${S.risposte.length + 1} di ${N}` : 'Inizia';
  });

  btn.addEventListener('click', () => {
    if (btn.disabled) return;
    if (!S.andrea) {
      const n = nome.value.trim().replace(/\s+/g, ' ').slice(0, 20);
      if (!n) { err.hidden = false; nome.focus(); return; }
      S.nome = n; salva();
    }
    mostra('gioco');
    preparaFoto(S.risposte.length);
  });
}

/* ------------------------------------------------------------------
   GIOCO
   ------------------------------------------------------------------ */
function preparaFoto(i) {
  corrente = i;
  const p = FOTO[i];
  gFoto.src = src(p.file);
  gSf.src = mini(p.file);
  $('#conta').innerHTML = `Foto ${i + 1} <span>/ ${N}</span>`;
  $('#avanzFill').style.width = (i / N * 100) + '%';
  barra.reset(G.annoPartenza);
  barra.abilita(true);
  barra.el.style.visibility = '';
  cornice.style.visibility = '';
  toccato = false;
  confBtn.disabled = true;
  meno.disabled = piu.disabled = false;
}

/* ------------------------------------------------------------------
   FOTO DEL GIOCO A TUTTO SCHERMO: tocchi la foto e si ingrandisce
   fino a toccare i bordi dello schermo, il resto si scurisce; la X la richiude
   ------------------------------------------------------------------ */
const zoom = $('#zoom'), zoomVelo = $('#zoomVelo'), zoomFoto = $('#zoomFoto'), zoomImg = $('#zoomImg'), zoomX = $('#zoomX');
const ZOOM_MS = 420;
let zoomOcc = false;
const arCorrente = () => dim[FOTO[corrente].file] || 4 / 5;
function rettInCornice(ar) {   // dove si vede la foto dentro la cornice (ai lati c'è lo sfondo sfocato)
  const c = cornice.getBoundingClientRect();
  let w = c.width, h = w / ar;
  if (h > c.height) { h = c.height; w = h * ar; }
  const piena = w >= c.width - 1 && h >= c.height - 1;   // riempie la cornice: ne prende gli angoli tondi
  return { r: { left: c.left + (c.width - w) / 2, top: c.top + (c.height - h) / 2, width: w, height: h }, rad: piena ? 14 : 0 };
}
function rettZoom(ar) {   // il più grande possibile, centrato
  const q = quadro(), H = q.H - q.top - q.bottom;
  let w = q.W, h = w / ar;
  if (h > H) { h = H; w = h * ar; }
  return { left: q.L + (q.W - w) / 2, top: q.top + (H - h) / 2, width: w, height: h };
}
function piazzaX(r) {   // in alto a destra sulla foto, senza finire sotto la tacca del telefono
  zoomX.style.left = (r.left + r.width - 54) + 'px';
  zoomX.style.top = (Math.max(r.top, quadro().top) + 10) + 'px';
}
async function apriZoom() {
  if (zoomOcc || !zoom.hidden || occupato || !$('#gioco').classList.contains('on')) return;
  zoomOcc = true;
  const ar = arCorrente(), da = rettInCornice(ar), a = rettZoom(ar);
  zoomImg.src = gFoto.src;
  zoom.classList.remove('pronto');
  zoom.hidden = false;
  transiz(zoomFoto, 0); piazza(zoomFoto, da.r, da.rad);
  zoomVelo.style.transition = 'none'; zoomVelo.style.opacity = 0;
  piazzaX(a);
  gFoto.style.visibility = 'hidden';
  void zoomFoto.offsetWidth;
  transiz(zoomFoto, ZOOM_MS); piazza(zoomFoto, a, 0);
  zoomVelo.style.transition = `opacity ${ZOOM_MS}ms`; zoomVelo.style.opacity = 1;
  await attendi(ZOOM_MS);
  zoom.classList.add('pronto');
  zoomX.focus({ preventScroll: true });
  zoomOcc = false;
}
async function chiudiZoom() {
  if (zoomOcc || zoom.hidden) return;
  zoomOcc = true;
  const da = rettInCornice(arCorrente());
  zoom.classList.remove('pronto');
  transiz(zoomFoto, ZOOM_MS); piazza(zoomFoto, da.r, da.rad);
  zoomVelo.style.transition = `opacity ${ZOOM_MS}ms`; zoomVelo.style.opacity = 0;
  await attendi(ZOOM_MS);
  gFoto.style.visibility = '';
  zoom.hidden = true;
  zoomOcc = false;
  cornice.focus({ preventScroll: true });
}
cornice.addEventListener('click', apriZoom);
cornice.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); apriZoom(); } });
zoomX.addEventListener('click', chiudiZoom);
zoomVelo.addEventListener('click', chiudiZoom);   // anche toccando il fondo scuro
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !zoom.hidden) chiudiZoom(); });

confBtn.addEventListener('click', conferma);
async function conferma() {
  if (occupato || !toccato || S.risposte.length >= N) return;
  occupato = true;
  const p = FOTO[corrente], scelta = barra.valore, pt = punti(Math.abs(scelta - p.anno));
  S.risposte.push({ anno: scelta, punti: pt });
  salva();

  fermaRipeti();
  barra.abilita(false);
  confBtn.disabled = true;
  meno.disabled = piu.disabled = true;

  barra.svela(p.anno, colore(pt).bg);                 // 1. segnaposto con l'anno giusto
  await attendi(D('segnaposto'));
  await voloPunti(pt);                                // 2. i punti saltano nello scrigno
  scrignoRiceve();
  await attendi(D('primaDiIngrandire'));
  await ingrandisci(p, scelta, pt);                   // 3. foto e barra si ingrandiscono
  rvBarra.style.transition = '';
  await attendi(D('barraGrande'));
  faseDedica(p);                                      // 4. dedica (solo Andrea) e "Prossima foto"
  occupato = false;
}

/* i punti saltano fuori dalla foto, salgono veloci, ridiscendono piano e vengono risucchiati nello scrigno */
function voloPunti(pt) {
  return new Promise(res => {
    const el = document.createElement('div');
    const c = colore(pt);
    el.className = 'punti';
    el.textContent = '+' + pt;
    el.style.background = c.bg;
    el.style.color = c.fg;
    el.style.opacity = 0;
    document.body.append(el);
    const fr = cornice.getBoundingClientRect(), sr = scrigno.getBoundingClientRect();
    const w = el.offsetWidth, h = el.offsetHeight;
    const A = { x: fr.left + fr.width / 2 - w / 2, y: fr.top + fr.height * 0.55 - h / 2 };     // partenza: dalla foto
    const B = { x: A.x, y: A.y - Math.min(140, fr.height * 0.38) };                             // punto più alto del salto
    const C = { x: sr.left + sr.width / 2 - w / 2, y: sr.top + sr.height / 2 - h / 2 };         // scrigno
    const P = { x: B.x + (C.x - B.x) * 0.15, y: B.y + 120 };                                    // la curva ridiscende prima di essere attratta
    const TOT = D('voloPunti'), T1 = TOT * 0.24, t0 = performance.now();
    function frame(now) {
      const t = now - t0;
      let x, y, s, o = 1;
      if (t < T1) {                                   // salto: veloce in su, con un piccolo "pop"
        const u = t / T1, e = 1 - Math.pow(1 - u, 3);
        x = A.x; y = A.y + (B.y - A.y) * e;
        s = 0.4 + 0.75 * Math.min(1, u * 2.2) - 0.15 * Math.max(0, (u - 0.45) / 0.55);
        o = Math.min(1, u * 4);
      } else {                                        // ricaduta lenta, poi risucchio sempre più veloce
        const u = Math.min(1, (t - T1) / (TOT - T1)), e = u * u * u, m = 1 - e;
        x = m * m * B.x + 2 * m * e * P.x + e * e * C.x;
        y = m * m * B.y + 2 * m * e * P.y + e * e * C.y;
        s = 1 - 0.65 * e;
        o = e > 0.9 ? (1 - e) / 0.1 : 1;
      }
      el.style.transform = `translate(${x}px,${y}px) scale(${s})`;
      el.style.opacity = o;
      if (t < TOT) requestAnimationFrame(frame); else { el.remove(); res(); }
    }
    requestAnimationFrame(frame);
  });
}
function scrignoRiceve() {
  scrigno.classList.remove('riceve');
  void scrigno.offsetWidth;
  scrigno.classList.add('riceve');
}

/* posizione della foto ingrandita.
   - La foto è sempre larga quanto il telefono. Se in altezza non ci sta, si taglia un po' sopra
     e sotto (al massimo il 15%); solo sui telefoni minuscoli si stringe.
   - Sotto c'è un riquadro alto 3 righe di dedica (prima ci sta la barra, poi la dedica,
     che scorre dentro se è più lunga).
   - Foto + riquadro stanno nello spazio sopra il pulsante "Prossima foto". Lo spazio che avanza
     va per SPINTA sopra e per il resto sotto: 0.5 sarebbe il centro esatto, ma la dedica
     (2–3 righe)
     raramente riempie le 3 righe e il blocco sembrerebbe troppo in alto. */
const STACCO = 14, SPINTA = 0.65, TAGLIO_MAX = 0.15;
function altezzaZona() {
  const lh = parseFloat(getComputedStyle(rvDed).lineHeight) || 29;
  return Math.ceil(lh * 3) + 2;
}
function geomRivela(ar) {
  const q = quadro(), alto = q.top + 12, zona = altezzaZona();
  const tasto = avanti.offsetHeight || 56;
  const spazio = (q.H - q.bottom - 14 - tasto - STACCO) - alto;   // dall'alto fino sopra il pulsante
  const maxH = Math.max(120, spazio - STACCO - zona);
  const w = Math.min(q.W, maxH * ar / (1 - TAGLIO_MAX)), h = Math.min(w / ar, maxH);
  const taglia = w / ar > h + 0.5;
  const top = alto + Math.max(0, spazio - (h + STACCO + zona)) * SPINTA;
  return { r: { left: q.L + (q.W - w) / 2, top, width: w, height: h }, rad: w >= q.W - 1 ? 0 : 14,
    sottoTop: top + h + STACCO, zona, taglia };
}
function piazzaSotto(g) {
  rvSotto.style.top = g.sottoTop + 'px';
  rvSotto.style.setProperty('--zona', g.zona + 'px');
}

async function ingrandisci(p, scelta, pt) {
  const ms = D('ingrandimento');
  rvImg.src = src(p.file);
  rvSf.src = mini(p.file);
  rvImg.style.objectFit = '';
  rvDed.classList.remove('on', 'lunga', 'infondo');
  rvDed.textContent = '';
  avanti.classList.remove('on');
  avanti.textContent = S.risposte.length >= N ? 'Scopri il punteggio' : 'Prossima foto →';

  /* barra grande con i due anni e i punti */
  rvBarra.classList.remove('via');
  rvBarra.replaceChildren();
  const bEl = document.createElement('div');
  rvBarra.append(bEl);
  const bg = creaBarra(bEl, { grande: true });
  bg.imposta(scelta, false);
  bg.svela(p.anno, colore(pt).bg);
  const chip = document.createElement('div');
  const c = colore(pt);
  chip.className = 'b-punti';
  chip.textContent = '+' + pt;
  chip.style.background = c.bg;
  chip.style.color = c.fg;
  rvBarra.append(chip);

  rivela.style.transition = 'none';
  rivela.style.opacity = 1;
  rivela.classList.add('on');
  const g = geomRivela(dim[p.file] || await caricaDim(p.file));
  piazzaSotto(g);

  /* partenza: esattamente dove sono cornice e barra piccole */
  transiz(rvFoto, 0);
  piazza(rvFoto, cornice.getBoundingClientRect(), 14);
  rvSf.style.transition = 'none'; rvSf.style.opacity = 1;
  rvVelo.style.transition = 'none'; rvVelo.style.opacity = 0;
  const bs = barra.el.getBoundingClientRect(), bb = bEl.getBoundingClientRect(), rb = rvBarra.getBoundingClientRect();
  const s = bs.width / bb.width;
  const O = { x: rb.left + rb.width / 2, y: rb.top + rb.height / 2 };
  const tx = (bs.left + bs.width / 2) - O.x - s * ((bb.left + bb.width / 2) - O.x);
  const ty = (bs.top + bs.height / 2) - O.y - s * ((bb.top + bb.height / 2) - O.y);
  rvBarra.style.transition = 'none';
  rvBarra.style.transform = `translate(${tx}px,${ty}px) scale(${s})`;
  chip.style.opacity = 0;
  cornice.style.visibility = 'hidden';
  barra.el.style.visibility = 'hidden';
  void rvFoto.offsetWidth;

  /* arrivo */
  transiz(rvFoto, ms);
  piazza(rvFoto, g.r, g.rad);
  if (g.taglia) rvImg.style.objectFit = 'cover';   // riempie il riquadro tagliando un filo sopra e sotto
  rvSf.style.transition = `opacity ${ms}ms`; rvSf.style.opacity = 0;
  rvVelo.style.transition = `opacity ${Math.round(ms * 0.7)}ms`; rvVelo.style.opacity = 1;
  rvBarra.style.transition = `transform ${ms}ms ${EASE}`;
  rvBarra.style.transform = 'none';
  chip.style.transition = `opacity 300ms ${ms * 0.6}ms`; chip.style.opacity = 1;
  await attendi(ms);
}

function faseDedica(p) {
  const ded = String(p.dedica || '').trim();   // le dediche le vedono tutti
  if (ded) {
    rvDed.textContent = ded;
    rvDed.scrollTop = 0;
    rvBarra.classList.add('via');
    rvDed.classList.add('on');
    requestAnimationFrame(() => rvDed.classList.toggle('lunga', rvDed.scrollHeight > rvDed.clientHeight + 4));
  }
  avanti.classList.add('on');
}
rvDed.addEventListener('scroll', () => {
  rvDed.classList.toggle('infondo', rvDed.scrollTop + rvDed.clientHeight >= rvDed.scrollHeight - 4);
}, { passive: true });

let passando = false;
avanti.addEventListener('click', async () => {
  if (passando || !avanti.classList.contains('on')) return;
  passando = true;
  if (S.risposte.length >= N) fine(); else preparaFoto(S.risposte.length);
  rivela.style.transition = 'opacity .3s';
  rivela.style.opacity = 0;
  await attendi(310);
  rivela.classList.remove('on');
  rivela.style.transition = 'none';
  rivela.style.opacity = 1;
  avanti.classList.remove('on');
  passando = false;
});

/* ------------------------------------------------------------------
   FINE: punteggio, classifica, griglia
   ------------------------------------------------------------------ */
let celle = [];
function fine() {
  mostra('fine');
  $('#fine').scrollTop = 0;
  const tot = S.risposte.reduce((a, r) => a + ((r && r.punti) || 0), 0);
  $('#suMax').textContent = 'su ' + fmt(MAX);
  const ft = String(T.fine || '').trim();          // testo finale: diverso per invitati e Andrea
  aBlocchi($('#fineTesto'), ft); $('#fineBlocco').hidden = !ft;
  griglia();
  contaFinale(tot);
  inviaECarica(tot);
}

function contaFinale(tot) {
  const el = $('#totale'), dur = D('conteggioFinale'), t0 = performance.now();
  (function f(now) {
    const u = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - u, 3);
    el.textContent = fmt(Math.round(tot * e));
    if (u < 1) requestAnimationFrame(f);
  })(t0);
}

const clStato = t => { $('#clStato').textContent = t; };
async function inviaECarica(tot) {
  if (!S.inviato) {
    clStato('Invio il punteggio…');
    try {
      await CL.invia({ id: S.id, nome: S.nome || 'Senza nome', punti: tot, andrea: !!S.andrea });
      S.inviato = true; salva();
    } catch (e) {
      clStato('Non riesco a inviare il punteggio: controlla la connessione e premi Aggiorna.');
      await caricaClassifica(true);
      return;
    }
  }
  await caricaClassifica();
}
async function caricaClassifica(tieniStato) {
  const btn = $('#aggiorna');
  btn.disabled = true;
  if (!tieniStato) clStato('Carico la classifica…');
  try {
    const righe = CL.ordina(await CL.leggi());
    disegnaClassifica(righe);
    if (!tieniStato) clStato(CL.demo ? 'Classifica di prova: collega il foglio Google per quella vera (vedi README).' : righe.length ? '' : 'Ancora nessuno in classifica.');
  } catch (e) {
    if (!tieniStato) clStato('Classifica non raggiungibile: controlla la connessione e premi Aggiorna.');
  } finally { btn.disabled = false; }
}
$('#aggiorna').addEventListener('click', () => {
  const tot = S.risposte.reduce((a, r) => a + ((r && r.punti) || 0), 0);
  if (!S.inviato) inviaECarica(tot); else caricaClassifica();
});
function disegnaClassifica(righe) {
  $('#classifica').replaceChildren(...righe.map(r => {
    const li = document.createElement('li');
    if (r.id === S.id) li.className = 'io';
    const pos = document.createElement('span'); pos.className = 'pos'; pos.textContent = r.pos;
    const nm = document.createElement('span'); nm.className = 'nm';
    const nt = document.createElement('span'); nt.className = 'nt'; nt.textContent = r.nome;
    nm.append(nt);
    if (r.andrea) {   // il festeggiato: corona accanto al nome
      const k = document.createElement('span');
      k.className = 'corona'; k.setAttribute('role', 'img'); k.setAttribute('aria-label', 'festeggiato');
      k.innerHTML = CORONA;
      nm.append(k);
    }
    const pt = document.createElement('span'); pt.className = 'pt'; pt.textContent = fmt(r.punti);
    li.append(pos, nm, pt);
    return li;
  }));
}

function griglia() {
  celle = CRONO.map((p, i) => {
    const b = document.createElement('button');
    b.className = 'cella';
    b.setAttribute('aria-label', `Foto ${i + 1}, anno ${p.anno}`);
    const im = new Image(); im.src = mini(p.file); im.alt = ''; im.loading = 'lazy'; im.decoding = 'async';
    const y = document.createElement('b'); y.textContent = p.anno;
    b.append(im, y);
    b.addEventListener('click', () => apriLb(i));
    return b;
  });
  // le foto non sono un multiplo di 3: le prime 2 o 4 stanno in file da due, così l'ultima fila è sempre piena
  const grandi = [0, 4, 2][N % 3];
  if (N > grandi) celle.slice(0, grandi).forEach(c => c.classList.add('larga'));
  $('#griglia').replaceChildren(...celle);
}

/* ------------------------------------------------------------------
   FOTO A TUTTO SCHERMO: si apre dalla miniatura, si scorre col dito
   ------------------------------------------------------------------ */
const lb = $('#lb'), lbFondo = $('#lbFondo'), lbFoto = $('#lbFoto'), lbImg = $('#lbImg'), lbTesto = $('#lbTesto');
const lbAnno = $('#lbAnno'), lbDed = $('#lbDedica'), lbConta = $('#lbConta');
const LB_MS = 380;
let lbI = 0, lbOcc = false;

function geomLb(ar) {
  const q = quadro(), top = q.top + 68, maxH = Math.max(160, (q.H - top - q.bottom) * 0.62);
  let w = q.W, h = w / ar;
  if (h > maxH) { h = maxH; w = h * ar; }
  return { r: { left: q.L + (q.W - w) / 2, top, width: w, height: h }, rad: w >= q.W - 1 ? 0 : 10, testoTop: top + h + 16 };
}
function riempiLb(i) {
  const p = CRONO[i];
  lbImg.src = src(p.file);
  lbAnno.textContent = p.anno;
  const ded = String(p.dedica || '').trim();
  lbDed.textContent = ded; lbDed.hidden = !ded; lbDed.scrollTop = 0;
  lbConta.textContent = `${i + 1} / ${N}`;
}
function muoviLb(dx, ms) {
  const tr = ms ? `transform ${ms}ms ${EASE}, opacity ${ms}ms` : 'none';
  [lbFoto, lbTesto].forEach(el => {
    el.style.transition = el === lbFoto && ms ? tr + ',' + ['left', 'top', 'width', 'height'].map(p => `${p} 0ms`).join(',') : tr;
    el.style.transform = dx ? `translateX(${dx}px)` : '';
    el.style.opacity = 1 - Math.min(0.6, Math.abs(dx) / innerWidth);
  });
}
async function apriLb(i) {
  if (lbOcc || !lb.hidden) return;
  lbOcc = true; lbI = i;
  const ar = await caricaDim(CRONO[i].file);
  riempiLb(i);
  const g = geomLb(ar), cella = celle[i], r0 = cella.getBoundingClientRect();
  lb.hidden = false;
  lb.classList.remove('pronto');
  transiz(lbFoto, 0); lbFoto.style.transform = ''; lbFoto.style.opacity = 1;
  piazza(lbFoto, r0, 8);
  lbFondo.style.transition = 'none'; lbFondo.style.opacity = 0;
  lbTesto.style.transition = 'none'; lbTesto.style.top = g.testoTop + 'px'; lbTesto.style.opacity = 0; lbTesto.style.transform = 'translateY(14px)';
  cella.style.visibility = 'hidden';
  void lbFoto.offsetWidth;
  transiz(lbFoto, LB_MS);
  piazza(lbFoto, g.r, g.rad);
  lbFondo.style.transition = `opacity ${LB_MS}ms ${EASE}`; lbFondo.style.opacity = 1;
  lbTesto.style.transition = `opacity ${LB_MS * 0.8}ms ease ${LB_MS * 0.25}ms, transform ${LB_MS}ms ${EASE}`;
  lbTesto.style.opacity = 1; lbTesto.style.transform = 'none';
  await attendi(LB_MS + 20);
  cella.style.visibility = '';
  lb.classList.add('pronto');
  lbOcc = false;
}
async function chiudiLb() {
  if (lbOcc || lb.hidden) return;
  lbOcc = true;
  lb.classList.remove('pronto');
  const cella = celle[lbI], r = cella.getBoundingClientRect();
  const visibile = r.bottom > 0 && r.top < innerHeight;
  transiz(lbFoto, LB_MS);
  lbFoto.style.transform = '';
  if (visibile) { cella.style.visibility = 'hidden'; piazza(lbFoto, r, 8); }
  else { lbFoto.style.transition += `,opacity ${LB_MS}ms`; lbFoto.style.opacity = 0; }
  lbFondo.style.opacity = 0;
  lbTesto.style.transition = `opacity ${LB_MS * 0.5}ms`; lbTesto.style.opacity = 0;
  await attendi(LB_MS + 20);
  cella.style.visibility = '';
  lb.hidden = true;
  lbOcc = false;
}
async function vaiLb(dir) {
  lbOcc = true;
  const W = innerWidth, ms = 220;
  muoviLb(-dir * W * 0.6, ms);
  await attendi(ms);
  lbI += dir;
  const ar = await caricaDim(CRONO[lbI].file);
  riempiLb(lbI);
  const g = geomLb(ar);
  transiz(lbFoto, 0); piazza(lbFoto, g.r, g.rad);
  lbTesto.style.top = g.testoTop + 'px';
  muoviLb(dir * W * 0.6, 0);
  void lbFoto.offsetWidth;
  muoviLb(0, ms);
  await attendi(ms);
  lbOcc = false;
}
let sw = null;
lb.addEventListener('pointerdown', e => {
  if (lbOcc || e.target.closest('#lbX')) return;
  sw = { x: e.clientX, y: e.clientY, dx: 0, id: e.pointerId };
});
lb.addEventListener('pointermove', e => {
  if (!sw || e.pointerId !== sw.id) return;
  sw.dx = e.clientX - sw.x;
  if (Math.abs(sw.dx) < 8) return;
  const bordo = (lbI === 0 && sw.dx > 0) || (lbI === N - 1 && sw.dx < 0);
  muoviLb(sw.dx * (bordo ? 0.25 : 1), 0);
});
const fineSw = e => {
  if (!sw || e.pointerId !== sw.id) return;
  const dx = e.type === 'pointercancel' ? 0 : sw.dx;
  sw = null;
  if (dx < -60 && lbI < N - 1) vaiLb(1);
  else if (dx > 60 && lbI > 0) vaiLb(-1);
  else muoviLb(0, 200);
};
lb.addEventListener('pointerup', fineSw);
lb.addEventListener('pointercancel', fineSw);
$('#lbX').addEventListener('click', chiudiLb);
document.addEventListener('keydown', e => {
  if (lb.hidden || lbOcc) return;
  if (e.key === 'Escape') chiudiLb();
  else if (e.key === 'ArrowRight' && lbI < N - 1) vaiLb(1);
  else if (e.key === 'ArrowLeft' && lbI > 0) vaiLb(-1);
});

/* ------------------------------------------------------------------
   ROTAZIONE / RIDIMENSIONAMENTO: rimette a posto le foto ingrandite
   ------------------------------------------------------------------ */
addEventListener('resize', () => {
  if (rivela.classList.contains('on') && !occupato) {
    const g = geomRivela(dim[FOTO[corrente].file] || 4 / 5);
    transiz(rvFoto, 0); piazza(rvFoto, g.r, g.rad);
    piazzaSotto(g);
    rvImg.style.objectFit = g.taglia ? 'cover' : '';
  }
  if (!zoom.hidden && !zoomOcc) {
    const r = rettZoom(arCorrente());
    transiz(zoomFoto, 0); piazza(zoomFoto, r, 0); piazzaX(r);
  }
  if (!lb.hidden && !lbOcc) {
    const g = geomLb(dim[CRONO[lbI].file] || 4 / 5);
    transiz(lbFoto, 0); piazza(lbFoto, g.r, g.rad);
    lbTesto.style.top = g.testoTop + 'px';
  }
});

/* ------------------------------------------------------------------
   AVVIO
   ------------------------------------------------------------------ */
document.title = G.titolo;
document.querySelectorAll('.scrigno').forEach(e => { e.innerHTML = SCRIGNO; });
if (S.risposte.length >= N) fine();   // ha già giocato: direttamente al risultato e alla classifica
else intro();

})();

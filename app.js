/* Correnti Mediterranee — applicazione
   Legge i record dal foglio condiviso, li mostra come archivio e permette
   di ricombinarli in tassonomie stampabili. */
(function () {
  const C = window.CONFIG, FX = window.EFFETTI, ES = window.ESEMPIO;
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const h = (tag, attrs = {}, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) { if (v == null || v === false) continue; if (k === 'class') el.className = v; else if (k.startsWith('on')) el[k] = v; else el.setAttribute(k, v === true ? '' : v); }
    for (const k of kids.flat()) if (k != null) el.append(k.nodeType ? k : document.createTextNode(k));
    return el;
  };
  const SVG = 'http://www.w3.org/2000/svg';
  const s = (tag, attrs = {}) => { const el = document.createElementNS(SVG, tag); for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v); return el; };

  /* Campi del foglio. multi = valori separati da punto e virgola */
  const CAMPI = [
    { k: 'tags', l: 'Tag' },
    { k: 'cosa', l: 'Quello che è' },
    { k: 'somiglia', l: 'A cosa somiglia' },
    { k: 'orig', l: 'Origine / influenza' },
    { k: 'rinv', l: 'Luogo di rinvenimento' },
    { k: 'cons', l: 'Luogo di conservazione' },
    { k: 'data', l: 'Datazione' }
  ];
  const nomeCampo = k => (CAMPI.find(c => c.k === k) || {}).l || k;

  let RECORD = [], ESEMPIO = false;

  /* ================= DATI ================= */
  function parseCSV(t) {
    const rows = []; let row = [], f = '', q = false;
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
      else if (c === '"') q = true;
      else if (c === ',') { row.push(f); f = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
      else f += c;
    }
    if (f || row.length) { row.push(f); rows.push(row); }
    return rows;
  }
  const norm = x => String(x || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
  function chiave(hd) {
    const n = norm(hd);
    if (/somiglia|ricorda/.test(n)) return 'somiglia';
    if (/url immagine|immagine \(url\)|link immagine/.test(n)) return 'imgurl';
    if (/^link|pagina ufficiale|^fonte/.test(n)) return 'link';
    if (/nome immagine|^immagine/.test(n)) return 'img';
    if (/datazione|^data$|^epoca/.test(n)) return 'data';
    if (/descrizione/.test(n)) return 'desc';
    if (/quello che|cosa e|^oggetto|^titolo/.test(n)) return 'cosa';
    if (/rinvenimento|ritrovamento/.test(n)) return 'rinv';
    if (/conservazione|^museo/.test(n)) return 'cons';
    if (/origine|influenza/.test(n)) return 'orig';
    if (/^tag/.test(n)) return 'tags';
    return null;
  }
  const dividi = v => String(v || '').split(';').map(x => x.trim().replace(/\s+/g, ' ').toLowerCase()).filter(Boolean);
  const pad = n => String(n).padStart(4, '0');

  function costruisci(oggetti) {
    return oggetti.map((o, i) => {
      const r = { id: i, inv: `${C.PREFISSO}-${pad(i + 1)}`, raw: o, v: {} };
      for (const c of CAMPI) r.v[c.k] = dividi(o[c.k]);
      r.titolo = (o.cosa || '').split(';')[0].trim() || (o.img || '').replace(/\.\w+$/, '') || r.inv;
      const im = (o.imgurl || o.img || '').trim();
      r.src = !im ? null : /^esempio:/.test(im) ? im : /^https?:\/\//.test(im) ? im : C.CARTELLA_IMMAGINI + im.split('/').map(encodeURIComponent).join('/');
      r.testo = norm(Object.values(o).join(' ') + ' ' + r.inv);
      return r;
    });
  }
  function daRighe(rows) {
    if (!rows.length) return [];
    const keys = rows[0].map(chiave);
    return rows.slice(1 + (C.RIGHE_ISTRUZIONI || 0)).map(row => {
      const o = {}; keys.forEach((k, i) => { if (k && row[i] != null && String(row[i]).trim()) o[k] = String(row[i]).trim(); }); return o;
    }).filter(o => Object.keys(o).some(k => k !== 'link'));
  }

  async function carica() {
    const fonte = $('#fonte');
    fonte.className = 'fonte'; fonte.textContent = 'Caricamento…';
    const forza = new URLSearchParams(location.search).has('esempio');
    let msg = '';
    if (!forza) {
      try {
        const url = C.CSV_LOCALE || `https://docs.google.com/spreadsheets/d/${C.SHEET_ID}/gviz/tq?tqx=out:csv&headers=1&gid=${C.GID}`;
        const r = await fetch(url, { cache: 'no-store' });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const t = await r.text();
        if (/^\s*</.test(t)) throw new Error('il foglio non è condiviso pubblicamente');
        const ogg = daRighe(parseCSV(t));
        if (!ogg.length) { msg = 'Il foglio è collegato ma non ha ancora record compilati.'; throw 0; }
        RECORD = costruisci(ogg); ESEMPIO = false;
        const ora = new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
        fonte.replaceChildren('Foglio condiviso, letto alle ' + ora + ' · ', h('a', { href: '#', onclick: e => { e.preventDefault(); ricarica(); } }, 'aggiorna'));
        return;
      } catch (e) { if (e) msg = 'Foglio non raggiungibile (' + (e.message || e) + ').'; }
    }
    RECORD = costruisci(ES.DATI); ESEMPIO = true;
    fonte.className = 'fonte esempio';
    fonte.replaceChildren('Dati di esempio, non reali. ' + msg + ' ', h('a', { href: '#', onclick: e => { e.preventDefault(); ricarica(); } }, 'riprova'));
  }
  async function ricarica() { await carica(); dopoCarica(); }

  function valori(k, recs = RECORD) {
    const m = new Map;
    for (const r of recs) for (const v of r.v[k]) { if (!m.has(v)) m.set(v, []); m.get(v).push(r); }
    return [...m.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0], 'it'));
  }

  /* ================= IMMAGINI ================= */
  const sorgenti = new Map;
  function sorgente(r) {
    if (!r.src) return Promise.resolve(null);
    if (sorgenti.has(r.src)) return sorgenti.get(r.src);
    let p;
    if (r.src.startsWith('esempio:')) p = Promise.resolve({ el: ES.disegna(r.src) });
    else p = new Promise(res => {
      const im = new Image(); im.crossOrigin = 'anonymous'; im.decoding = 'async';
      im.onload = () => res({ el: im });
      im.onerror = () => { // senza CORS: si può mostrare ma non elaborare
        const im2 = new Image(); im2.onload = () => res({ el: im2, riserva: true }); im2.onerror = () => res(null); im2.src = r.src;
      };
      im.src = r.src;
    });
    sorgenti.set(r.src, p); return p;
  }

  const elaborate = new Map, coda = []; let lavoro = false, gen = 0;
  function elaborata(r, size, eff, params, ink) {
    const key = [r.src, size, eff, JSON.stringify(params), ink].join('|');
    if (elaborate.has(key)) return elaborate.get(key);
    const p = new Promise((res, rej) => { coda.push({ r, size, eff, params, ink, res, rej, key, g: gen }); if (!lavoro) avanti(); });
    elaborate.set(key, p); return p;
  }
  function avanti() {
    if (!coda.length) { lavoro = false; return; } lavoro = true;
    // le richieste più recenti (vista appena disegnata) passano avanti
    let bi = 0; for (let i = 1; i < coda.length; i++) if (coda[i].g > coda[bi].g) bi = i;
    const t = coda.splice(bi, 1)[0];
    sorgente(t.r).then(src => {
      if (!src) return t.res(null);
      if (src.riserva) return t.res({ url: t.r.src, riserva: true });
      const out = FX.render(src.el, t.size, t.eff, t.params, t.ink);
      if (out.tainted) return t.res({ url: t.r.src, riserva: true });
      t.res({ url: out.canvas.toDataURL('image/png') });
    }).catch(() => t.res(null)).finally(() => setTimeout(avanti, 0));
  }
  function immagine(r, size, fx, cls) {
    const img = h('img', { alt: r.titolo, class: cls, width: size, height: size });
    elaborata(r, size, fx.eff, fx.params, fx.ink).then(o => {
      if (!o) { img.alt = r.titolo + ' (immagine mancante)'; return; }
      img.src = o.url; if (o.riserva && fx.eff !== 'originale') img.classList.add('riserva');
    }, () => {});
    return img;
  }
  function filtroRiserva(ink) { // aggiorna il colore del filtro SVG di riserva
    const [r, g, b] = [1, 3, 5].map(i => parseInt(ink.slice(i, i + 2), 16) / 255);
    $('#soglia-colore').setAttribute('values', `0 0 0 0 ${r}  0 0 0 0 ${g}  0 0 0 0 ${b}  -0.299 -0.587 -0.114 0 1`);
  }

  const opzioniEffetti = sel => { sel.replaceChildren(...Object.entries(FX.E).map(([k, e]) => h('option', { value: k }, e.n))); };
  const opzioniCampi = (sel, vuoto) => { sel.replaceChildren(...(vuoto ? [h('option', { value: '' }, vuoto)] : []), ...CAMPI.map(c => h('option', { value: c.k }, c.l))); };

  function avviso(t) { const a = $('#avviso'); a.textContent = t; a.classList.add('on'); clearTimeout(a.t); a.t = setTimeout(() => a.classList.remove('on'), 2200); }

  /* ================= ARCHIVIO ================= */
  const A = { q: '', campo: 'tags', filtri: new Map, layout: 'griglia', eff: 'otsu' };
  const fxArchivio = () => ({ eff: A.eff, params: FX.defaults(A.eff), ink: C.INCHIOSTRO });

  function filtrati() {
    const q = norm(A.q);
    return RECORD.filter(r => (!q || q.split(' ').every(w => r.testo.includes(w))) && [...A.filtri].every(([id, f]) => r.v[f.k].includes(f.v)));
  }
  function renderIndice() {
    const box = $('#indice'), vals = valori(A.campo);
    box.replaceChildren(...vals.map(([v, rs]) => {
      const id = A.campo + ':' + v;
      return h('button', { type: 'button', class: 'voce' + (A.filtri.has(id) ? ' on' : ''), onclick: () => { toggleFiltro(A.campo, v); } }, v, h('sup', {}, rs.length));
    }));
    box.classList.remove('aperto');
    requestAnimationFrame(() => {
      if (box.scrollHeight > box.clientHeight + 4) box.append(h('button', { type: 'button', class: 'indice-altro', onclick: e => { box.classList.add('aperto'); e.target.remove(); } }, `mostra tutte le ${vals.length} voci`));
    });
  }
  function toggleFiltro(k, v) {
    const id = k + ':' + v; if (A.filtri.has(id)) A.filtri.delete(id); else A.filtri.set(id, { k, v });
    renderIndice(); renderArchivio();
  }
  function renderArchivio() {
    const rs = filtrati(), box = $('#archivio-elenco'), fx = fxArchivio();
    gen++;
    const fa = $('#filtri-attivi');
    fa.replaceChildren(h('span', {}, `${rs.length} di ${RECORD.length} record`), ...[...A.filtri].map(([id, f]) =>
      h('button', { type: 'button', class: 'voce on', title: 'Rimuovi filtro', onclick: () => toggleFiltro(f.k, f.v) }, nomeCampo(f.k) + ': ' + f.v + ' ×')));
    if (!rs.length) { box.className = ''; box.replaceChildren(h('p', { class: 'vuoto' }, 'Nessun record corrisponde alla ricerca.')); return; }
    if (A.layout === 'griglia') {
      box.className = 'griglia';
      box.replaceChildren(...rs.map((r, i) => h('button', { type: 'button', class: 'carta', onclick: () => apriScheda(r, rs) },
        h('span', { class: 'inv' }, h('span', {}, r.inv), h('span', {}, r.raw.data || '')),
        h('span', { class: 'fig' }, immagine(r, 360, fx)),
        h('span', { class: 'tit' }, r.titolo),
        h('span', { class: 'sub' }, r.raw.orig || r.raw.rinv || ''))));
    } else {
      box.className = '';
      const cols = [['inv', 'N. inv.'], ['img', ''], ['cosa', 'Quello che è'], ['data', 'Datazione'], ['tags', 'Tag'], ['orig', 'Origine'], ['rinv', 'Rinvenimento'], ['cons', 'Conservazione']];
      box.replaceChildren(h('table', { class: 'registro' },
        h('thead', {}, h('tr', {}, cols.map(c => h('th', {}, c[1])))),
        h('tbody', {}, rs.map(r => h('tr', { onclick: () => apriScheda(r, rs) }, cols.map(([k]) =>
          h('td', {}, k === 'inv' ? r.inv : k === 'img' ? immagine(r, 120, fx) : (r.raw[k] || ''))))))));
    }
  }

  /* ================= SCHEDA ================= */
  let SC = { r: null, list: [], modo: 'elaborata', fx: null };
  function apriScheda(r, list, fx) {
    SC = { r, list: list || RECORD, modo: 'elaborata', fx: fx || fxArchivio() };
    $$('[data-sc]').forEach(b => b.classList.toggle('on', b.dataset.sc === 'elaborata'));
    disegnaScheda(); $('#scheda').hidden = false; $('#sc-chiudi').focus();
  }
  function disegnaScheda() {
    const r = SC.r, o = r.raw;
    $('#sc-inv').textContent = `Scheda ${r.inv} · ${SC.list.indexOf(r) + 1} / ${SC.list.length}`;
    $('#sc-titolo').textContent = r.titolo;
    const fx = SC.modo === 'originale' ? { eff: 'originale', params: {}, ink: SC.fx.ink } : SC.fx;
    $('#sc-img').replaceChildren(r.src ? immagine(r, 1000, fx) : h('p', {}, 'Immagine non indicata'));
    const chips = k => r.v[k].map(v => h('button', { type: 'button', class: 'voce', onclick: () => { chiudiScheda(); A.filtri.clear(); A.campo = k; $('#indice-campo').value = k; location.hash = 'archivio'; toggleFiltro(k, v); } }, v));
    const righe = [
      ['Datazione', o.data], ['Quello che è', chips('cosa')], ['Tag', chips('tags')], ['A cosa somiglia', chips('somiglia')],
      ['Origine / influenza', chips('orig')], ['Rinvenimento', o.rinv], ['Conservazione', o.cons], ['Descrizione', o.desc],
      ['Nome immagine', o.img && !o.img.startsWith('esempio:') ? o.img : ''],
      ['Fonte', o.link ? h('a', { href: o.link, target: '_blank', rel: 'noopener' }, 'Pagina ufficiale ↗') : '']
    ].filter(([, v]) => v && (!Array.isArray(v) || v.length));
    $('#sc-campi').replaceChildren(...righe.map(([l, v]) => h('div', {}, h('dt', {}, l), h('dd', {}, v))));
  }
  function chiudiScheda() { $('#scheda').hidden = true; }
  function sposta(d) { const i = SC.list.indexOf(SC.r), n = SC.list.length; SC.r = SC.list[(i + d + n) % n]; disegnaScheda(); }

  /* ================= TASSONOMIE ================= */
  const T = { titolo: '', autore: '', f1: 'tags', f2: '', sel: null, disp: 'grappoli', eff: 'otsu', p: {}, ink: C.INCHIOSTRO, carta: C.CARTA, inv: true };
  const fxT = () => ({ eff: T.eff, params: { ...FX.defaults(T.eff), ...T.p }, ink: T.ink });

  function frequenti(k) { const v = valori(k).filter(([, rs]) => rs.length >= 2).slice(0, 8); return (v.length ? v : valori(k).slice(0, 8)).map(x => x[0]); }

  function leggiHash() {
    const q = new URLSearchParams(location.hash.split('?')[1] || '');
    if (![...q.keys()].length) return;
    T.titolo = q.get('t') || ''; T.autore = q.get('a') || '';
    T.f1 = CAMPI.some(c => c.k === q.get('f1')) ? q.get('f1') : 'tags';
    T.f2 = CAMPI.some(c => c.k === q.get('f2')) ? q.get('f2') : '';
    T.sel = q.get('v') ? q.get('v').split('|').filter(Boolean) : null;
    T.disp = ['grappoli', 'matrice', 'costellazione'].includes(q.get('d')) ? q.get('d') : 'grappoli';
    T.eff = FX.E[q.get('e')] ? q.get('e') : 'otsu';
    try { T.p = JSON.parse(q.get('p') || '{}'); } catch (e) { T.p = {}; }
    if (/^#[0-9a-f]{6}$/i.test(q.get('i') || '')) T.ink = q.get('i');
    if (/^#[0-9a-f]{6}$/i.test(q.get('c') || '')) T.carta = q.get('c');
    T.inv = q.get('n') !== '0';
  }
  function scriviHash() {
    const q = new URLSearchParams({ t: T.titolo, a: T.autore, f1: T.f1, f2: T.f2, v: (T.sel || []).join('|'), d: T.disp, e: T.eff, p: JSON.stringify(T.p), i: T.ink, c: T.carta, n: T.inv ? '1' : '0' });
    history.replaceState(null, '', '#tassonomie?' + q.toString());
  }

  function renderControlliT() {
    $('#t-titolo').value = T.titolo; $('#t-autore').value = T.autore;
    $('#t-campo1').value = T.f1; $('#t-campo2').value = T.f2;
    $('#t-effetto').value = T.eff; $('#t-inchiostro').value = T.ink; $('#t-carta').value = T.carta; $('#t-etichette').checked = T.inv;
    $$('[data-disp]').forEach(b => b.classList.toggle('on', b.dataset.disp === T.disp));
    renderVoci(); renderParametri();
  }
  function renderVoci() {
    const vals = valori(T.f1), sel = new Set(T.sel);
    $('#t-voci-n').textContent = `· ${sel.size} di ${vals.length} scelte`;
    $('#t-voci').replaceChildren(...vals.map(([v, rs]) => h('button', { type: 'button', class: 'voce' + (sel.has(v) ? ' on' : ''), 'aria-pressed': sel.has(v) ? 'true' : 'false',
      onclick: () => { if (sel.has(v)) T.sel = T.sel.filter(x => x !== v); else T.sel = [...T.sel, v]; aggiornaT(true); } }, v, h('sup', {}, rs.length))));
  }
  function renderParametri() {
    const e = FX.E[T.eff], box = $('#t-parametri'), p = fxT().params;
    box.replaceChildren(...e.p.map(d => {
      const out = h('output', {}, p[d.k]);
      const inp = h('input', { type: 'range', min: d.min, max: d.max, step: d.step, value: p[d.k] });
      inp.oninput = () => { out.textContent = inp.value; };
      inp.onchange = () => { T.p[d.k] = +inp.value; aggiornaT(false); };
      return h('label', {}, h('span', {}, d.l), inp, out);
    }));
    if (!e.p.length) box.replaceChildren(h('p', { class: 'nota' }, T.eff === 'originale' ? 'Le immagini originali restano fuori dall\'unità visiva: usale solo per confronto.' : ''));
  }
  function aggiornaT(voci) { if (voci) renderVoci(); scriviHash(); renderTavola(); }

  function renderTavola() {
    gen++;
    const tv = $('#tavola'), corpo = $('#tavola-corpo'), fx = fxT();
    tv.style.setProperty('--t-ink', T.ink); tv.style.setProperty('--t-carta', T.carta);
    document.documentElement.style.setProperty('--t-carta-stampa', T.carta);
    filtroRiserva(T.ink);
    tv.classList.toggle('senza-inv', !T.inv);
    $('#tv-titolo').textContent = T.titolo || 'Senza titolo';
    $('#tv-autore').textContent = T.autore ? 'a cura di ' + T.autore : '';
    $('#tv-criterio').textContent = nomeCampo(T.f1) + (T.f2 ? ' × ' + nomeCampo(T.f2) : '');
    $('#tv-effetto').textContent = FX.E[T.eff].n;
    $('#tv-data').textContent = new Date().toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });

    const idx = new Map(valori(T.f1)), sel = (T.sel || []).filter(v => idx.has(v));
    const gruppi = sel.map(v => [v, idx.get(v)]).sort((a, b) => b[1].length - a[1].length);
    const recs = [...new Set(gruppi.flatMap(g => g[1]))];
    $('#tv-n').textContent = `${recs.length} record in ${gruppi.length} gruppi`;
    if (!gruppi.length) { corpo.replaceChildren(h('p', { class: 'vuoto' }, 'Scegli almeno una voce nel pannello B per comporre la tavola.')); return; }
    if (T.disp === 'grappoli') grappoli(corpo, gruppi, fx);
    else if (T.disp === 'matrice') matrice(corpo, gruppi, fx);
    else costellazione(corpo, gruppi, recs, fx);
  }
  const mini = (r, size, fx) => h('button', { type: 'button', class: 'mini', title: r.inv + ' · ' + r.titolo, onclick: () => apriScheda(r, null, fx) }, immagine(r, size, fx), h('small', {}, r.inv));

  function grappoli(corpo, gruppi, fx) {
    corpo.replaceChildren(h('div', { class: 'grappoli' }, gruppi.map(([v, rs]) =>
      h('section', { class: 'grappolo' + (rs.length > 18 ? ' l3' : rs.length > 7 ? ' l2' : '') },
        h('h3', {}, v, h('span', {}, String(rs.length).padStart(2, '0'))),
        h('div', { class: 'miniature' }, rs.map(r => mini(r, 200, fx)))))));
  }
  function matrice(corpo, gruppi, fx) {
    if (!T.f2 || T.f2 === T.f1) { corpo.replaceChildren(h('p', { class: 'vuoto' }, 'La matrice incrocia due criteri: scegli un secondo criterio in "Incrocia con".')); return; }
    const recs = [...new Set(gruppi.flatMap(g => g[1]))], cols = valori(T.f2, recs).slice(0, 14).map(x => x[0]);
    corpo.replaceChildren(h('div', { class: 'matrice-wrap' }, h('table', { class: 'matrice' },
      h('thead', {}, h('tr', {}, h('th', {}, nomeCampo(T.f1) + ' ↓  ' + nomeCampo(T.f2) + ' →'), cols.map(c => h('th', {}, c)))),
      h('tbody', {}, gruppi.map(([v, rs]) => h('tr', {}, h('th', {}, v), cols.map(c => {
        const cell = rs.filter(r => r.v[T.f2].includes(c));
        return h('td', {}, cell.length ? h('div', { class: 'miniature' }, cell.map(r => mini(r, 140, fx))) : '');
      })))))));
  }

  /* Costellazione: grafo a forze. Voci = etichette, record = immagini. */
  let simStop = null;
  function costellazione(corpo, gruppi, recs, fx) {
    if (simStop) simStop();
    const svg = s('svg', { class: 'costellazione', role: 'img', 'aria-label': 'Costellazione dei record per voce' });
    corpo.replaceChildren(svg);
    const W = Math.max(600, corpo.clientWidth || 1000), H = Math.max(460, svg.clientHeight || 640);
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); let vb = [0, 0, W, H];
    const N = [], L = [], byKey = new Map;
    const add = n => { N.push(n); byKey.set(n.key, n); return n; };
    gruppi.forEach(([v], i) => { const a = i / gruppi.length * Math.PI * 2; add({ key: 'a:' + v, tipo: 'tag', label: v, cls: '', x: W / 2 + Math.cos(a) * W * .32, y: H / 2 + Math.sin(a) * H * .32 }); });
    if (T.f2 && T.f2 !== T.f1) valori(T.f2, recs).slice(0, 10).forEach(([v], i) => { const a = (i + .5) / 10 * Math.PI * 2; add({ key: 'b:' + v, tipo: 'tag', label: v, cls: ' b', x: W / 2 + Math.cos(a) * W * .15, y: H / 2 + Math.sin(a) * H * .15 }); });
    const sz = recs.length > 80 ? 34 : recs.length > 40 ? 44 : 56;
    recs.forEach(r => {
      const n = add({ key: 'r:' + r.id, tipo: 'rec', r, x: W / 2 + (Math.random() - .5) * W * .5, y: H / 2 + (Math.random() - .5) * H * .5 });
      for (const v of r.v[T.f1]) if (byKey.has('a:' + v)) L.push([n, byKey.get('a:' + v)]);
      if (T.f2) for (const v of r.v[T.f2]) if (byKey.has('b:' + v)) L.push([n, byKey.get('b:' + v)]);
    });
    for (const n of N) { n.vx = 0; n.vy = 0; }
    const gL = s('g'), gN = s('g'); svg.append(gL, gN);
    for (const l of L) { l.el = s('line'); gL.append(l.el); }
    for (const n of N) {
      const g = s('g', { class: n.tipo === 'tag' ? 'nodo-tag' + n.cls : 'nodo-rec' }); n.el = g; gN.append(g);
      if (n.tipo === 'tag') {
        const t = s('text', { 'text-anchor': 'middle', 'dominant-baseline': 'central' }); t.textContent = n.label;
        const rc = s('rect', { rx: 12 }); g.append(rc, t);
        const w = (n.label.length * 7.4) + 22; rc.setAttribute('x', -w / 2); rc.setAttribute('y', -13); rc.setAttribute('width', w); rc.setAttribute('height', 26); n.w = w; n.h = 26;
      } else {
        const im = s('image', { x: -sz / 2, y: -sz / 2, width: sz, height: sz });
        const t = s('text', { y: sz / 2 + 8, 'text-anchor': 'middle' }); t.textContent = n.r.inv;
        if (!T.inv) t.style.display = 'none';
        g.append(im, t); n.w = sz; n.h = sz;
        const tt = s('title'); tt.textContent = n.r.inv + ' · ' + n.r.titolo; g.append(tt);
        elaborata(n.r, 220, fx.eff, fx.params, fx.ink).then(o => { if (!o) return; im.setAttribute('href', o.url); if (o.riserva && fx.eff !== 'originale') im.setAttribute('filter', 'url(#soglia-svg)'); }, () => {});
      }
      g.addEventListener('pointerenter', () => evidenzia(n)); g.addEventListener('pointerleave', () => evidenzia(null));
    }
    function evidenzia(n) {
      if (!n) { N.forEach(m => m.el.classList.remove('spento')); L.forEach(l => l.el.classList.remove('spento')); return; }
      const on = new Set([n]); L.forEach(([a, b]) => { if (a === n) on.add(b); if (b === n) on.add(a); });
      N.forEach(m => m.el.classList.toggle('spento', !on.has(m))); L.forEach(l => l.el.classList.toggle('spento', !(l[0] === n || l[1] === n)));
    }
    function disegna() {
      for (const l of L) { l.el.setAttribute('x1', l[0].x); l.el.setAttribute('y1', l[0].y); l.el.setAttribute('x2', l[1].x); l.el.setAttribute('y2', l[1].y); }
      for (const n of N) n.el.setAttribute('transform', `translate(${n.x.toFixed(1)},${n.y.toFixed(1)})`);
    }
    let alpha = 1, raf = 0;
    function passo() {
      for (let i = 0; i < N.length; i++) { const a = N[i];
        for (let j = i + 1; j < N.length; j++) { const b = N[j]; let dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy || .01;
          const min = (Math.max(a.w, a.h) + Math.max(b.w, b.h)) * .6, d = Math.sqrt(d2), f = (d < min ? (min - d) * .5 : 0) + 5200 / d2;
          dx /= d; dy /= d; a.vx -= dx * f * alpha; a.vy -= dy * f * alpha; b.vx += dx * f * alpha; b.vy += dy * f * alpha; } }
      for (const [a, b] of L) { const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, f = (d - (sz * 2.2 + 70)) * .02 * alpha;
        a.vx += dx / d * f; a.vy += dy / d * f; b.vx -= dx / d * f * .5; b.vy -= dy / d * f * .5; }
      for (const n of N) {
        n.vx += (W / 2 - n.x) * .0015 * alpha; n.vy += (H / 2 - n.y) * .0025 * alpha;
        if (n.fisso) { n.vx = n.vy = 0; continue; }
        n.x += n.vx; n.y += n.vy; n.vx *= .6; n.vy *= .6;
        n.x = Math.max(n.w / 2 + 6, Math.min(W - n.w / 2 - 6, n.x)); n.y = Math.max(n.h / 2 + 6, Math.min(H - n.h / 2 - 14, n.y));
      }
      alpha = Math.max(.02, alpha * .985);
    }
    function ciclo() { for (let k = 0; k < 2; k++) passo(); disegna(); if (alpha > .03 || drag) raf = requestAnimationFrame(ciclo); else raf = 0; }
    const riavvia = a => { alpha = Math.max(alpha, a); if (!raf) raf = requestAnimationFrame(ciclo); };
    for (let k = 0; k < 120; k++) passo(); disegna(); riavvia(alpha);
    simStop = () => cancelAnimationFrame(raf);

    // trascinamento dei nodi, spostamento e zoom della vista
    let drag = null, pan = null, mosso = false;
    const pt = e => { const b = svg.getBoundingClientRect(); return [vb[0] + (e.clientX - b.left) / b.width * vb[2], vb[1] + (e.clientY - b.top) / b.height * vb[3]]; };
    svg.addEventListener('pointerdown', e => {
      const g = e.target.closest('g.nodo-tag, g.nodo-rec'); svg.setPointerCapture(e.pointerId); mosso = false;
      if (g) { drag = N.find(n => n.el === g); drag.fisso = true; riavvia(.3); }
      else { pan = [e.clientX, e.clientY, vb[0], vb[1]]; svg.classList.add('trascina'); }
    });
    svg.addEventListener('pointermove', e => {
      if (drag) { const [x, y] = pt(e); drag.x = x; drag.y = y; mosso = true; riavvia(.3); }
      else if (pan) { const b = svg.getBoundingClientRect(); vb[0] = pan[2] - (e.clientX - pan[0]) / b.width * vb[2]; vb[1] = pan[3] - (e.clientY - pan[1]) / b.height * vb[3]; svg.setAttribute('viewBox', vb.join(' ')); }
    });
    svg.addEventListener('pointerup', () => {
      if (drag) { const n = drag; drag = null; if (!mosso && n.tipo === 'rec') { n.fisso = false; apriScheda(n.r, recs, fx); } }
      pan = null; svg.classList.remove('trascina');
    });
    svg.addEventListener('dblclick', e => { const g = e.target.closest('g'); const n = g && N.find(m => m.el === g); if (n) { n.fisso = false; riavvia(.3); } });
    svg.addEventListener('wheel', e => {
      e.preventDefault(); const [x, y] = pt(e), k = Math.exp(e.deltaY / 400);
      vb = [x - (x - vb[0]) * k, y - (y - vb[1]) * k, vb[2] * k, vb[3] * k]; svg.setAttribute('viewBox', vb.join(' '));
    }, { passive: false });
  }

  /* ================= NAVIGAZIONE ================= */
  function vista() {
    const v = (location.hash.slice(1).split('?')[0] || 'archivio');
    const nome = ['archivio', 'tassonomie', 'info'].includes(v) ? v : 'archivio';
    $$('.vista').forEach(x => x.hidden = x.id !== 'vista-' + nome);
    $$('[data-vista]').forEach(a => a.classList.toggle('on', a.dataset.vista === nome));
    if (nome === 'tassonomie' && RECORD.length) {
      leggiHash(); if (!T.sel) T.sel = frequenti(T.f1);
      renderControlliT(); scriviHash(); renderTavola();
    } else if (simStop) simStop();
  }

  function dopoCarica() {
    $('#n-record').textContent = RECORD.length;
    $('#n-tag').textContent = valori('tags').length;
    renderIndice(); renderArchivio();
    if (!$('#vista-tassonomie').hidden) { if (T.sel) T.sel = T.sel.filter(v => valori(T.f1).some(x => x[0] === v)); renderControlliT(); renderTavola(); }
  }

  function collega() {
    opzioniCampi($('#indice-campo')); opzioniEffetti($('#arch-effetto'));
    opzioniCampi($('#t-campo1')); opzioniCampi($('#t-campo2'), '— nessuno —'); opzioniEffetti($('#t-effetto'));
    $('#arch-effetto').value = A.eff;
    let tq; $('#cerca').oninput = e => { clearTimeout(tq); tq = setTimeout(() => { A.q = e.target.value; renderArchivio(); }, 150); };
    $('#indice-campo').onchange = e => { A.campo = e.target.value; renderIndice(); };
    $('#arch-effetto').onchange = e => { A.eff = e.target.value; renderArchivio(); };
    $$('[data-layout]').forEach(b => b.onclick = () => { A.layout = b.dataset.layout; $$('[data-layout]').forEach(x => x.classList.toggle('on', x === b)); renderArchivio(); });

    $('#sc-chiudi').onclick = chiudiScheda;
    $('#scheda').onclick = e => { if (e.target.id === 'scheda') chiudiScheda(); };
    $('#sc-prec').onclick = () => sposta(-1); $('#sc-succ').onclick = () => sposta(1);
    $$('[data-sc]').forEach(b => b.onclick = () => { SC.modo = b.dataset.sc; $$('[data-sc]').forEach(x => x.classList.toggle('on', x === b)); disegnaScheda(); });
    addEventListener('keydown', e => {
      if ($('#scheda').hidden) return;
      if (e.key === 'Escape') chiudiScheda(); else if (e.key === 'ArrowRight') sposta(1); else if (e.key === 'ArrowLeft') sposta(-1);
    });

    let tt; const testo = (id, k) => $(id).oninput = e => { T[k] = e.target.value; clearTimeout(tt); tt = setTimeout(() => { scriviHash(); $('#tv-titolo').textContent = T.titolo || 'Senza titolo'; $('#tv-autore').textContent = T.autore ? 'a cura di ' + T.autore : ''; }, 120); };
    testo('#t-titolo', 'titolo'); testo('#t-autore', 'autore');
    $('#t-campo1').onchange = e => { T.f1 = e.target.value; T.sel = frequenti(T.f1); if (T.f2 === T.f1) { T.f2 = ''; $('#t-campo2').value = ''; } aggiornaT(true); };
    $('#t-campo2').onchange = e => { T.f2 = e.target.value; if (T.f2 && T.disp === 'grappoli') { T.disp = 'matrice'; $$('[data-disp]').forEach(b => b.classList.toggle('on', b.dataset.disp === T.disp)); } aggiornaT(false); };
    $('#t-tutte').onclick = () => { T.sel = valori(T.f1).map(x => x[0]); aggiornaT(true); };
    $('#t-nessuna').onclick = () => { T.sel = []; aggiornaT(true); };
    $('#t-frequenti').onclick = () => { T.sel = frequenti(T.f1); aggiornaT(true); };
    $$('[data-disp]').forEach(b => b.onclick = () => { T.disp = b.dataset.disp; $$('[data-disp]').forEach(x => x.classList.toggle('on', x === b)); aggiornaT(false); });
    $('#t-etichette').onchange = e => { T.inv = e.target.checked; aggiornaT(false); };
    $('#t-effetto').onchange = e => { T.eff = e.target.value; T.p = {}; renderParametri(); aggiornaT(false); };
    $('#t-inchiostro').onchange = e => { T.ink = e.target.value; aggiornaT(false); };
    $('#t-carta').oninput = e => { T.carta = e.target.value; $('#tavola').style.setProperty('--t-carta', T.carta); };
    $('#t-carta').onchange = () => scriviHash();
    $('#t-link').onclick = async () => {
      try { await navigator.clipboard.writeText(location.href); avviso('Link copiato: chi lo apre vede la stessa tavola'); }
      catch (e) { const i = h('input', { value: location.href }); document.body.append(i); i.select(); try { document.execCommand('copy'); avviso('Link copiato'); } catch (_) { avviso('Copia il link dalla barra degli indirizzi'); } i.remove(); }
    };
    $('#t-stampa').onclick = () => print();
    addEventListener('hashchange', vista);
  }

  collega();
  vista();
  carica().then(() => { dopoCarica(); vista(); });
})();

/* Correnti Mediterranee — dati di esempio
   Record inventati e immagini disegnate dal codice, per provare l'interfaccia
   prima che il foglio sia compilato. Non sono reperti reali. */
(function () {
  function rng(seed) { let s = 0; for (const ch of String(seed)) s = (s * 31 + ch.charCodeAt(0)) >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  function sfondo(g, W, H, r) {
    const bg = g.createRadialGradient(W * (0.35 + r() * 0.3), H * 0.35, 30, W / 2, H / 2, W * 0.8);
    bg.addColorStop(0, '#f4efe4'); bg.addColorStop(1, '#bfb6a4'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  }
  function grana(g, W, H, q) {
    const id = g.getImageData(0, 0, W, H); for (let i = 0; i < id.data.length; i += 4) { const n = (Math.random() - .5) * q; for (let k = 0; k < 3; k++) id.data[i + k] += n; } g.putImageData(id, 0, 0);
  }
  function volume(g, x0, x1, c0, c1) {
    const lg = g.createLinearGradient(x0, 0, x1, 0); lg.addColorStop(0, c1); lg.addColorStop(0.35, c0); lg.addColorStop(1, c1); return lg;
  }

  const DISEGNI = {
    vaso(g, W, H, r) {
      const cx = W / 2, top = H * 0.12, bot = H * 0.88, h = bot - top, a = 0.16 + r() * 0.08, b = 0.3 + r() * 0.08;
      const rad = t => { // profilo: collo, spalla, ventre, piede
        const neck = W * 0.07, body = W * b, foot = W * 0.09;
        if (t < 0.12) return W * (0.11 + 0.02 * Math.sin(t * 20));
        if (t < 0.22) return neck + (W * 0.03) * (t - 0.12) / 0.1;
        if (t < 0.9) { const u = (t - 0.22) / 0.68; return neck + (body - neck) * Math.sin(Math.PI * Math.pow(u, 0.75 + a)); }
        return foot + (W * 0.03) * (t - 0.9) / 0.1;
      };
      g.beginPath(); for (let i = 0; i <= 80; i++) { const t = i / 80; g.lineTo(cx - rad(t), top + t * h); } for (let i = 80; i >= 0; i--) { const t = i / 80; g.lineTo(cx + rad(t), top + t * h); }
      g.closePath(); g.fillStyle = volume(g, cx - W * b, cx + W * b, '#a0582e', '#3b1f10'); g.fill();
      g.lineWidth = W * 0.022; g.strokeStyle = '#2d1a0e'; // anse
      if (r() > 0.3) { for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * W * 0.075, top + h * 0.17); g.bezierCurveTo(cx + s * W * 0.3, top + h * 0.1, cx + s * W * 0.32, top + h * 0.3, cx + s * W * 0.22, top + h * 0.36); g.stroke(); } }
      g.strokeStyle = '#1a0f08'; g.lineWidth = 3; // fasce decorative
      for (const t of [0.3, 0.36, 0.7, 0.76]) { const y = top + t * h, rr = rad(t); g.beginPath(); g.moveTo(cx - rr, y); g.lineTo(cx + rr, y); g.stroke(); }
      const y0 = top + 0.4 * h, y1 = top + 0.66 * h; g.fillStyle = '#1a0f08'; // figura nel registro centrale
      const fx = cx + (r() - 0.5) * W * 0.1; g.beginPath(); g.arc(fx, y0 + 22, 14, 0, 7); g.fill();
      g.beginPath(); g.moveTo(fx - 28, y1); g.lineTo(fx - 8, y0 + 36); g.lineTo(fx + 8, y0 + 36); g.lineTo(fx + 30, y1); g.fill();
      for (let i = 0; i < 9; i++) { const xx = cx - W * 0.2 + i * W * 0.05; g.beginPath(); g.moveTo(xx, top + 0.72 * h); g.lineTo(xx + 8, top + 0.75 * h); g.lineTo(xx + 16, top + 0.72 * h); g.stroke(); }
    },
    kylix(g, W, H, r) {
      const cx = W / 2, cy = H * 0.5;
      g.fillStyle = '#2a1a10'; g.fillRect(cx - W * 0.04, cy, W * 0.08, H * 0.18); g.beginPath(); g.ellipse(cx, cy + H * 0.2, W * 0.14, H * 0.035, 0, 0, 7); g.fill();
      g.beginPath(); g.ellipse(cx, cy - H * 0.02, W * 0.42, H * 0.09, 0, 0, Math.PI); g.fillStyle = volume(g, cx - W * 0.42, cx + W * 0.42, '#9a5530', '#2a160c'); g.fill();
      g.beginPath(); g.ellipse(cx, cy - H * 0.02, W * 0.42, H * 0.045, 0, 0, 7); g.fillStyle = '#5c3019'; g.fill();
      g.lineWidth = 10; g.strokeStyle = '#25150c'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * W * 0.43, cy - H * 0.02, W * 0.05, H * 0.03, 0, 0, 7); g.stroke(); }
      g.save(); g.translate(cx, H * 0.2); g.fillStyle = '#d8b28c'; g.beginPath(); g.arc(0, 0, W * 0.13, 0, 7); g.fill(); g.fillStyle = '#25150c'; g.lineWidth = 4;
      g.beginPath(); g.arc(0, 0, W * 0.13, 0, 7); g.stroke(); const k = r() * 6; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(Math.cos(i + k) * 25, Math.sin(i + k) * 25, 10 + i * 2, 0, 7); g.fill(); } g.restore();
    },
    moneta(g, W, H, r) {
      const cx = W / 2, cy = H / 2, R = W * 0.38, rg = g.createRadialGradient(cx - R * 0.3, cy - R * 0.3, 10, cx, cy, R);
      rg.addColorStop(0, '#d9c08a'); rg.addColorStop(1, '#5a4524'); g.fillStyle = rg; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
      g.strokeStyle = '#3a2c14'; g.lineWidth = 6; g.beginPath(); g.arc(cx, cy, R * 0.92, 0, 7); g.stroke();
      g.fillStyle = '#3a2c14'; for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2; g.beginPath(); g.arc(cx + Math.cos(a) * R * 0.84, cy + Math.sin(a) * R * 0.84, 4, 0, 7); g.fill(); }
      const kind = r(); g.fillStyle = '#4a3818';
      if (kind < 0.5) { g.beginPath(); g.ellipse(cx, cy - R * 0.05, R * 0.38, R * 0.48, 0.2, 0, 7); g.fill(); g.beginPath(); g.moveTo(cx + R * 0.3, cy - R * 0.1); g.lineTo(cx + R * 0.5, cy); g.lineTo(cx + R * 0.3, cy + R * 0.05); g.fill(); }
      else { g.beginPath(); g.ellipse(cx - R * 0.05, cy + R * 0.05, R * 0.45, R * 0.22, 0, 0, 7); g.fill(); g.beginPath(); g.arc(cx + R * 0.4, cy - R * 0.12, R * 0.15, 0, 7); g.fill(); for (let i = 0; i < 4; i++) g.fillRect(cx - R * 0.4 + i * R * 0.22, cy + R * 0.15, R * 0.07, R * 0.3); }
    },
    statuetta(g, W, H, r) {
      const cx = W / 2 + (r() - 0.5) * 30, top = H * 0.12;
      g.fillStyle = volume(g, cx - 90, cx + 90, '#e2d8c4', '#6f6553');
      g.beginPath(); g.arc(cx, top + 45, 42, 0, 7); g.fill();
      g.beginPath(); g.moveTo(cx - 40, top + 95); g.quadraticCurveTo(cx - 95, top + 200, cx - 110, H * 0.8); g.lineTo(cx + 110, H * 0.8); g.quadraticCurveTo(cx + 95, top + 200, cx + 40, top + 95); g.fill();
      g.strokeStyle = '#5b5242'; g.lineWidth = 3; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(cx - 50 + i * 16, top + 150); g.quadraticCurveTo(cx - 60 + i * 20, H * 0.6, cx - 90 + i * 30, H * 0.8); g.stroke(); }
      if (r() > 0.4) { g.lineWidth = 16; g.strokeStyle = '#8a8070'; g.beginPath(); g.moveTo(cx + 45, top + 110); g.lineTo(cx + 120, top + 20); g.stroke(); }
      g.fillStyle = '#4a4336'; g.fillRect(cx - 130, H * 0.8, 260, H * 0.07);
    },
    lucerna(g, W, H, r) {
      const cx = W / 2, cy = H * 0.55; g.fillStyle = volume(g, cx - 220, cx + 160, '#c08050', '#4a2a16');
      g.beginPath(); g.ellipse(cx - 30, cy, 160, 110, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(cx + 80, cy - 50); g.lineTo(cx + 230, cy - 20); g.arc(cx + 230, cy, 22, -Math.PI / 2, Math.PI / 2); g.lineTo(cx + 80, cy + 50); g.fill();
      g.fillStyle = '#2b170c'; g.beginPath(); g.arc(cx + 228, cy, 9, 0, 7); g.fill(); g.beginPath(); g.ellipse(cx - 30, cy, 70, 48, 0, 0, 7); g.lineWidth = 6; g.strokeStyle = '#2b170c'; g.stroke();
      g.beginPath(); g.arc(cx - 30, cy, 10, 0, 7); g.fill(); g.lineWidth = 22; g.beginPath(); g.arc(cx - 210, cy - 10, 40, Math.PI * 0.4, Math.PI * 1.6); g.strokeStyle = '#5a321a'; g.stroke();
      const k = Math.floor(r() * 3) + 3; for (let i = 0; i < k; i++) { g.beginPath(); g.arc(cx - 30 + Math.cos(i * 2 * Math.PI / k) * 45, cy + Math.sin(i * 2 * Math.PI / k) * 30, 6, 0, 7); g.fill(); }
    },
    mosaico(g, W, H, r) {
      const n = 26, s = W / n, mot = r(); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const u = (x - n / 2) / n, v = (y - n / 2) / n; let d = 0;
        if (mot < 0.5) d = Math.abs(Math.sqrt(u * u * 2.4 + v * v * 6) - 0.3 + Math.sin(u * 9) * 0.04) < 0.06 || (u > 0.28 && Math.abs(v) < (u - 0.28) * 1.2) ? 1 : 0; // pesce
        else d = (Math.floor(Math.hypot(u, v) * 14) % 2 == 0) && Math.hypot(u, v) < 0.45 ? 1 : 0; // cerchi
        const border = x < 2 || y < 2 || x >= n - 2 || y >= n - 2;
        const c = border ? 70 : d ? 50 + r() * 40 : 200 + r() * 40;
        g.fillStyle = `rgb(${c + 15},${c},${c - 15})`; g.fillRect(x * s + 1.5, y * s + 1.5, s - 3 + r() * 1.5, s - 3 + r() * 1.5);
      }
    },
    animale(g, W, H, r) {
      const cx = W / 2, cy = H * 0.55, ali = r() > 0.4; g.fillStyle = volume(g, cx - 200, cx + 200, '#a9926a', '#3d3220');
      g.beginPath(); g.ellipse(cx, cy, 170, 70, 0, 0, 7); g.fill();
      g.beginPath(); g.arc(cx + 175, cy - 70, 55, 0, 7); g.fill(); g.beginPath(); g.moveTo(cx + 200, cy - 60); g.lineTo(cx + 260, cy - 30); g.lineTo(cx + 200, cy - 20); g.fill();
      for (const x of [-130, -80, 80, 130]) g.fillRect(cx + x - 14, cy + 30, 28, 130);
      g.lineWidth = 14; g.strokeStyle = '#3d3220'; g.beginPath(); g.moveTo(cx - 165, cy - 10); g.bezierCurveTo(cx - 260, cy - 40, cx - 230, cy - 170, cx - 280, cy - 150); g.stroke();
      if (ali) { g.fillStyle = '#5a4a30'; g.beginPath(); g.moveTo(cx - 20, cy - 50); for (let i = 0; i < 6; i++) { g.lineTo(cx - 140 + i * 30, cy - 230 + i * 18); g.lineTo(cx - 120 + i * 30, cy - 170 + i * 10); } g.lineTo(cx + 80, cy - 50); g.fill(); }
      g.fillStyle = '#4a4232'; g.fillRect(cx - 230, cy + 160, 460, 30);
    },
    foto(g, W, H, r) {
      const p = 26; g.fillStyle = '#efe9dc'; g.fillRect(0, 0, W, H);
      const lg = g.createLinearGradient(0, p, 0, H - p); lg.addColorStop(0, '#d9cbb0'); lg.addColorStop(0.55, '#a8957a'); lg.addColorStop(0.56, '#6e604c'); lg.addColorStop(1, '#3e3428');
      g.fillStyle = lg; g.fillRect(p, p, W - 2 * p, H - 2 * p);
      g.fillStyle = '#2a231b'; const n = 2 + Math.floor(r() * 3); for (let i = 0; i < n; i++) { const x = p + 80 + i * (W - 200) / n + r() * 30, y = H * 0.56; g.beginPath(); g.arc(x, y - 120, 18, 0, 7); g.fill(); g.fillRect(x - 22, y - 100, 44, 110); g.fillRect(x - 18, y + 10, 14, 60); g.fillRect(x + 4, y + 10, 14, 60); }
      if (r() > 0.5) { g.fillStyle = '#5a4c3a'; g.fillRect(W * 0.6, H * 0.3, W * 0.28, H * 0.26); g.beginPath(); g.moveTo(W * 0.58, H * 0.3); g.lineTo(W * 0.74, H * 0.2); g.lineTo(W * 0.9, H * 0.3); g.fill(); }
      const vg = g.createRadialGradient(W / 2, H / 2, W * 0.2, W / 2, H / 2, W * 0.7); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(40,25,10,.55)'); g.fillStyle = vg; g.fillRect(p, p, W - 2 * p, H - 2 * p);
    },
    piatto(g, W, H, r) {
      const cx = W / 2, cy = H / 2, R = W * 0.42; g.fillStyle = '#ece4d2'; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
      g.strokeStyle = '#7a6a4a'; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke(); g.beginPath(); g.arc(cx, cy, R * 0.62, 0, 7); g.stroke();
      const k = 6 + Math.floor(r() * 6); g.fillStyle = '#2d3e66';
      for (let i = 0; i < k; i++) { g.save(); g.translate(cx, cy); g.rotate(i * Math.PI * 2 / k); g.beginPath(); g.ellipse(0, -R * 0.8, R * 0.08, R * 0.16, 0, 0, 7); g.fill(); g.restore(); }
      g.fillStyle = '#c9762a'; g.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, rr = i % 2 ? R * 0.22 : R * 0.45; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.fill();
      g.fillStyle = '#2d3e66'; g.beginPath(); g.arc(cx, cy, R * 0.12, 0, 7); g.fill();
    }
  };

  const cache = new Map;
  function disegna(spec) { // "esempio:vaso:3"
    if (cache.has(spec)) return cache.get(spec);
    const [, tipo, seme] = spec.split(':'), r = rng(spec), W = 600, H = tipo === 'foto' ? 460 : 600;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d', { willReadFrequently: true });
    if (tipo !== 'foto') sfondo(g, W, H, r);
    (DISEGNI[tipo] || DISEGNI.vaso)(g, W, H, r); grana(g, W, H, tipo === 'foto' ? 40 : 22);
    cache.set(spec, cv); return cv;
  }

  // [img, datazione, quello che è, tags, a cosa somiglia, rinvenimento, conservazione, origine, descrizione]
  const R = [
    ['vaso:1', 'IV sec. a.C.', 'cratere a figure rosse', 'figura femminile; danza; meandro', 'una campana', 'Taranto', 'Museo archeologico (esempio), Taranto', 'Magna Grecia; Attica', 'Cratere con scena di danza nel registro principale.'],
    ['kylix:2', 'V sec. a.C.', 'kylix attica', 'occhi apotropaici; figura maschile; banchetto', 'un occhio; un volto', 'Vulci', 'Museo nazionale etrusco (esempio), Roma', 'Attica; Etruria', 'Coppa da vino con tondo figurato interno.'],
    ['moneta:3', 'V sec. a.C.', 'tetradramma', 'testa femminile; delfino; profilo', 'un sole; un volto', 'Siracusa', 'Museo archeologico (esempio), Siracusa', 'Sicilia greca', 'Moneta d\'argento con testa femminile circondata da delfini.'],
    ['statuetta:4', 'III sec. a.C.', 'statuetta votiva', 'figura femminile; panneggio; offerente', 'una colonna', 'Locri', 'Museo archeologico (esempio), Reggio Calabria', 'Magna Grecia', 'Statuetta in terracotta di offerente panneggiata.'],
    ['animale:5', 'VII sec. a.C.', 'rilievo con felino alato', 'pantera alata; ali; felino', 'un drago', 'Palermo', 'Museo archeologico (esempio), Palermo', 'Fenicia; Siria', 'Rilievo con felino alato di gusto orientalizzante.'],
    ['animale:6', 'VI sec. a.C.', 'sfinge', 'sfinge; ali; barba', 'un gatto; un uomo', 'Roma', 'Musei civici (esempio), Roma', 'Egitto; Grecia arcaica', 'Sfinge barbuta in pietra.'],
    ['lucerna:7', 'I sec. d.C.', 'lucerna a volute', 'fiamma; rosetta; volute', 'un pesce; una scarpa', 'Pompei', 'Parco archeologico (esempio), Pompei', 'Roma; Nord Africa', 'Lucerna in terracotta con disco decorato.'],
    ['mosaico:8', 'II sec. d.C.', 'frammento di mosaico', 'pesce; mare; tessere', 'un pesce; uno schermo', 'Cartagine', 'Museo (esempio), Tunisi', 'Nord Africa; Roma', 'Frammento pavimentale con motivo marino.'],
    ['foto:9', '1932', 'fotografia di scavo', 'scavo; operai; colonna', 'una cartolina', 'Selinunte', 'Archivio fotografico (esempio)', 'Sicilia', 'Fotografia storica di una campagna di scavo.'],
    ['piatto:10', '2019', 'piatto in ceramica dipinta', 'rosetta; stella; ceramica contemporanea', 'un sole; un fiore', 'Caltagirone', 'Collezione privata (esempio)', 'Sicilia; Spagna islamica', 'Piatto decorato con motivo radiale.'],
    ['vaso:11', 'VI sec. a.C.', 'anfora a figure nere', 'guerriero; meandro; cavallo', 'una persona; una lampada', 'Cerveteri', 'Museo archeologico (esempio), Cerveteri', 'Attica; Etruria', 'Anfora con guerriero nel registro centrale.'],
    ['moneta:12', 'IV sec. a.C.', 'statere', 'leone; profilo; caccia', 'un sigillo', 'Cipro', 'Museo (esempio), Nicosia', 'Cipro; Persia', 'Moneta con leone in corsa.'],
    ['animale:13', 'XII sec.', 'leone stiloforo', 'leone; caccia; colonna', 'un cane; un divano', 'Lombardia', 'Duomo (esempio)', 'Lombardia; Bisanzio', 'Leone in marmo alla base di una colonna del portale.'],
    ['kylix:14', 'IV sec. a.C.', 'coppa apula', 'figura femminile; rosetta; banchetto', 'un cappello', 'Ruvo di Puglia', 'Museo (esempio), Ruvo', 'Puglia; Attica', 'Coppa con tondo a figura femminile.'],
    ['statuetta:15', 'II sec. d.C.', 'statua di Iside', 'figura femminile; panneggio; culto', 'una colonna; una vela', 'Benevento', 'Museo (esempio), Benevento', 'Egitto; Roma', 'Statua di divinità egizia in veste romana.'],
    ['foto:16', '1958', 'fotografia di mercato', 'mercato; tessuti; folla', 'un quadro', 'Tunisi', 'Archivio di famiglia (esempio)', 'Nord Africa', 'Fotografia di un mercato coperto.'],
    ['mosaico:17', 'IV sec. d.C.', 'mosaico pavimentale', 'cerchi; spirale; tessere', 'un bersaglio; un occhio', 'Piazza Armerina', 'Villa romana (esempio)', 'Roma; Nord Africa', 'Pannello con cerchi concentrici.'],
    ['piatto:18', '1970', 'piatto maiolicato', 'stella; fiore; ceramica contemporanea', 'un fiore; un orologio', 'Grottaglie', 'Collezione privata (esempio)', 'Puglia', 'Piatto di uso quotidiano con decoro a stella.'],
    ['lucerna:19', 'V sec. d.C.', 'lucerna africana', 'croce; pesce; volute', 'una scarpa', 'Matera', 'Museo (esempio), Matera', 'Nord Africa', 'Lucerna in sigillata africana.'],
    ['vaso:20', 'VIII sec. a.C.', 'oinochoe geometrica', 'meandro; cavallo; geometrico', 'una bottiglia', 'Pithekoussai', 'Museo (esempio), Ischia', 'Eubea; Grecia', 'Brocca con decorazione geometrica.'],
    ['animale:21', 'VI sec. a.C.', 'grifone in bronzo', 'grifone; ali; becco', 'un uccello; un drago', 'Olimpia', 'Museo (esempio), Olimpia', 'Anatolia; Grecia arcaica', 'Protome di grifone da calderone.'],
    ['moneta:22', 'II sec. a.C.', 'moneta punica', 'testa femminile; cavallo; palma', 'un volto', 'Mozia', 'Museo (esempio), Marsala', 'Fenicia; Cartagine', 'Moneta con testa femminile e cavallo.'],
    ['foto:23', '1910', 'cartolina con rovine', 'colonna; tempio; paesaggio', 'una cartolina; un teatro', 'Paestum', 'Archivio fotografico (esempio)', 'Magna Grecia', 'Cartolina d\'epoca dei templi.'],
    ['statuetta:24', 'VI sec. a.C.', 'kore', 'figura femminile; sorriso arcaico; panneggio', 'una bambola', 'Atene', 'Museo (esempio), Atene', 'Grecia arcaica; Egitto', 'Statua femminile stante.'],
    ['kylix:25', '1985', 'tazza da caffè decorata', 'occhi apotropaici; ceramica contemporanea; spirale', 'un occhio', 'Istanbul', 'Collezione privata (esempio)', 'Anatolia; Grecia', 'Tazza con occhio contro il malocchio.'],
    ['mosaico:26', 'XII sec.', 'tarsia marmorea', 'stella; geometrico; tessere', 'un tappeto', 'Palermo', 'Cappella (esempio), Palermo', 'Sicilia araba; Bisanzio', 'Pannello a motivi geometrici.'],
    ['vaso:27', 'III sec. a.C.', 'askos', 'figura femminile; rosetta; volute', 'un uccello; una teiera', 'Canosa', 'Museo (esempio), Canosa', 'Puglia; Macedonia', 'Vaso plastico policromo.'],
    ['lucerna:28', 'I sec. d.C.', 'lucerna con gladiatore', 'guerriero; fiamma; rosetta', 'un pesce', 'Aquileia', 'Museo (esempio), Aquileia', 'Roma', 'Lucerna con scena gladiatoria sul disco.']
  ];
  const DATI = R.map(r => ({
    link: '', img: 'esempio:' + r[0], data: r[1], cosa: r[2], tags: r[3], somiglia: r[4], rinv: r[5], cons: r[6], orig: r[7], desc: r[8]
  }));

  window.ESEMPIO = { DATI, disegna };
})();

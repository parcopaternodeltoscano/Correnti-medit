/* Correnti Mediterranee — effetti di soglia
   Porting degli algoritmi del "Threshold playground".
   Ogni effetto restituisce un Float32Array 0..1 (1 = carta, 0 = inchiostro).
   I parametri spaziali sono espressi in pixel su un'immagine larga 600 px
   e vengono scalati sulla dimensione reale (c.s). */
(function () {
  const P = (k, l, min, max, step, v) => ({ k, l, min, max, step, v });

  function blur1(src, w, h, r) {
    const tmp = new Float32Array(src.length), dst = new Float32Array(src.length), d = 2 * r + 1;
    for (let y = 0; y < h; y++) {
      const o = y * w; let a = 0;
      for (let i = -r; i <= r; i++) a += src[o + Math.min(w - 1, Math.max(0, i))];
      for (let x = 0; x < w; x++) { tmp[o + x] = a / d; a += src[o + Math.min(w - 1, x + r + 1)] - src[o + Math.max(0, x - r)]; }
    }
    for (let x = 0; x < w; x++) {
      let a = 0;
      for (let i = -r; i <= r; i++) a += tmp[Math.min(h - 1, Math.max(0, i)) * w + x];
      for (let y = 0; y < h; y++) { dst[y * w + x] = a / d; a += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x]; }
    }
    return dst;
  }
  function gauss(src, w, h, s) {
    if (s < 0.3) return src;
    const n = 3, wi = Math.sqrt(12 * s * s / n + 1); let wl = Math.floor(wi); if (wl % 2 == 0) wl--;
    const m = Math.round((12 * s * s - n * wl * wl - 4 * n * wl - 3 * n) / (-4 * wl - 4)); let o = src;
    for (let i = 0; i < n; i++) { const sz = i < m ? wl : wl + 2; o = blur1(o, w, h, Math.max(0, (sz - 1) / 2)); }
    return o;
  }
  function histo(src) { const H = new Float64Array(256); for (let i = 0; i < src.length; i++) H[Math.max(0, Math.min(255, src[i] | 0))]++; return H; }
  function otsu(H) {
    let tot = 0, sum = 0; for (let i = 0; i < 256; i++) { tot += H[i]; sum += i * H[i]; }
    let wB = 0, sB = 0, best = 0, T = 128;
    for (let t = 0; t < 256; t++) {
      wB += H[t]; if (!wB) continue; const wF = tot - wB; if (!wF) break; sB += t * H[t];
      const mB = sB / wB, mF = (sum - sB) / wF, v = wB * wF * (mB - mF) ** 2; if (v > best) { best = v; T = t + 1; }
    }
    return T;
  }
  function morph(m, w, h, r, isMax) {
    if (r < 1) return m; let o = m;
    for (let pass = 0; pass < 2; pass++) {
      const n = new Float32Array(o.length);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        let v = isMax ? 0 : 1;
        for (let i = -r; i <= r; i++) {
          const xx = pass ? x : Math.min(w - 1, Math.max(0, x + i)), yy = pass ? Math.min(h - 1, Math.max(0, y + i)) : y;
          const q = o[yy * w + xx]; v = isMax ? Math.max(v, q) : Math.min(v, q);
        }
        n[y * w + x] = v;
      }
      o = n;
    }
    return o;
  }
  function sobel(g, w, h) {
    const gx = new Float32Array(g.length), gy = new Float32Array(g.length), mag = new Float32Array(g.length);
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const a = g[i - w - 1], b = g[i - w], c = g[i - w + 1], d = g[i - 1], f = g[i + 1], G = g[i + w - 1], H = g[i + w], I = g[i + w + 1];
      const X = (c + 2 * f + I) - (a + 2 * d + G), Y = (G + 2 * H + I) - (a + 2 * b + c); gx[i] = X; gy[i] = Y; mag[i] = Math.hypot(X, Y) / 4;
    }
    return { gx, gy, mag };
  }
  const map = (src, f) => { const o = new Float32Array(src.length); for (let i = 0; i < src.length; i++) o[i] = f(src[i], i); return o; };
  const bayerM = n => { let m = [[0]]; while (m.length < n) { const k = m.length, z = []; for (let y = 0; y < 2 * k; y++) { z[y] = []; for (let x = 0; x < 2 * k; x++) { const q = 4 * m[y % k][x % k]; z[y][x] = q + [[0, 2], [3, 1]][y / k | 0][x / k | 0]; } } m = z; } return m; };
  const R = (c, px) => Math.max(1, Math.round(px * c.s / 2));

  function diffuse(c, p, K) {
    const { w, h } = c, g = map(c.src, v => (v - 128) * p.ct + 128 + p.br), o = new Float32Array(g.length);
    for (let y = 0; y < h; y++) {
      const rev = y & 1;
      for (let k = 0; k < w; k++) {
        const x = rev ? w - 1 - k : k, i = y * w + x, v = g[i] >= 128 ? 255 : 0, er = g[i] - v; o[i] = v ? 1 : 0;
        for (const [dx, dy, f] of K) { const xx = x + (rev ? -dx : dx), yy = y + dy; if (xx >= 0 && xx < w && yy < h) g[yy * w + xx] += er * f; }
      }
    }
    return o;
  }

  const E = {
    originale: { n: 'Originale', p: [], run: () => null },
    otsu: { n: 'Soglia automatica (Otsu)', p: [P('o', 'Sposta soglia', -80, 80, 1, 0)],
      run: (c, p) => { const T = otsu(c.hist) + p.o; return map(c.src, v => v >= T ? 1 : 0); } },
    soglia: { n: 'Soglia fissa', p: [P('t', 'Soglia', 0, 255, 1, 128)], run: (c, p) => map(c.src, v => v >= p.t ? 1 : 0) },
    adattiva: { n: 'Soglia adattiva', p: [P('w', 'Finestra', 3, 201, 2, 31), P('c', 'Scarto', -30, 40, 1, 8)],
      run: (c, p) => { const m = c.gauss(p.w * c.s / 6); return map(c.src, (v, i) => v > m[i] - p.c ? 1 : 0); } },
    sauvola: { n: 'Sauvola', p: [P('w', 'Finestra', 3, 201, 2, 41), P('k', 'k', 0.02, 0.8, 0.01, 0.25)],
      run: (c, p) => { const r = R(c, p.w), m = c.box(r), q = c.box2(r); return map(c.src, (v, i) => v > m[i] * (1 + p.k * (Math.sqrt(Math.max(0, q[i] - m[i] * m[i])) / 128 - 1)) ? 1 : 0); } },
    atkinson: { n: 'Retino Atkinson', p: [P('br', 'Luminosità', -100, 100, 1, 35), P('ct', 'Contrasto', 0.2, 3, 0.05, 1.3)],
      run: (c, p) => diffuse(c, p, [[1, 0, 1 / 8], [2, 0, 1 / 8], [-1, 1, 1 / 8], [0, 1, 1 / 8], [1, 1, 1 / 8], [0, 2, 1 / 8]]) },
    floyd: { n: 'Retino Floyd–Steinberg', p: [P('br', 'Luminosità', -100, 100, 1, 35), P('ct', 'Contrasto', 0.2, 3, 0.05, 1.2)],
      run: (c, p) => diffuse(c, p, [[1, 0, 7 / 16], [-1, 1, 3 / 16], [0, 1, 5 / 16], [1, 1, 1 / 16]]) },
    bayer: { n: 'Retino ordinato (Bayer)', p: [P('n', 'Matrice', 1, 3, 1, 2), P('z', 'Punto', 1, 6, 1, 2), P('br', 'Luminosità', -100, 100, 1, 10), P('ct', 'Contrasto', 0.2, 3, 0.05, 1.2)],
      run: (c, p) => { const n = 2 ** p.n, M = bayerM(n), z = Math.max(1, Math.round(p.z * c.s)), w = c.w;
        return map(c.src, (v, i) => { const x = (i % w) / z | 0, y = (i / w | 0) / z | 0, g = ((v - 128) * p.ct + 128 + p.br) / 255; return g > (M[y % n][x % n] + 0.5) / (n * n) ? 1 : 0; }); } },
    xdog: { n: 'Inchiostro (XDoG)', p: [P('s', 'Sigma', 0.3, 6, 0.1, 1.2), P('q', 'Nitidezza', 0, 60, 1, 20), P('e', 'Livello', 0, 1, 0.01, 0.55)],
      run: (c, p) => { const a = c.gauss(p.s * c.s), b = c.gauss(p.s * 1.6 * c.s), f = 20;
        return map(a, (v, i) => { const D = ((1 + p.q) * v - p.q * b[i]) / 255; return D >= p.e ? 1 : Math.max(0, 1 + Math.tanh(f * (D - p.e))); }); } },
    contorno: { n: 'Contorno della sagoma', p: [P('t', 'Soglia (-1 = auto)', -1, 255, 1, -1), P('d', 'Spessore', 1, 8, 1, 2)],
      run: (c, p) => { const T = p.t < 0 ? otsu(c.hist) : p.t, m = map(c.src, v => v >= T ? 0 : 1), er = morph(m, c.w, c.h, Math.max(1, Math.round(p.d * c.s)), false);
        return map(m, (v, i) => v && !er[i] ? 0 : 1); } },
    canny: { n: 'Linee (Canny)', p: [P('b', 'Sfocatura', 0, 5, 0.1, 1.4), P('lo', 'Basso', 1, 150, 1, 15), P('hi', 'Alto', 1, 250, 1, 40)],
      run: (c, p) => {
        const { w, h } = c, { gx, gy, mag } = sobel(c.gauss(p.b * c.s), w, h), nm = new Float32Array(mag.length), e = new Uint8Array(mag.length), st = [];
        for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
          const i = y * w + x, m = mag[i]; if (!m) continue; let a = Math.atan2(gy[i], gx[i]) * 180 / Math.PI; if (a < 0) a += 180;
          const o = a < 22.5 || a >= 157.5 ? 1 : a < 67.5 ? w + 1 : a < 112.5 ? w : w - 1; if (m >= mag[i + o] && m >= mag[i - o]) nm[i] = m;
        }
        for (let i = 0; i < nm.length; i++) if (nm[i] >= p.hi) { e[i] = 1; st.push(i); }
        while (st.length) { const i = st.pop(); for (const o of [-w - 1, -w, -w + 1, -1, 1, w - 1, w, w + 1]) { const j = i + o; if (j >= 0 && j < e.length && !e[j] && nm[j] >= p.lo) { e[j] = 1; st.push(j); } } }
        return map(e, v => 1 - v);
      } }
  };

  function makeCtx(id) {
    const w = id.width, h = id.height, d = id.data, raw = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) {
      // i pixel trasparenti contano come carta bianca
      const a = d[4 * i + 3] / 255;
      raw[i] = (0.299 * d[4 * i] + 0.587 * d[4 * i + 1] + 0.114 * d[4 * i + 2]) * a + 255 * (1 - a);
    }
    const s = w / 600, cache = new Map, memo = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
    let sq;
    return {
      w, h, s, src: raw, hist: histo(raw),
      box: r => memo('b' + r, () => blur1(raw, w, h, r)),
      box2: r => memo('q' + r, () => blur1(sq || (sq = map(raw, v => v * v)), w, h, r)),
      gauss: sg => memo('g' + sg.toFixed(2), () => gauss(raw, w, h, sg))
    };
  }
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));

  /* Disegna la sorgente in un canvas ridimensionato; restituisce ImageData o null se la sorgente blocca la lettura (CORS). */
  function readPixels(src, max) {
    const W = src.naturalWidth || src.width, H = src.naturalHeight || src.height;
    const k = Math.min(1, max / Math.max(W, H)), cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(W * k)); cv.height = Math.max(1, Math.round(H * k));
    const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(src, 0, 0, cv.width, cv.height);
    try { return { id: g.getImageData(0, 0, cv.width, cv.height), cv }; } catch (e) { return { id: null, cv }; }
  }

  /* Applica un effetto: restituisce un canvas con inchiostro colorato su fondo trasparente. */
  function render(src, max, eff, params, ink) {
    const { id, cv } = readPixels(src, max);
    if (!id) return { canvas: cv, tainted: true };
    const e = E[eff] || E.otsu;
    if (eff === 'originale') return { canvas: cv };
    const p = {}; for (const d of e.p) p[d.k] = params && params[d.k] != null ? +params[d.k] : d.v;
    const c = makeCtx(id), out = e.run(c, p), im = new ImageData(c.w, c.h), D = im.data, I = hex(ink);
    for (let i = 0; i < out.length; i++) { D[4 * i] = I[0]; D[4 * i + 1] = I[1]; D[4 * i + 2] = I[2]; D[4 * i + 3] = Math.round(255 * (1 - out[i])); }
    cv.getContext('2d').putImageData(im, 0, 0);
    return { canvas: cv };
  }

  function defaults(eff) { const o = {}; for (const d of (E[eff] || E.otsu).p) o[d.k] = d.v; return o; }

  window.EFFETTI = { E, render, defaults };
})();

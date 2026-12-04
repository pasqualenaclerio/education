/*
 * crt.js — Disegno dello schermo (tubo a raggi catodici).
 *
 * Due canvas sovrapposti: il reticolo e la traccia. La traccia non viene cancellata a ogni
 * fotogramma ma "sbiadisce" (persistenza del fosforo); i tratti percorsi velocemente
 * (fronti ripidi) sono più deboli, come su uno strumento vero.
 */
(function (Lab) {
  'use strict';
  const C = Lab.config;
  const MARGIN = 0.35;                    // divisioni visibili oltre il reticolo
  const BUCKET = [1, 0.62, 0.36, 0.18];   // luminosità in funzione della velocità del pennello
  const CORE = 'rgb(150,255,180)', HALO = 'rgb(40,255,110)';

  function geometry(w, h, dpr) {
    const div = Math.min(w / (C.DIV_X + 2 * MARGIN), h / (C.DIV_Y + 2 * MARGIN));
    const gw = div * C.DIV_X, gh = div * C.DIV_Y;
    const ox = (w - gw) / 2, oy = (h - gh) / 2;
    return { w, h, div, ox, oy, cx: ox + gw / 2, cy: oy + gh / 2, dpr };
  }

  /* Reticolo: 10 × 8 divisioni, suddivisioni sugli assi centrali, linee 0-10-90-100% per il tempo di salita */
  function drawGraticule(ctx, g, illum, theme) {
    const lines = [];
    for (let i = 0; i <= C.DIV_X; i++) lines.push([g.ox + i * g.div, g.oy, g.ox + i * g.div, g.oy + C.DIV_Y * g.div]);
    for (let j = 0; j <= C.DIV_Y; j++) lines.push([g.ox, g.oy + j * g.div, g.ox + C.DIV_X * g.div, g.oy + j * g.div]);
    const tk = g.div * 0.1;
    for (let k = 1; k < C.DIV_X * 5; k++) { const x = g.ox + k * g.div / 5; lines.push([x, g.cy - tk, x, g.cy + tk]); }
    for (let k = 1; k < C.DIV_Y * 5; k++) { const y = g.oy + k * g.div / 5; lines.push([g.cx - tk, y, g.cx + tk, y]); }

    const pass = (color, width, blur) => {
      ctx.save();
      ctx.strokeStyle = color; ctx.lineWidth = width;
      if (blur) { ctx.shadowColor = color; ctx.shadowBlur = blur; }
      ctx.beginPath();
      for (const l of lines) { ctx.moveTo(l[0], l[1]); ctx.lineTo(l[2], l[3]); }
      ctx.stroke();
      // linee tratteggiate 0%, 10%, 90%, 100%
      ctx.setLineDash([g.div * 0.06, g.div * 0.1]);
      ctx.beginPath();
      for (const yd of [-2.5, -2, 2, 2.5]) {
        const y = g.cy - yd * g.div;
        ctx.moveTo(g.ox, y); ctx.lineTo(g.ox + C.DIV_X * g.div, y);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = color;
      ctx.font = Math.round(g.div * 0.2) + 'px sans-serif';
      ctx.textBaseline = 'bottom';
      [['0%', -2.5], ['10%', -2], ['90%', 2], ['100%', 2.5]].forEach(([s, yd]) =>
        ctx.fillText(s, g.ox + g.div * 0.08, g.cy - yd * g.div - g.div * 0.03));
      ctx.restore();
    };

    const w = Math.max(1, g.dpr * 0.9);
    if (theme === 'light') {
      pass('rgba(70,90,85,0.75)', w * 1.1, 0);
      return;
    }
    pass(theme === 'dark' ? 'rgba(170,200,185,0.35)' : 'rgba(170,200,185,0.16)', w, 0);
    if (illum > 0.01) pass('rgba(255,178,90,' + (0.85 * illum).toFixed(3) + ')', w, 3 * g.dpr * illum);
  }

  /* Scritte del readout (HM407 e simili): righe in alto e in basso dentro il reticolo.
     ro = { top: [testo sx, testo centro, testo dx], bottom: [...] } */
  function drawReadout(ctx, g, ro, theme) {
    if (!ro) return;
    ctx.save();
    const size = Math.round(g.div * 0.36);
    ctx.font = '600 ' + size + 'px "Consolas", "DejaVu Sans Mono", "Menlo", monospace';
    ctx.textBaseline = 'middle';
    const color = theme === 'light' ? 'rgb(12,92,48)' : 'rgb(150,255,180)';
    ctx.fillStyle = color;
    if (theme !== 'light') { ctx.shadowColor = 'rgba(40,255,110,0.9)'; ctx.shadowBlur = 5 * g.dpr; }
    const row = (cells, y) => {
      if (!cells) return;
      const xs = [g.ox + g.div * 0.9, g.cx, g.ox + g.div * (C.DIV_X - 0.9)];
      const al = ['left', 'center', 'right'];
      cells.forEach((t, k) => { if (t) { ctx.textAlign = al[k]; ctx.fillText(t, xs[k], y); } });
    };
    row(ro.top, g.oy + g.div * 0.5);
    row(ro.bottom, g.oy + g.div * (C.DIV_Y - 0.5));
    ctx.restore();
  }

  function rotate(ctx, g, rot) {
    if (!rot) return;
    ctx.translate(g.cx, g.cy);
    ctx.rotate(rot * 3 * Math.PI / 180);
    ctx.translate(-g.cx, -g.cy);
  }

  function focusParams(sc, dpr) {
    const d = Math.abs(sc.focus - 0.5) * 2;
    const core = (1.25 + 5 * d * d + 0.7 * sc.intensity) * dpr;
    return { core, halo: core * 3 + 3 * dpr, coreK: 0.95 / (1 + 3 * d) };
  }

  /* Divide la polilinea in 4 gruppi secondo la velocità del pennello (lunghezza di ogni tratto) */
  function polyline(xs, ys, valid, n, dxRef) {
    const paths = [null, null, null, null];
    let cur = -1;
    for (let i = 1; i < n; i++) {
      if (!valid[i] || !valid[i - 1]) { cur = -1; continue; }
      const dx = xs[i] - xs[i - 1], dy = ys[i] - ys[i - 1];
      const r = dxRef / (Math.sqrt(dx * dx + dy * dy) + 1e-6);
      const b = r > 0.55 ? 0 : r > 0.28 ? 1 : r > 0.12 ? 2 : 3;
      const p = paths[b] || (paths[b] = new Path2D());
      if (b !== cur) p.moveTo(xs[i - 1], ys[i - 1]);
      p.lineTo(xs[i], ys[i]);
      cur = b;
    }
    return paths;
  }

  function strokeBuckets(ctx, paths, B, fp) {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let b = 0; b < 4; b++) {
      const p = paths[b];
      if (!p) continue;
      const a = B * BUCKET[b];
      ctx.globalAlpha = Math.min(1, a * 0.28); ctx.lineWidth = fp.halo; ctx.strokeStyle = HALO; ctx.stroke(p);
      ctx.globalAlpha = Math.min(1, a * fp.coreK); ctx.lineWidth = fp.core; ctx.strokeStyle = CORE; ctx.stroke(p);
    }
    ctx.globalAlpha = 1;
  }

  const bfX = (v, x) => (v.beamFind ? 5 + (x - 5) * 0.35 : x);
  const bfY = (v, y) => (v.beamFind ? Math.max(-3.7, Math.min(3.7, y * 0.35)) : Math.max(-6, Math.min(6, y)));

  /* Banda luminosa: segnale con troppi periodi sullo schermo per vederli separati */
  function drawBand(ctx, g, eng, key, x0, x1, B) {
    const v = eng.v, st = eng.band(key);
    const xa = g.ox + bfX(v, Math.max(-MARGIN, Math.min(x0, x1))) * g.div;
    const xb = g.ox + bfX(v, Math.min(C.DIV_X + MARGIN, Math.max(x0, x1))) * g.div;
    const yTop = g.cy - bfY(v, st.hi) * g.div, yBot = g.cy - bfY(v, st.lo) * g.div;
    const h = yBot - yTop;
    ctx.fillStyle = CORE;
    if (h < 2 * g.dpr) {
      ctx.globalAlpha = Math.min(1, B);
      ctx.fillRect(xa, yTop - g.dpr, xb - xa, 2 * g.dpr);
      ctx.globalAlpha = 1;
      return;
    }
    const nb = st.hist ? st.hist.length : 1;
    for (let j = 0; j < nb; j++) {
      const dens = st.hist ? st.hist[st.flip ? nb - 1 - j : j] : 1;
      if (dens <= 0) continue;
      const yb = yBot - h * j / nb, yt = yBot - h * (j + 1) / nb;
      ctx.globalAlpha = Math.min(1, B * (0.04 + 0.5 * Math.pow(dens, 0.7)));
      ctx.fillRect(xa, yt, xb - xa, yb - yt + 0.5);
    }
    ctx.globalAlpha = 1;
  }

  /* Una scansione (o parte di essa) di una traccia */
  function drawSweep(ctx, g, eng, seg, key, B, fp, chop) {
    const v = eng.v, m = v.mag, tdiv = v.tdiv, ts = seg.ts;
    const xd = t => ((t - ts) / tdiv + v.hpos - 5) * m + 5;
    const tAt = x => ts + tdiv * ((x - 5) / m + 5 - v.hpos);
    const a = Math.max(seg.ta, tAt(-MARGIN - 0.3)), b = Math.min(seg.tb, tAt(C.DIV_X + MARGIN + 0.3));
    if (!(b > a)) return;
    const spanPx = (b - a) * m / tdiv * g.div;
    let n = Math.ceil(spanPx / (1.1 * g.dpr));
    n = Math.max(n, Math.ceil((b - a) * eng.traceFreq(key) * 14));
    const halfP = 0.5 / Lab.spec('scope').chop;
    if (chop) {
      const pieces = (b - a) / halfP;
      if (pieces > 900) chop = false;            // a basse velocità i pezzetti non si distinguono
      else n = Math.max(n, Math.ceil(pieces * 6));
    }
    if (n > 6000) { drawBand(ctx, g, eng, key, xd(a), xd(b), B); return; }
    n = Math.max(2, n);
    const xs = new Float32Array(n + 1), ys = new Float32Array(n + 1), valid = new Uint8Array(n + 1);
    const want = key === 'c1' ? 0 : 1;
    for (let i = 0; i <= n; i++) {
      const t = a + (b - a) * i / n;
      if (chop && Math.floor(t / halfP) % 2 !== want) continue;
      xs[i] = g.ox + bfX(v, xd(t)) * g.div;
      ys[i] = g.cy - bfY(v, eng.y(key, t)) * g.div;
      valid[i] = 1;
    }
    const dxRef = spanPx / n * (v.beamFind ? 0.35 : 1);
    strokeBuckets(ctx, polyline(xs, ys, valid, n + 1, dxRef), B, fp);
  }

  /* Modo X-Y: CH1 sull'asse orizzontale, CH2 su quello verticale */
  function drawXY(ctx, g, eng, tEnd, span, B, fp) {
    const v = eng.v, n = 1600;
    const xs = new Float32Array(n + 1), ys = new Float32Array(n + 1), valid = new Uint8Array(n + 1).fill(1);
    let len = 0;
    for (let i = 0; i <= n; i++) {
      const t = tEnd - span + span * i / n;
      const x = 5 + eng.val(0, t) / v.vd1 + v.hpos;
      const y = v.inv2 * eng.val(1, t) / v.vd2 + v.pos2;
      xs[i] = g.ox + Math.max(-1, Math.min(C.DIV_X + 1, bfX(v, x))) * g.div;
      ys[i] = g.cy - bfY(v, y) * g.div;
      if (i) len += Math.hypot(xs[i] - xs[i - 1], ys[i] - ys[i - 1]);
    }
    strokeBuckets(ctx, polyline(xs, ys, valid, n + 1, Math.max(0.2, 0.8 * len / n)), B, fp);
  }

  function CRT(root) {
    this.root = root;
    this.grat = root.querySelector('.crt__grat');
    this.trace = root.querySelector('.crt__trace');
    this.gctx = this.grat.getContext('2d');
    this.tctx = this.trace.getContext('2d');
    this.illum = -1;
    this.warm = 0;
    this.readout = null;
    this.roKey = '';
    this.resize();
    if (window.ResizeObserver) { this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(root); }
    else window.addEventListener('resize', () => this.resize());
  }

  CRT.prototype.resize = function () {
    const r = this.root.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(10, Math.round(r.width * dpr)), h = Math.max(10, Math.round(r.height * dpr));
    if (this.geom && w === this.grat.width && h === this.grat.height) return;
    this.grat.width = this.trace.width = w;
    this.grat.height = this.trace.height = h;
    this.geom = geometry(w, h, dpr);
    this.drawGraticule();
  };

  CRT.prototype.drawGraticule = function () {
    const ctx = this.gctx, g = this.geom;
    ctx.clearRect(0, 0, g.w, g.h);
    drawGraticule(ctx, g, Math.max(0, this.illum), 'live');
    drawReadout(ctx, g, this.readout, 'live');
  };

  /** Scritte del readout (null = nessuna); ridisegna solo se cambiano */
  CRT.prototype.setReadout = function (ro) {
    const key = ro ? JSON.stringify(ro) : '';
    if (key === this.roKey) return;
    this.roKey = key;
    this.readout = ro;
    this.drawGraticule();
  };

  /** Scollega lo schermo (cambio di modello) */
  CRT.prototype.destroy = function () { if (this.ro) this.ro.disconnect(); };

  CRT.prototype.setIllum = function (v, power) {
    const x = power ? v : 0;
    if (Math.abs(x - this.illum) < 1e-4) return;
    this.illum = x;
    this.drawGraticule();
  };

  /** Disegna un fotogramma */
  CRT.prototype.frame = function (eng, out, sc) {
    const ctx = this.tctx, g = this.geom;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = 'rgba(0,0,0,' + (1 - Math.exp(-out.dt / C.PHOSPHOR_TAU)).toFixed(3) + ')';
    ctx.fillRect(0, 0, g.w, g.h);
    if (!sc.power) { this.warm = 0; ctx.globalCompositeOperation = 'source-over'; return; }

    this.warm = Math.min(1, this.warm + out.dt / 1.5);       // il tubo si "scalda" all'accensione
    const warm = this.warm * this.warm * (3 - 2 * this.warm);
    const I = Math.min(1.6, Math.pow(sc.intensity, 1.3) * 1.5) * warm * (sc.beamFind ? 1.5 : 1);
    if (I < 0.002) { ctx.globalCompositeOperation = 'source-over'; return; }
    const fp = focusParams(sc, g.dpr);

    ctx.globalCompositeOperation = 'lighter';
    ctx.save();
    rotate(ctx, g, sc.rotation);
    if (out.xy) {
      const f = Math.max(eng.ch[0].f, eng.ch[1].f);
      const span = f > 0 ? Math.min(Math.max(out.dt, 1 / 60), 24 / f) : Math.max(out.dt, 1 / 60);
      drawXY(ctx, g, eng, out.t1, span, I * 0.9, fp);
    } else {
      const counts = {};
      for (const s of out.segments) if (s.full) for (const k of s.traces) counts[k] = (counts[k] || 0) + 1;
      for (const s of out.segments) {
        const chop = s.traces.length > 1;
        for (const k of s.traces) {
          let B = I * Math.max(0.18, Math.min(1, 1.15 * Math.sqrt(out.duty[k] || 0)));
          if (s.full && counts[k] > 1) B /= counts[k];
          if (chop) B *= 0.8;
          drawSweep(ctx, g, eng, s, k, B, fp, chop);
        }
      }
    }
    ctx.restore();
    ctx.globalCompositeOperation = 'source-over';
  };

  /**
   * Immagine dello schermo per la stampa (PNG come data URL).
   * theme: 'light' = sfondo bianco e traccia scura, 'dark' = come appare a video.
   */
  CRT.prototype.snapshot = function (eng, sc, theme) {
    const W = 1500, H = Math.round(W * (C.DIV_Y + 2 * MARGIN) / (C.DIV_X + 2 * MARGIN));
    const g = geometry(W, H, 1.7);
    const tr = document.createElement('canvas');
    tr.width = W; tr.height = H;
    const tc = tr.getContext('2d');
    tc.globalCompositeOperation = 'lighter';
    const fp = focusParams(Object.assign({}, sc, { intensity: 0.45 }), g.dpr);

    if (sc.power && eng.v) {
      tc.save();
      rotate(tc, g, sc.rotation);
      if (eng.v.xy) {
        const f = Math.max(eng.ch[0].f, eng.ch[1].f);
        drawXY(tc, g, eng, eng.t, f > 0 ? 24 / f : 0.02, 1.2, fp);
      } else {
        const list = eng.snapshotSweeps(), counts = {}, dur = 10 * eng.v.tdiv;
        list.forEach(s => s.traces.forEach(k => { counts[k] = (counts[k] || 0) + 1; }));
        list.forEach(s => s.traces.forEach(k =>
          drawSweep(tc, g, eng, { ts: s.ts, ta: s.ts, tb: s.ts + dur }, k, 1.2 / Math.sqrt(counts[k]), fp, s.traces.length > 1)));
      }
      tc.restore();
    }

    const out = document.createElement('canvas');
    out.width = W; out.height = H;
    const o = out.getContext('2d');
    if (theme === 'light') {
      o.fillStyle = '#ffffff';
      o.fillRect(0, 0, W, H);
      drawGraticule(o, g, 0, 'light');
      drawReadout(o, g, this.readout, 'light');
      const img = tc.getImageData(0, 0, W, H), d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        const a = d[i + 3] * Math.max(d[i], d[i + 1], d[i + 2]) / 255;
        d[i] = 12; d[i + 1] = 92; d[i + 2] = 48;
        d[i + 3] = Math.min(255, a * 1.6);
      }
      tc.putImageData(img, 0, 0);
      o.drawImage(tr, 0, 0);
      o.strokeStyle = '#46524d'; o.lineWidth = 3;
      o.strokeRect(1.5, 1.5, W - 3, H - 3);
    } else {
      const grd = o.createRadialGradient(W / 2, H * 0.45, 0, W / 2, H / 2, W * 0.65);
      grd.addColorStop(0, '#14261d'); grd.addColorStop(0.6, '#0b150f'); grd.addColorStop(1, '#050906');
      o.fillStyle = grd;
      o.fillRect(0, 0, W, H);
      drawGraticule(o, g, sc.illum, 'dark');
      drawReadout(o, g, this.readout, 'dark');
      o.globalCompositeOperation = 'lighter';
      o.drawImage(tr, 0, 0);
    }
    return out.toDataURL('image/png');
  };

  Lab.CRT = CRT;
})(window.Lab = window.Lab || {});

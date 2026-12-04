/*
 * synth.js — Sintesi delle forme d'onda.
 *
 * Ogni segnale periodico è descritto da una tabella con C.TABLE_SIZE campioni per periodo.
 * La tabella si ottiene così:
 *   1. si campiona la forma d'onda ideale (sinusoide, quadra, triangolare…);
 *   2. con la FFT si ricavano le armoniche;
 *   3. ogni armonica k viene moltiplicata per la risposta H(k·f0) dei circuiti attraversati
 *      (generatore, rete RC, sonda, accoppiamento AC, banda dell'oscilloscopio);
 *   4. con la FFT inversa si torna al segnale nel tempo.
 * In questo modo i fronti dell'onda quadra, gli sfasamenti della rete RC, la sonda non
 * compensata e l'inclinazione dovuta all'accoppiamento AC sono calcolati, non disegnati a mano.
 */
(function (Lab) {
  'use strict';
  const C = Lab.config, M = C.TABLE_SIZE, BINS = 48;
  const specCache = new Map();

  /* Forma d'onda ideale normalizzata (un periodo, fase 0…1). s = duty cycle o simmetria. */
  function ideal(shape, s) {
    const a = new Float64Array(M);
    const edge = Math.round(s * M), exactEdge = Math.abs(s * M - edge) < 1e-9;
    for (let i = 0; i < M; i++) {
      const p = i / M;
      let v;
      switch (shape) {
        case 'sine':
          v = Math.sin(2 * Math.PI * p);
          break;
        case 'square':                  // fronte di salita a fase 0, durata alta = s
          v = p < s ? 1 : -1;
          if (i === 0 || (exactEdge && i === edge)) v = 0;
          break;
        case 'triangle': {              // parte da 0 in salita; s = frazione del periodo in salita
          let q = p;
          if (q >= 1 - s / 2) q -= 1;
          v = q < s / 2 ? 2 * q / s : 1 - 2 * (q - s / 2) / (1 - s);
          break;
        }
        case 'ttl':                     // 0…1, fronte di salita a fase 0
          v = p < 0.5 ? 1 : 0;
          if (i === 0 || i === M / 2) v = 0.5;
          break;
        default:
          v = 0;
      }
      a[i] = v;
    }
    return a;
  }

  /* Armoniche della forma ideale (memorizzate per non ricalcolarle). */
  function spectrum(shape, s) {
    const key = shape + ':' + s.toFixed(4);
    let sp = specCache.get(key);
    if (!sp) {
      const re = ideal(shape, s), im = new Float64Array(M);
      Lab.FFT.transform(re, im, false);
      sp = { re, im };
      if (specCache.size > 40) specCache.clear();
      specCache.set(key, sp);
    }
    return sp;
  }

  /* Minimo, massimo, valor medio e istogramma (serve a disegnare la "banda" a basse velocità). */
  function withStats(d) {
    let min = Infinity, max = -Infinity, sum = 0;
    for (let i = 0; i < M; i++) {
      const v = d[i];
      if (v < min) min = v;
      if (v > max) max = v;
      sum += v;
    }
    const hist = new Float32Array(BINS), span = max - min;
    if (span > 1e-12) {
      for (let i = 0; i < M; i++) {
        let b = Math.floor((d[i] - min) / span * BINS);
        if (b >= BINS) b = BINS - 1;
        hist[b]++;
      }
      let hm = 0;
      for (let b = 0; b < BINS; b++) hm = Math.max(hm, hist[b]);
      for (let b = 0; b < BINS; b++) hist[b] /= hm;
    }
    return { d, min, max, mean: sum / M, hist };
  }

  /**
   * Costruisce la tabella di un segnale.
   * sp: armoniche della forma ideale; f0: frequenza; gain: ampiezza di picco (con segno);
   * offset: componente continua aggiunta; H: risposta in frequenza dei circuiti attraversati.
   */
  function build(sp, f0, gain, offset, H) {
    const re = new Float64Array(M), im = new Float64Array(M);
    let N = Math.min(C.MAX_HARMONICS, M / 2 - 1);
    if (f0 > 0) N = Math.min(N, Math.floor(C.MAX_HARMONIC_FREQ / f0));
    N = Math.max(N, 1);
    const h0 = H(0);
    re[0] = (sp.re[0] * gain + offset * M) * h0[0];
    for (let k = 1; k <= N; k++) {
      const x = Math.PI * k / (N + 1);
      const sigma = Math.sin(x) / x;          // fattore di Lanczos: niente oscillazioni di Gibbs
      const h = H(k * f0);
      const xr = sp.re[k] * gain * sigma, xi = sp.im[k] * gain * sigma;
      const yr = xr * h[0] - xi * h[1], yi = xr * h[1] + xi * h[0];
      re[k] = yr; im[k] = yi;
      re[M - k] = yr; im[M - k] = -yi;
    }
    Lab.FFT.transform(re, im, true);
    const d = new Float32Array(M + 1);
    for (let i = 0; i < M; i++) d[i] = re[i];
    d[M] = d[0];
    return withStats(d);
  }

  const ZERO = withStats(new Float32Array(M + 1));

  /** Valore della tabella alla fase ph (0 ≤ ph < 1) con interpolazione lineare. */
  function lookup(T, ph) {
    const x = ph * M, i = x | 0, d = T.d;
    return d[i] + (d[i + 1] - d[i]) * (x - i);
  }

  /* Rumore gaussiano precalcolato */
  const NOISE = new Float32Array(1 << 16);
  for (let i = 0; i < NOISE.length; i += 2) {
    const u = Math.random() || 1e-12, w = Math.random();
    const r = Math.sqrt(-2 * Math.log(u));
    NOISE[i] = r * Math.cos(2 * Math.PI * w);
    NOISE[i + 1] = r * Math.sin(2 * Math.PI * w);
  }

  Lab.Synth = { M, spectrum, build, lookup, zero: () => ZERO, NOISE };
})(window.Lab = window.Lab || {});

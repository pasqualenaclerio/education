/*
 * fft.js — Trasformata di Fourier veloce (radix-2, in place).
 * Serve a ricavare le armoniche delle forme d'onda e a ricostruirle dopo i filtri.
 */
(function (Lab) {
  'use strict';
  const cache = {};

  function tables(n) {
    if (cache[n]) return cache[n];
    const bits = Math.round(Math.log2(n));
    const rev = new Uint32Array(n);
    for (let i = 0; i < n; i++) {
      let r = 0, x = i;
      for (let b = 0; b < bits; b++) { r = (r << 1) | (x & 1); x >>= 1; }
      rev[i] = r;
    }
    const cos = new Float64Array(n / 2), sin = new Float64Array(n / 2);
    for (let i = 0; i < n / 2; i++) {
      cos[i] = Math.cos(2 * Math.PI * i / n);
      sin[i] = Math.sin(2 * Math.PI * i / n);
    }
    return (cache[n] = { rev, cos, sin });
  }

  /** re, im: Float64Array della stessa lunghezza (potenza di 2). inverse=true divide per n. */
  function transform(re, im, inverse) {
    const n = re.length, t = tables(n);
    for (let i = 0; i < n; i++) {
      const j = t.rev[i];
      if (j > i) {
        let x = re[i]; re[i] = re[j]; re[j] = x;
        x = im[i]; im[i] = im[j]; im[j] = x;
      }
    }
    for (let size = 2; size <= n; size <<= 1) {
      const half = size >> 1, step = n / size;
      for (let i = 0; i < n; i += size) {
        for (let j = 0, k = 0; j < half; j++, k += step) {
          const wr = t.cos[k], wi = inverse ? t.sin[k] : -t.sin[k];
          const a = i + j, b = a + half;
          const xr = re[b] * wr - im[b] * wi;
          const xi = re[b] * wi + im[b] * wr;
          re[b] = re[a] - xr; im[b] = im[a] - xi;
          re[a] += xr; im[a] += xi;
        }
      }
    }
    if (inverse) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
  }

  Lab.FFT = { transform };
})(window.Lab = window.Lab || {});

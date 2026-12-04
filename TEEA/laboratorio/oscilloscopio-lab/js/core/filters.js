/*
 * filters.js — Risposte in frequenza H(f) usate per simulare i circuiti.
 * Ogni filtro è una funzione f → [parte reale, parte immaginaria].
 * Per aggiungere un circuito basta scrivere la sua H(f) e inserirla nella catena
 * in js/core/engine.js (funzione buildChannel).
 */
(function (Lab) {
  'use strict';
  const TWO_PI = 2 * Math.PI;

  const F = {};
  F.mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
  F.div = (a, b) => {
    const d = b[0] * b[0] + b[1] * b[1];
    return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d];
  };

  F.one = () => [1, 0];

  /** Passa-basso del primo ordine: 1 / (1 + j f/fc) */
  F.lowpass = fc => f => F.div([1, 0], [1, f / fc]);

  /** Passa-alto del primo ordine: (j f/fc) / (1 + j f/fc) */
  F.highpass = fc => f => (f === 0 ? [0, 0] : F.div([0, f / fc], [1, f / fc]));

  /** Impedenza di R in parallelo a C alla frequenza f */
  F.parallelRC = (R, C, f) => F.div([R, 0], [1, TWO_PI * f * R * C]);

  /**
   * Sonda ×10: R1‖C1 (sonda) in serie con R2‖C2 (ingresso + cavo).
   * È compensata quando R1·C1 = R2·C2.
   */
  F.probeX10 = (R1, C1, R2, C2) => f => {
    const z1 = F.parallelRC(R1, C1, f), z2 = F.parallelRC(R2, C2, f);
    return F.div(z2, [z1[0] + z2[0], z1[1] + z2[1]]);
  };

  /** Prodotto di più risposte in frequenza (circuiti in cascata) */
  F.chain = list => f => list.reduce((acc, h) => F.mul(acc, h(f)), [1, 0]);

  Lab.Filters = F;
})(window.Lab = window.Lab || {});

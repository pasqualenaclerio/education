/*
 * generator.js — Grandezze ricavate dalle regolazioni del generatore di funzioni.
 * Gamme, limiti di ampiezza e offset vengono dal modello in uso (Lab.spec('gen')).
 */
(function (Lab) {
  'use strict';
  const sp = () => Lab.spec('gen');

  const G = {
    /** Frequenza in Hz = gamma × manopola */
    frequency: g => sp().ranges[Math.min(g.range, sp().ranges.length - 1)] * g.dial,

    /** L'uscita è attiva? (tasto OUTPUT e, per i moduli, alimentazione del telaio) */
    outputOn: g => g.on && (!Lab.models.active.gen.rack || Lab.rackOn()),

    /** Fattore dell'attenuatore d'uscita (i tasti si sommano) */
    attenuation: g => (g.att20 ? 0.1 : 1) * (g.att20b ? 0.1 : 1) * (g.att40 ? 0.01 : 1),

    /** Ampiezza picco-picco in uscita (a vuoto) */
    amplitude: g => g.vpp * G.attenuation(g),

    /** Offset in uscita: anche l'offset passa dall'attenuatore se il modello lo prevede */
    offset: g => (g.offsetOn ? g.offset * (sp().offsetAttenuated === false ? 1 : G.attenuation(g)) : 0),

    /** Duty cycle (quadra) o simmetria (triangolare) come frazione 0…1 */
    symmetry: g => (g.symOn ? g.sym / 100 : 0.5),

    /** Imposta gamma e manopola per ottenere la frequenza f (scrittura sul display, cambio di modello) */
    setFrequency(g, f) {
      const R = sp().ranges, dmin = sp().dialMin, dmax = sp().dialMax;
      f = Math.max(R[0] * dmin, Math.min(R[R.length - 1] * dmax, f));
      let r = R.length - 1;
      while (r > 0 && f / R[r] < dmin * 1.0001) r--;
      let dial = f / R[r];
      if (dial > dmax && r < R.length - 1) { r++; dial = f / R[r]; }
      g.range = r;
      g.dial = Math.max(dmin, Math.min(dmax, dial));
    },

    /** Frequenza da mostrare su un display di n cifre: { text, unit } */
    display(f, n) {
      const unit = f < 1e3 ? 1 : f < 1e6 ? 1e3 : 1e6;
      const v = f / unit;
      const intD = Math.max(1, Math.floor(Math.log10(v) + 1e-9) + 1);
      return { text: v.toFixed(Math.max(0, n - intD)), unit };
    },

    shapeName(g) {
      const s = G.symmetry(g);
      if (g.shape === 'sine') return 'Sinusoidale';
      if (g.shape === 'square') return g.symOn ? 'Quadra (impulsi) con duty cycle ' + Math.round(s * 100) + '%' : 'Quadra';
      if (g.shape === 'triangle') return g.symOn ? 'Triangolare con simmetria ' + Math.round(s * 100) + '% (rampa)' : 'Triangolare';
      return g.shape;
    }
  };

  Lab.Generator = G;
})(window.Lab = window.Lab || {});
